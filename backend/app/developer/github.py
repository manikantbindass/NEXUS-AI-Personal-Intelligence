"""Bounded REST reads. Only construct paths from validated identifiers."""

import base64
import re
import time
from datetime import datetime
from urllib.parse import quote

import httpx
from fastapi import HTTPException

from . import diagnostics
from .analysis import analyze, classify, clean, review
from .client import API, JSON, failure, fetch


def number(value: object) -> int:
    if type(value) is not int or value <= 0:
        raise failure()
    return value


class Reader:
    def __init__(self, client: httpx.Client, token: str):
        self.client = client
        self.token = token
        self.end = time.monotonic() + 80
        self.gaps: list[str] = []
        self.base = ""

    def get(self, path: str, optional: str = "") -> JSON | list[JSON]:
        if time.monotonic() > self.end:
            raise HTTPException(504, "GitHub sync timed out.")
        try:
            result: JSON | list[JSON] = fetch(
                self.client, API + self.base + path, self.token
            )
            return result
        except HTTPException as e:
            if optional and e.status_code in (403, 404):
                self.gaps.append(optional)
                return []
            raise

    def obj(self, path: str, optional: str = "") -> JSON:
        data = self.get(path, optional)
        if optional and data == []:
            return {}
        if not isinstance(data, dict):
            raise failure()
        return data

    def rows(self, path: str, optional: str = "") -> list[JSON]:
        data = self.get(path, optional)
        if not isinstance(data, list) or not all(isinstance(r, dict) for r in data):
            raise failure()
        return data

    def choices(self, installation: int, page: int) -> list[JSON]:
        if not installation:
            return [
                {"id": number(i["id"]), "name": clean(i["account"]["login"])}
                for i in self.obj(f"/user/installations?per_page=50&page={page}")[
                    "installations"
                ]
                if not i.get("suspended_at")
            ]
        options = []
        for r in self.obj(
            f"/user/installations/{installation}/repositories?per_page=50&page={page}"
        )["repositories"]:
            if re.fullmatch(r"[\w.-]+/[\w.-]+", r["full_name"], re.ASCII) and not any(
                p in (".", "..") for p in r["full_name"].split("/")
            ):
                options.append({"id": number(r["id"]), "name": r["full_name"]})
        return options

    def authorize(self, installation: int, remote: int, page: int) -> str:
        for r in self.choices(installation, page):
            if r["id"] == remote:
                self.base = "/repos/" + r["name"]
                return str(r["name"])
        raise HTTPException(
            403,
            "Repository absent from the selected installation page. Check access and reselect it.",
        )

    def content(self, path: str) -> str:
        obj = self.obj(path, path.split("?")[0])
        if obj.get("encoding") != "base64":
            return ""
        return base64.b64decode(obj["content"]).decode("utf8", "replace")[:18000]

    def workflows(self) -> list[JSON]:
        rows = []
        for run in self.obj("/actions/runs?per_page=15", "Actions").get(
            "workflow_runs", []
        ):
            uid = number(run["id"])
            status = run["conclusion"] or run["status"]
            duration = None
            if run.get("run_started_at") and run.get("conclusion"):
                duration = max(
                    0,
                    int(
                        (
                            datetime.fromisoformat(run["updated_at"])
                            - datetime.fromisoformat(run["run_started_at"])
                        ).total_seconds()
                    ),
                )
            rows.append(
                dict(
                    id=uid,
                    name=clean(run["name"]),
                    workflow=run["workflow_id"],
                    branch=clean(run["head_branch"]),
                    status=status,
                    seconds=duration,
                    reason="",
                )
            )
        failed = [
            r
            for r in rows
            if r["status"] in ("failure", "timed_out", "startup_failure")
        ]
        for r in failed:
            r["repeated"] = sum(
                j["workflow"] == r["workflow"] and j["branch"] == r["branch"]
                for j in failed
            )
            r["reason"] = "Failure reported by GitHub. No diagnostic available."
        for r in failed[:2]:
            for job in self.obj(
                f"/actions/runs/{r['id']}/jobs?per_page=20", "Failed job details"
            ).get("jobs", []):
                if job.get("conclusion") != "failure":
                    continue
                step: JSON = next(
                    (
                        s
                        for s in job.get("steps", [])
                        if s.get("conclusion") == "failure"
                    ),
                    {},
                )
                # Job/step names and log messages can contain secrets. Emit fixed categories only.
                name = str(step.get("name", "")).lower()
                stage = next(
                    (
                        s
                        for s in (
                            "test",
                            "lint",
                            "build",
                            "deploy",
                            "install",
                            "checkout",
                        )
                        if s in name
                    ),
                    "workflow",
                )
                r["reason"] = (
                    f"GitHub marked the {stage} step {step.get('number', '')} failed."
                )
                explanation = diagnostics.job_signal(
                    self.client,
                    self.token,
                    API + self.base + f"/actions/jobs/{number(job['id'])}/logs",
                )
                if explanation:
                    r["reason"] += " Job log · " + explanation
                    break
                check = re.search(
                    r"/check-runs/(\d+)$", str(job.get("check_run_url", ""))
                )
                if not check:
                    break
                annotations = self.rows(
                    f"/check-runs/{check[1]}/annotations?per_page=20",
                    "Check annotations",
                )
                for annotation in annotations:
                    message = diagnostics.classify(
                        str(annotation.get("message", ""))[:2000]
                    )
                    if message:
                        r["reason"] += " Check annotation · " + message
                        break
                break
        return rows

    def snapshot(self, remote: int) -> JSON:
        repo = self.obj("")
        if repo["id"] != remote or self.base != "/repos/" + repo["full_name"]:
            raise HTTPException(409, "Repository identity changed.")
        branch = repo["default_branch"]
        languages = list(self.obj("/languages"))
        tree = (
            self.obj("/git/trees/" + quote(branch, safe="") + "?recursive=1", "Tree")
            if repo.get("size")
            else {}
        )
        paths = [clean(x["path"], 220) for x in tree.get("tree", [])[:600]]
        readme = self.content("/readme")
        manifest = ""
        for path in [
            p
            for p in paths
            if p.split("/")[-1]
            in ("package.json", "requirements.txt", "pyproject.toml")
        ][:4]:
            if re.fullmatch(r"[\w./-]+", path) and ".." not in path.split("/"):
                manifest += self.content("/contents/" + quote(path, safe="/"))
        issues: list[JSON] = []
        for i in self.rows("/issues?state=open&per_page=50", "Issues"):
            if "pull_request" in i:
                continue
            title = clean(i["title"])
            issues.append(
                dict(
                    number=number(i["number"]),
                    title=title,
                    **classify(
                        title, [label["name"] for label in i["labels"]], issues, paths
                    ),
                )
            )
        pulls = [
            dict(
                number=number(p["number"]),
                title=clean(p["title"]),
                head=p["head"]["sha"],
                draft=p["draft"],
            )
            for p in self.rows("/pulls?state=open&per_page=30", "Pull requests")
        ]
        runs = self.workflows()
        deployments = []
        for d in self.rows("/deployments?per_page=3", "Deployments"):
            statuses = self.rows(
                f"/deployments/{number(d['id'])}/statuses?per_page=1",
                "Deployment status",
            )
            deployments.append(
                dict(
                    name=clean(d["environment"]),
                    state=statuses[0]["state"] if statuses else "unknown",
                )
            )
        alerts = []
        for a in self.rows("/dependabot/alerts?state=open&per_page=10", "Dependabot"):
            v = a["security_vulnerability"]
            alerts.append(
                dict(
                    name=clean(v["package"]["name"]),
                    severity=v["severity"],
                    affected=clean(v["vulnerable_version_range"]),
                    patched=clean(
                        (v.get("first_patched_version") or {}).get("identifier")
                    ),
                )
            )
        commits = (
            [
                dict(
                    sha=c["sha"][:10],
                    title=clean(c["commit"]["message"].split("\n")[0]),
                    date=c["commit"]["committer"]["date"],
                )
                for c in self.rows("/commits?per_page=12", "Commits")
            ]
            if tree
            else []
        )
        profile = dict(
            description=clean(repo["description"], 320),
            branch=clean(branch),
            activity=repo["pushed_at"],
            languages=languages,
            paths=paths,
            readme="\n".join(clean(line, 250) for line in readme.splitlines()[:60])[
                :5000
            ],
            commits=commits,
            deployments=deployments,
            alerts=alerts,
            **analyze(
                paths,
                readme,
                languages,
                issues,
                sum(r["status"] == "failure" for r in runs),
                manifest,
            ),
        )
        for key, field in (
            ("branches", "name"),
            ("releases", "tag_name"),
            ("tags", "name"),
            ("contributors", "login"),
        ):
            profile[key] = [
                clean(x[field]) for x in self.rows("/" + key + "?per_page=15", key)
            ]
        profile["unavailable"] = self.gaps
        return dict(snapshot=profile, issue=issues, pull=pulls, run=runs)

    def inspect(self, pr: int, sha: str) -> JSON:
        path = f"/pulls/{pr}"
        info = self.obj(path)
        if info["head"]["sha"] != sha or info["state"] != "open":
            raise HTTPException(409, "Pull request changed. Sync and review again.")
        files = self.rows(path + "/files?per_page=50")
        if self.obj(path)["head"]["sha"] != sha:
            raise HTTPException(409, "Pull request changed during review.")
        return dict(
            number=pr,
            sha=sha,
            files=len(files),
            total=info["changed_files"],
            findings=review(files, pr),
        )
