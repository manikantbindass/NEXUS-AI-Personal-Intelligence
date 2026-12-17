"""Offline encoders. Neither mode sends the text or the query to a provider."""

import hashlib
import math
import os
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from typing import Protocol

STOP = set(
    "a and at of in the on is what when how who which did does do for from my these this that to can should would are where with why tell me our your an it was be by has have about using used according to find search knowledge uploaded upload saved document documents pdf pdfs paper papers please compare summarize explain show give notes".split()
)
GROUPS = (
    "resume cv résumé",
    "pay salary compensation wage remuneration",
    "job role position employment",
    "deadline due cutoff",
    "car vehicle automobile",
    "buy purchase acquire",
    "cost price expense",
    "meeting conference",
    "banking bank",
    "increase raise hike rise increased raised",
    "lower decrease cut reduced",
    "repo repurchase",
    "gdp output",
    "dbms database databases",
    "ai artificial",
    "risk hazard",
    "latency delay",
    "security protection",
    "authentication login signin",
    "exam examination test",
    "revision revise review",
    "machine ml",
    "forecast projection outlook",
    "leave vacation holiday",
    "annual yearly",
    "client customer",
    "policy policies",
    "rate rates",
)
ALIASES = {w: group.split()[0] for group in GROUPS for w in group.split()}


def words(s: str) -> list[str]:
    return [
        w
        for w in re.findall(r"[^\W_]+", s.casefold())
        if w not in STOP and (len(w) > 1 or w.isdigit())
    ]


def concepts(s: str) -> set[str]:
    return {ALIASES.get(w, w) for w in words(s)}


class Encoder(Protocol):
    identity: str

    def batch(self, texts: list[str]) -> list[list[float]]: ...


class Local:
    identity = "local/concepts-512/v1"

    def batch(self, texts: list[str]) -> list[list[float]]:
        result = []
        for text in texts:
            vec = [0.0] * 512
            for w, count in Counter(ALIASES.get(w, w) for w in words(text)).items():
                key = int.from_bytes(
                    hashlib.blake2s(w.encode(), digest_size=4).digest()
                )
                vec[key % 512] += (1 if key & 512 else -1) * (1 + math.log(count))
            norm = math.hypot(*vec) or 1
            result.append([v / norm for v in vec])
        return result


class Neural:
    def __init__(self, path: Path) -> None:
        import importlib

        ort = importlib.import_module("onnxruntime")
        tok = importlib.import_module("tokenizers")
        model = path / "model.onnx"
        vocab = path / "tokenizer.json"
        digest = hashlib.sha256()
        for f in (model, vocab):
            with f.open("rb") as stream:
                for data in iter(lambda: stream.read(1 << 20), b""):
                    digest.update(data)
        self.identity = "onnx/" + path.name + "/" + digest.hexdigest()
        self.tokens = tok.Tokenizer.from_file(str(vocab))
        self.tokens.enable_truncation(max_length=256)
        self.tokens.enable_padding()
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = 2
        self.net = ort.InferenceSession(
            str(model), sess_options=opts, providers=["CPUExecutionProvider"]
        )

    def batch(self, texts: list[str]) -> list[list[float]]:
        import importlib

        np = importlib.import_module("numpy")
        encoded = self.tokens.encode_batch(texts)
        mask = np.array([v.attention_mask for v in encoded], dtype="int64")
        fields = {
            "input_ids": np.array([v.ids for v in encoded], dtype="int64"),
            "attention_mask": mask,
            "token_type_ids": np.zeros_like(mask),
        }
        tokens = self.net.run(
            None, {i.name: fields[i.name] for i in self.net.get_inputs()}
        )[0]
        pooled = (tokens * mask[:, :, None]).sum(axis=1) / mask.sum(
            axis=1, keepdims=True
        )
        rows: list[list[float]] = (
            pooled / np.linalg.norm(pooled, axis=1, keepdims=True)
        ).tolist()
        if any(len(r) > 2048 or not all(map(math.isfinite, r)) for r in rows):
            raise ValueError("Invalid vectors")
        return rows


@lru_cache(maxsize=2)
def encoder(provider: str, path: str) -> Encoder:
    if provider == "local":
        return Local()
    if provider == "onnx" and path:
        return Neural(Path(path))
    raise ValueError("Invalid encoder")


def settings() -> tuple[str, str]:
    return os.getenv("NEXUS_EMBEDDER", "local"), os.getenv("NEXUS_EMBED_MODEL_DIR", "")


def encode(texts: list[str], config: tuple[str, str]) -> tuple[str, list[list[float]]]:
    model = encoder(*config)
    return model.identity, [
        v for i in range(0, len(texts), 16) for v in model.batch(texts[i : i + 16])
    ]
