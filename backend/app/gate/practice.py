"""Original, locally parameterised exercises with exact arithmetic."""

import hashlib
import random
import re
from decimal import Decimal
from typing import NamedTuple

from fastapi import HTTPException

from .contracts import Json, Profile, Question, Start, choices, number

LEVELS = ["Easy", "Medium", "Difficult", "Advanced"]


class Lesson(NamedTuple):
    formula: str
    meaning: str
    derive: str
    pitfall: str
    prompt: str
    comparison: str


LESSONS = {
    "Percentages and ratios": Lesson(
        "part = total × percent / 100",
        "A percentage is a fraction of a hundred.",
        "Divide the whole into 100 equal shares. Take the stated number of shares.",
        "Use the original quantity as the base.",
        "What is {b}% of {a}00?",
        "A ratio compares two quantities. A percentage scales the ratio to 100.",
    ),
    "Counting": Lesson(
        "C(n, 2) = n(n − 1)/2",
        "A pair is unordered.",
        "Choose the first object in n ways and the next in n−1 ways. Each pair occurs twice, so divide by two.",
        "Do not count both orders.",
        "How many unordered pairs of distinct members can be drawn from {a} people?",
        "Ordered selections have twice as many outcomes here.",
    ),
    "Data interpretation": Lesson(
        "mean = sum / count",
        "The mean shares a total equally.",
        "A sequence with constant increment has pairs of extremes with equal sum. Average the endpoints.",
        "Do not report the sum.",
        "Find the mean of all integers from {a} to {c}, inclusive.",
        "The median uses position. It coincides with the mean in this progression.",
    ),
    "Probability": Lesson(
        "P(A ∩ B) = P(A)P(B) for independent events",
        "Independence means learning B does not change the probability of A.",
        "Use P(A ∩ B) = P(A|B)P(B), then substitute P(A) for P(A|B).",
        "Do not multiply marginals without independence.",
        "Independent events have probabilities {a}% and {b}%. What is 10000 times the probability that both occur?",
        "Mutually exclusive events cannot occur together. Independent positive-probability events can.",
    ),
    "Matrices": Lesson(
        "det([[a,b],[c,d]]) = ad − bc",
        "A determinant measures signed area scaling in two dimensions.",
        "Expand along the first row. The two cofactors are d and −c.",
        "Subtract the off-diagonal product.",
        "Find the determinant of [[{a}, {b}], [2, {a}]].",
        "Rank counts independent columns. A zero determinant rules out full rank for a square matrix.",
    ),
    "Calculus": Lesson(
        "d(x²)/dx = 2x",
        "A derivative measures local rate of change.",
        "Expand (x+h)²−x² = 2xh+h². Divide by h and let h tend to zero.",
        "A constant term vanishes.",
        "For f(x) = {b}x² + {a}, evaluate f′({a}).",
        "An integral accumulates area. A derivative gives slope.",
    ),
    "Representation": Lesson(
        "maximum unsigned value = 2ⁿ − 1",
        "Each bit doubles the number of possible patterns.",
        "Multiply two choices per bit. Subtract one because counting starts at zero.",
        "Signed two’s complement has a smaller positive maximum.",
        "What is the largest unsigned integer representable with {k} bits?",
        "The number of patterns is one greater than the largest unsigned value.",
    ),
    "Trees": Lesson(
        "edges = vertices − 1",
        "A tree is connected and acyclic.",
        "Start from one vertex. Each new vertex needs exactly one edge to keep connectivity without cycles.",
        "A forest with several components has fewer edges.",
        "How many edges are in a tree with {a} vertices?",
        "A connected graph with a cycle can have more edges.",
    ),
    "Graphs": Lesson(
        "edges = n(n−1)/2",
        "A simple complete undirected graph connects every distinct pair.",
        "Sum degrees to get n(n−1). Every undirected edge contributes twice.",
        "Exclude loops and avoid double counting.",
        "How many edges are in the simple undirected complete graph on {a} vertices?",
        "A complete directed graph without loops has n(n−1) arcs.",
    ),
    "Searching": Lesson(
        "worst-case checks = ⌊log₂ n⌋ + 1",
        "Binary search halves a sorted search interval.",
        "For 2ᵏ−1 elements, k midpoint checks suffice and are necessary in the worst case.",
        "Count comparisons, not the final empty range.",
        "A sorted array has {n} distinct keys. How many midpoint probes does standard binary search need in the worst case for a successful search?",
        "Linear search may inspect every element.",
    ),
    "Sorting": Lesson(
        "inversions = n(n−1)/2 in descending order",
        "An inversion is a pair of positions whose values are out of ascending order.",
        "Every earlier value exceeds every later one. Sum 1 through n−1.",
        "Count shifts, not comparisons with the loop guard.",
        "How many inversions occur in a strictly decreasing array of {a} keys?",
        "Sorted distinct keys have no inversions.",
    ),
    "Relational model": Lesson(
        "|R × S| = |R| × |S|",
        "A cross join pairs every row on the left with every row on the right.",
        "For each of the first relation’s rows, enumerate every row in the other relation.",
        "An equality join may return fewer rows.",
        "SQL tables contain {a} and {b} rows. How many rows are returned by their CROSS JOIN without filtering or DISTINCT?",
        "An inner join with a condition retains only matching pairs.",
    ),
    "Virtual memory": Lesson(
        "pages = ⌈bytes / page size⌉",
        "Paging allocates an integral number of fixed-size pages.",
        "Divide the requested size by the page size and round up when a remainder exists.",
        "Do not truncate the final partial page.",
        "A contiguous allocation of {c} KiB starts at a page boundary. How many 4 KiB pages does it occupy?",
        "A frame is a physical slot. A page refers to the virtual unit.",
    ),
    "IPv4": Lesson(
        "block size = 2^(32 − prefix)",
        "The prefix fixes the high bits of a 32-bit address.",
        "Subtract prefix length from 32. Every remaining bit has two choices.",
        "Count all addresses when asked for block size.",
        "How many IPv4 addresses in total belong to a /{prefix} CIDR block?",
        "Usable host count can differ from total block size.",
    ),
    "Classification": Lesson(
        "accuracy = correct / total",
        "Accuracy is the fraction of predictions equal to their labels.",
        "Sum correct predictions across all classes and divide by all predictions.",
        "Do not divide only by predicted positives.",
        "A classifier makes {a} correct predictions out of 100. What is its accuracy in percent?",
        "Precision restricts the denominator to predicted positives.",
    ),
    "Programming": Lesson(
        "stack size = pushes − successful pops",
        "A stack removes the last item inserted.",
        "Each push adds one item. Each successful pop removes one.",
        "Do not subtract a failed pop.",
        "An empty unbounded stack receives {c} pushes followed by {a} pops. How many items remain?",
        "A queue removes the earliest arrival.",
    ),
}
GENERATED = "AI-generated practice · local templates"


def fingerprint(text: str) -> str:
    return hashlib.sha256(" ".join(text.casefold().split()).encode()).hexdigest()[:24]


def example(topic: str, a: int, b: int, k: int) -> tuple[str, int, str]:
    c = a + 2 * b
    v = dict(a=a, b=b, k=k, c=c, n=2**k - 1, prefix=32 - k)
    pair = a * (a - 1) // 2
    answer, calc = {
        "Percentages and ratios": (a * b, f"{a}00 × {b} / 100"),
        "Counting": (pair, f"{a} × {a - 1} / 2"),
        "Graphs": (pair, f"{a} × {a - 1} / 2"),
        "Sorting": (pair, f"{a} × {a - 1} / 2"),
        "Data interpretation": (a + b, f"({a} + {c}) / 2"),
        "Probability": (a * b, f"10000 × {a}/100 × {b}/100"),
        "Matrices": (a * a - 2 * b, f"{a}² − 2 × {b}"),
        "Calculus": (2 * a * b, f"2 × {b} × {a}"),
        "Representation": (2**k - 1, f"2^{k} − 1"),
        "Trees": (a - 1, f"{a} − 1"),
        "Searching": (k, f"log₂({2**k - 1} + 1)"),
        "Relational model": (a * b, f"{a} × {b}"),
        "Virtual memory": ((c + 3) // 4, f"⌈{c}/4⌉"),
        "IPv4": (2**k, f"2^(32 − {32 - k})"),
        "Classification": (a, f"100 × {a}/100"),
        "Programming": (c - a, f"{c} − {a}"),
    }[topic]
    return LESSONS[topic].prompt.format(**v), answer, f"{calc} = {answer}"


def explain(topic: str, level: str, prompt: str, previous: str = "") -> str:
    lesson = LESSONS.get(topic)
    if not lesson:
        return "No reviewed lesson for this topic yet. Use the cited syllabus and your notes. Choose a topic marked Tutor for a worked explanation."
    question, value, calc = example(topic, 8, 5, 4)
    parts = [
        lesson.meaning,
        lesson.formula,
        "1. " + lesson.derive,
        "2. " + question,
        "3. " + calc + ".",
    ]
    if level in ("Advanced", "Intermediate") or re.search(
        "compare|differ|why", prompt, re.I
    ):
        parts.append(lesson.comparison)
    if level in ("GATE", "Advanced") or re.search("mistake|trap", prompt, re.I):
        parts.append("Exam trap · " + lesson.pitfall)
    if re.search("another|simpler|next|again", prompt, re.I):
        q, _, solution = example(topic, 4, 2, 3)
        parts.extend([q, solution])
    if re.search("short|formula|recap", prompt, re.I):
        parts = [lesson.formula, lesson.pitfall]
    if previous and re.search("why|how|that|this", prompt, re.I):
        parts.insert(0, "Continuing " + topic + " · " + lesson.comparison)
    return "\n".join(dict.fromkeys(parts))


ASSERTIONS = {
    "Percentages and ratios": (
        "Equal percentage rises and falls always cancel.",
        "The second percentage uses the increased base.",
        "D",
        "100 rising 10% becomes 110, then falling 10% becomes 99.",
    ),
    "Counting": (
        "Five people form ten distinct unordered pairs.",
        "Each unordered pair corresponds to two ordered selections.",
        "A",
        "Divide 5 × 4 by two.",
    ),
    "Data interpretation": (
        "Adding one to every observation increases its mean by one.",
        "The median of three distinct numbers is the middle value after sorting.",
        "B",
        "Both hold independently. The sum increases by the sample size.",
    ),
    "Probability": (
        "Disjoint events of positive probability are independent.",
        "Disjoint events have zero intersection probability.",
        "D",
        "The product of two positive probabilities is positive.",
    ),
    "Matrices": (
        "A square matrix with determinant zero is singular.",
        "Every singular square matrix is the zero matrix.",
        "C",
        "A diagonal matrix with entries 1 and 0 is singular and nonzero.",
    ),
    "Calculus": (
        "The derivative of x² is zero at zero.",
        "Every differentiable function has zero derivative at zero.",
        "C",
        "2x vanishes there. The derivative of x is always one.",
    ),
    "Representation": (
        "Eight unsigned bits can store 256.",
        "Eight bits give 256 distinct patterns.",
        "D",
        "The patterns encode integers from zero to 255.",
    ),
    "Trees": (
        "Deleting any edge of a tree disconnects it.",
        "There is a unique simple path between each pair of distinct vertices in a tree.",
        "A",
        "Deletion destroys the only path between the endpoints.",
    ),
    "Graphs": (
        "Every simple complete undirected graph with four vertices has six edges.",
        "A connected graph can contain a cycle.",
        "B",
        "Count the six unordered pairs. The possibility of cycles alone cannot determine this count.",
    ),
    "Searching": (
        "Binary search requires a sorted input for its usual guarantee.",
        "A midpoint comparison must safely eliminate an entire side.",
        "A",
        "Without ordering, the discarded side may contain the target.",
    ),
    "Sorting": (
        "A strictly increasing array has no inversions.",
        "Every pair of distinct positions is an inversion.",
        "C",
        "An inversion requires the earlier key to be larger.",
    ),
    "Relational model": (
        "Cross joining with an empty table yields an empty result.",
        "A cross join emits one row for each pair of input rows.",
        "A",
        "One factor in the product is zero.",
    ),
    "Virtual memory": (
        "An aligned 5 KiB region fits in one 4 KiB page.",
        "Each page covers at most 4 KiB in this system.",
        "D",
        "The final KiB needs a second page.",
    ),
    "IPv4": (
        "A /24 block contains 256 addresses.",
        "A /24 prefix leaves eight variable address bits.",
        "A",
        "There are 2⁸ distinct suffixes.",
    ),
    "Classification": (
        "A model can have high accuracy while missing all positive cases.",
        "Accuracy counts only positive cases.",
        "C",
        "Always predicting negative on 99 negatives and one positive gives 99% accuracy.",
    ),
    "Programming": (
        "A successful pop removes the newest stack item.",
        "A FIFO queue removes the earliest remaining arrival.",
        "B",
        "These are independent definitions of LIFO and FIFO.",
    ),
}


# Correct alternative first, followed by three distinct distractors.
CONCEPTS = {
    "Percentages and ratios": (
        "Which quantity is the denominator of a relative increase?",
        "Initial value",
        "Final value",
        "Difference",
        "Sum",
    ),
    "Counting": (
        "Which modification makes an ordered selection of two distinct objects unordered?",
        "Identify each pair with its reverse",
        "Allow repetition",
        "Add both orders",
        "Remove the second object",
    ),
    "Data interpretation": (
        "Which statistic is always preserved when two observations change by equal and opposite amounts?",
        "Arithmetic mean",
        "Median",
        "Range",
        "Standard deviation",
    ),
    "Probability": (
        "For positive P(B), which equation is equivalent to independence?",
        "P(A|B) = P(A)",
        "P(A|B) = P(B)",
        "P(A ∩ B) = 0",
        "P(A ∪ B) = 1",
    ),
    "Matrices": (
        "What does a negative determinant of a real 2 × 2 matrix imply geometrically?",
        "Orientation reverses",
        "Area collapses to zero",
        "All vectors are fixed",
        "Angles are preserved",
    ),
    "Calculus": (
        "What does f′(a) represent geometrically for a differentiable real function?",
        "Slope of the tangent at a",
        "Height of the curve at a",
        "Integral from zero to a",
        "Slope of the normal at a",
    ),
    "Representation": (
        "Why is the largest n-bit unsigned value less than the number of patterns?",
        "One pattern represents zero",
        "A sign bit is required",
        "Leading zeros are forbidden",
        "Two encodings represent zero",
    ),
    "Trees": (
        "Which single property characterizes a finite undirected tree?",
        "Exactly one simple path between each pair of vertices",
        "No isolated vertices",
        "An even number of vertices",
        "All vertices have equal degree",
    ),
    "Graphs": (
        "What is counted twice in a degree sum for a simple undirected graph?",
        "Each edge",
        "Each vertex",
        "Every cycle",
        "Each connected component",
    ),
    "Searching": (
        "What enables binary search to discard half the array after comparing a midpoint?",
        "Ordering of keys",
        "Contiguous memory alone",
        "Equal spacing of values",
        "A power-of-two length",
    ),
    "Sorting": (
        "Which pair of indices i < j forms an inversion for ascending order?",
        "a[i] > a[j]",
        "a[i] = a[j]",
        "a[i] < a[j]",
        "Any adjacent pair",
    ),
    "Relational model": (
        "Which SQL operation directly produces every pairing of two tables’ rows?",
        "CROSS JOIN",
        "UNION ALL",
        "INTERSECT",
        "EXCEPT",
    ),
    "Virtual memory": (
        "How should a nonintegral quotient of aligned allocation size and page size be rounded to count pages touched?",
        "Up",
        "Down",
        "To nearest integer",
        "To nearest even integer",
    ),
    "IPv4": (
        "Which bits vary within a CIDR block?",
        "Bits following the prefix",
        "Only the prefix bits",
        "Only the first octet",
        "No bits",
    ),
    "Classification": (
        "Which observations contribute to the denominator of overall accuracy?",
        "All evaluated examples",
        "Only positive predictions",
        "Only actual negatives",
        "Only mistakes",
    ),
    "Programming": (
        "Which operation order describes a stack?",
        "Last in, first out",
        "First in, first out",
        "Smallest value first",
        "Random removal",
    ),
}


def conceptual(topic: str, style: str, marks: int, rng: random.Random) -> Json:
    lesson = LESSONS[topic]
    if style == "Assertion":
        claim, reason, answer, solution = ASSERTIONS[topic]
        statement = (
            f"Assertion · {claim} Reason · {reason} Choose the correct assessment."
        )
        opts = [
            "Both true, reason explains assertion",
            "Both true, reason does not explain assertion",
            "Only assertion true",
            "Only reason true",
        ]
    else:
        statement, *opts = CONCEPTS[topic]
        correct = opts[0]
        rng.shuffle(opts)
        answer = "ABCD"[opts.index(correct)]
        solution = f"{correct}. {lesson.meaning} {lesson.comparison}"
    q = Question.model_validate(
        dict(
            statement=statement,
            topic=topic,
            kind="MCQ",
            marks=marks,
            answer=answer,
            options=opts,
            solution=solution + " " + lesson.derive,
            hint=lesson.formula,
            difficulty="Medium",
        )
    )
    return {
        **q.model_dump(),
        "key": fingerprint(statement),
        "source": GENERATED,
        "style": style,
    }


def generate(topic: str, level: str, kind: str, marks: int, rng: random.Random) -> Json:
    if kind in ("Concept", "Assertion"):
        return conceptual(topic, kind, marks, rng)
    lesson = LESSONS[topic]
    tier = LEVELS.index(level)
    a = rng.randint(4, 22) + tier * 20
    b = rng.randint(2, 9) + tier * 4
    k = rng.randint(2, 13) + tier * 4
    statement, value, calc = example(topic, a, b, k)
    if tier >= 2:
        factor = rng.randint(2, 9)
        offset = rng.randint(1, 19)
        statement += f" Call the result x. Report {factor}x + {offset}."
        calc += f". Then {factor} × {value} + {offset} = {value * factor + offset}"
        value = value * factor + offset
    if tier == 3:
        mod = rng.randint(7, 19)
        statement += f" Finally give only the least nonnegative residue of that expression modulo {mod}."
        calc += f". Remainder modulo {mod} = {value % mod}"
        value %= mod
    solution = f"{lesson.formula}. {lesson.derive} {calc}."
    opts = []
    answer = str(value)
    if kind == "MCQ":
        candidates = [value, value + 1, value - 1, value + max(2, b)]
        rng.shuffle(candidates)
        opts = [str(x) for x in candidates]
        answer = "ABCD"[candidates.index(value)]
        solution += " " + " ".join(
            f"{ch} differs by {x - value:+d}."
            for ch, x in zip("ABCD", candidates, strict=True)
            if x != value
        )
    if kind == "MSQ":
        statement += " Select every true statement about the final integer y."
        checks = [
            (f"y is {'even' if value % 2 == 0 else 'odd'}", True),
            (f"y ≤ {value + 1}", True),
            (f"y < {value - 1}", False),
            (f"y = {value + 2}", False),
        ]
        rng.shuffle(checks)
        opts = [x for x, _ in checks]
        answer = "".join("ABCD"[i] for i, (_, ok) in enumerate(checks) if ok)
        solution += " " + " ".join(
            f"{'ABCD'[i]} is {'true' if ok else 'false'} for y = {value}."
            for i, (_, ok) in enumerate(checks)
        )
    q = Question.model_validate(
        dict(
            statement=statement,
            topic=topic,
            kind=kind,
            marks=marks,
            answer=answer,
            options=opts,
            solution=solution,
            hint=lesson.formula,
            difficulty=level,
        )
    )
    return {**q.model_dump(), "key": fingerprint(statement), "source": GENERATED}


def make(p: Profile, topics: list[Json], req: Start, seed: int) -> list[Json]:
    rng = random.Random(seed)
    allowed = {t["topic"]: t for t in topics if t["topic"] in LESSONS and t["official"]}
    pool = [t for t in allowed if not req.topics or t in req.topics]
    if req.topics and not set(req.topics) <= set(allowed):
        raise HTTPException(
            422,
            "A selected topic has no practice template. Choose another or import questions.",
        )
    full = req.mode == "Full mock"
    if req.kind in ("Concept", "Assertion") and (
        req.count > len(pool) or req.difficulty not in (None, "Medium")
    ):
        raise HTTPException(
            422, f"Choose up to {len(pool)} distinct Medium questions for this format."
        )
    rng.shuffle(pool)
    if not pool or (full and (p.paper not in ("CS", "DA") or req.topics)):
        raise HTTPException(
            422,
            "Choose an available study map. Full mocks need the complete CS or DA map.",
        )
    out: list[Json] = []
    seen = set()
    for i in range(65 if full else req.count):
        group = pool
        marks = 1 if i % 2 == 0 else 2
        if full:
            marks = 1 if i < 5 or 10 <= i < 35 else 2
            group = [
                t
                for t in pool
                if (allowed[t]["subject"] == "General Aptitude") == (i < 10)
            ]
            if p.paper == "CS" and i >= 10:
                group = [
                    t
                    for t in group
                    if (allowed[t]["subject"] == "Math foundations")
                    == (i in {*range(10, 15), *range(35, 39)})
                ]
        for attempt in range(150):
            topic = group[(i + attempt) % len(group)]
            kind = req.kind or ["MCQ", "MSQ", "NAT"][i % 3]
            q = generate(topic, req.difficulty or p.difficulty, kind, marks, rng)
            if q["key"] not in seen:
                seen.add(q["key"])
                out.append(
                    {
                        **q,
                        "subject": allowed[topic]["subject"],
                        "subtopic": LESSONS[topic].formula.split(" =")[0],
                    }
                )
                break
        else:
            raise HTTPException(
                422,
                "Insufficient distinct variants. Reduce the count or mix more topics.",
            )
    return out


def evaluate(q: Json, raw: str, penalty: bool) -> tuple[str, int]:
    answer = raw.strip().upper()
    if not answer:
        return "Skipped", 0
    if q["kind"] == "NAT":
        if not number(answer):
            raise HTTPException(422, "Enter a decimal number.")
        limits = q["answer"].split(":")
        correct = Decimal(limits[0]) <= Decimal(answer) <= Decimal(limits[-1])
    else:
        if not choices(q["kind"], answer):
            raise HTTPException(422, "Invalid answer selection.")
        correct = set(answer) == set(q["answer"])
    marks = int(q["marks"])
    if correct:
        return "Correct", 3 * marks
    return "Incorrect", -marks if penalty and q["kind"] == "MCQ" else 0
