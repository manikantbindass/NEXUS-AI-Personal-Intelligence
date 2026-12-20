"""Versioned editorial study maps derived from the cited syllabi, not verbatim copies."""

from .contracts import Json, Profile

BASE = {2026: "https://gate2026.iitg.ac.in", 2027: "https://gate2027.iitm.ac.in"}
PATTERN = {
    2026: BASE[2026] + "/question-paper-pattern.html",
    2027: BASE[2027] + "/question_paper_pattern",
}
SCHEDULE = BASE[2027] + "/examination_schedule"
DATES = {"CS": ["2027-02-06", "2027-02-07"], "DA": ["2027-02-14"]}
PAPERS = {
    "CS": "Computer Science and Information Technology",
    "DA": "Data Science and Artificial Intelligence",
}
# Unit pairs are topic and a short list of subtopics, followed by an optional suggested prerequisite.
GA: dict[str, list[tuple[str, ...]]] = {
    "Verbal": [
        ("Vocabulary", "Word meaning, idioms, reading"),
        ("Grammar", "Tenses, articles, agreement"),
    ],
    "Quantitative": [
        ("Percentages and ratios", "Proportions, percentage changes, estimation"),
        ("Counting", "Permutations, combinations"),
        ("Data interpretation", "Charts, tables, elementary statistics"),
    ],
    "Analytical": [("Reasoning", "Deduction, induction, analogy")],
    "Spatial": [("Spatial reasoning", "Rotation, reflection, folding")],
}
COMMON: dict[str, list[tuple[str, ...]]] = {
    "Math foundations": [
        ("Probability", "Events, conditioning, Bayes rule"),
        ("Matrices", "Rank, eigenvalues, determinants"),
        ("Calculus", "Extrema, derivatives"),
    ],
    "Programming and structures": [
        ("Programming", "Recursion, stacks, queues"),
        ("Trees", "Tree traversal, binary trees", "Programming"),
    ],
    "Algorithms": [
        ("Searching", "Linear and binary search"),
        ("Sorting", "Merge sort, quicksort"),
        ("Graphs", "Traversals and shortest paths", "Trees"),
    ],
    "Databases": [
        ("Relational model", "SQL, relations and constraints"),
        ("Normalization", "Keys and normal forms", "Relational model"),
        ("Indexing", "File organization and indexes", "Relational model"),
    ],
}
CS: dict[str, list[tuple[str, ...]]] = {
    "Engineering mathematics": [("Logic", "Predicates, sets, groups, combinatorics")],
    "Digital logic": [
        ("Representation", "Fixed point, floating point, binary arithmetic"),
        ("Boolean algebra", "Minimization, sequential circuits"),
    ],
    "Architecture": [
        ("Addressing", "Instruction modes, I/O, interrupts"),
        ("Cache", "Memory hierarchy and mapping"),
        ("Pipelining", "Hazards and instruction flow"),
    ],
    "Algorithm design": [
        ("Complexity", "Worst case time and memory, hashing"),
        ("Optimization", "Greedy, dynamic programming, divide and conquer"),
    ],
    "Computation": [
        ("Automata", "Regular languages, grammars, pushdown machines"),
        ("Decidability", "Turing machines, undecidability"),
    ],
    "Compilers": [
        ("Parsing", "Tokens, grammars, syntax translation"),
        ("Code generation", "Intermediate code, data flow", "Parsing"),
    ],
    "Operating systems": [
        ("Processes", "Threads, scheduling, synchronization"),
        ("Deadlock", "Resource contention", "Processes"),
        ("Virtual memory", "Memory management, paging, files"),
    ],
    "Database systems": [("Transactions", "Concurrency control", "Relational model")],
    "Networking": [
        ("IPv4", "Address blocks, fragmentation, routing"),
        ("Transport", "TCP flow, congestion, HTTP and DNS"),
    ],
}
DA: dict[str, list[tuple[str, ...]]] = {
    "Statistics": [
        ("Inference", "Sampling, tests and confidence intervals", "Probability"),
        ("Distributions", "Normal, Poisson and exponential models"),
    ],
    "Linear algebra": [
        ("Decompositions", "LU, SVD, projections, vector spaces", "Matrices")
    ],
    "Optimization": [("Taylor expansion", "Single-variable minimization", "Calculus")],
    "Warehousing": [
        ("Data transformation", "Sampling, compression, multidimensional schemas")
    ],
    "Machine learning": [
        ("Regression", "Linear and logistic models, ridge"),
        ("Classification", "Decision trees, cross-validation, nearest neighbours"),
        (
            "Clustering and PCA",
            "Hierarchical clustering, dimensionality reduction",
            "Matrices",
        ),
    ],
    "Artificial intelligence": [
        ("AI search", "Informed and adversarial search"),
        ("Logic", "Predicates, exact and approximate inference"),
    ],
}


def link(year: int, code: str) -> str:
    return BASE[year] + (
        f"/static/doc/GATE2027_Syllabus/{code}_GATE2027_Syllabus.pdf"
        if year == 2027
        else f"/doc/GATE2026_Syllabus/{code}_2026_Syllabus.pdf"
    )


def syllabus(p: Profile) -> list[Json]:
    if p.year not in BASE:
        return []
    items = []
    codes = ["GA"] + ([p.paper] if p.paper in PAPERS else [])
    for code in codes:
        groups: dict[str, list[tuple[str, ...]]]
        if code == "GA":
            groups = GA
        else:
            groups = {**COMMON, **(CS if code == "CS" else DA)}
            if code == "CS":
                extra = (
                    ("Control unit", "Hardwired and microprogrammed control")
                    if p.year == 2027
                    else ("Network protocols", "ARP and addressing support")
                )
                groups["Architecture" if p.year == 2027 else "Networking"] = [
                    *groups["Architecture" if p.year == 2027 else "Networking"],
                    extra,
                ]
        for unit, topics in groups.items():
            for row in topics:
                sub = row[1]
                if row[0] == "Programming":
                    sub = (
                        "C, recursion" if code == "CS" else "Python"
                    ) + ", stacks and queues"
                items.append(
                    dict(
                        subject="General Aptitude" if code == "GA" else unit,
                        unit=unit,
                        topic=row[0],
                        subtopics=sub,
                        prerequisite=row[2] if len(row) > 2 else "",
                        version=f"{code} · {p.year} · v1",
                        url=link(p.year, code),
                        official=True,
                    )
                )
    return items


def resources(p: Profile) -> list[Json]:
    result = []
    for code in ("GA", p.paper):
        if p.year in BASE and code in {"GA", "CS", "DA"}:
            result.append(
                dict(
                    title=f"GATE {p.year} {code} syllabus",
                    provider="IIT Madras" if p.year == 2027 else "IIT Guwahati",
                    url=link(p.year, code),
                    topic=code,
                    kind="PDF",
                    level="All",
                    minutes=15,
                )
            )
    for title, topic, path, level in [
        (
            "Introduction to Algorithms",
            "Sorting, searching, graphs",
            "6-006-introduction-to-algorithms-spring-2020",
            "Intermediate",
        ),
        (
            "Introduction to Probability and Statistics",
            "Probability, inference",
            "18-05-introduction-to-probability-and-statistics-spring-2022",
            "Beginner",
        ),
        (
            "Mathematics for Computer Science",
            "Logic, counting, graphs",
            "6-042j-mathematics-for-computer-science-spring-2015",
            "Intermediate",
        ),
    ]:
        result.append(
            dict(
                title=title,
                topic=topic,
                url="https://ocw.mit.edu/courses/" + path + "/",
                level=level,
                minutes=45,
                provider="MIT OpenCourseWare",
                kind="Course · one study block",
            )
        )
    return [{**r, "verified": "2026-12-16"} for r in result]
