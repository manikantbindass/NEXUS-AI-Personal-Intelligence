"""Bounded, text-selectable practice handouts. Only literal text enters the template."""

import json
from html import escape
from io import BytesIO


def render(raw: str) -> bytes:
    from typing import Any

    import pymupdf as pdf

    engine: Any = pdf

    data = json.loads(raw)

    def safe(value: str) -> str:
        # Break long tokens for narrow pages.
        return " ".join(
            escape(word[i : i + 42])
            for word in value.split()
            for i in range(0, len(word), 42)
        )

    exam = safe(data["exam"])
    paper = data["paper"]
    questions = paper["questions"]
    css = """body{margin:0;padding:0;font:11pt sans-serif;color:#1b2741}h1{font:26pt serif;color:#12465a}
    h3{font:bold 11pt sans-serif;color:#7f3650;margin:5pt 0}p{margin:3pt 0}
    .item{page-break-inside:avoid;border-top:1pt solid #d8e0ee;padding:4pt 0}
    .sub{color:#116461;font:bold 10pt sans-serif}"""
    target = BytesIO()
    writer = engine.DocumentWriter(target)
    for key in range(2 if data["solutions"] else 1):
        title = "Answers and review" if key else "Practice paper"
        header = f'<p class="sub">NEXUS AI   /   EXAM HUB   /   {title.upper()}</p><h1>{exam}</h1><p>{safe(paper["label"])}. Independent practice, not an official paper.</p>'
        parts = [
            header,
            "<p>Check the reasoning and self-review written responses.</p>"
            if key
            else "<p>Choose one option for MCQ, all valid options for Multiple. Write other answers separately.</p>",
        ]
        for n, q in enumerate(questions, 1):
            block = [
                f'<div class="item"><h3>{n:02} / {safe(q["topic"])}    ·    {safe(q["kind"])}</h3>'
            ]
            if key:
                block.append(f"<p><b>{safe(q['key'])}</b></p><p>{safe(q['why'])}</p>")
            else:
                block.append(f"<p>{safe(q['prompt'])}</p>")
                options = q["options"]
                if options:
                    separator = (
                        " &nbsp; &nbsp; " if sum(map(len, options)) < 58 else "<br>"
                    )
                    rows = separator.join(
                        f"<b>{chr(65 + i)}.</b> {safe(v)}"
                        for i, v in enumerate(options)
                    )
                    block.append(f"<p>{rows}</p>")
            parts.append("".join(block) + "</div>")
        page = writer.begin_page(engine.paper_rect("a4"))
        top = 40
        # Measure each block first so a question always travels with its choices.
        for html in ["".join(parts[:2]), *parts[2:]]:
            for attempt in range(2):
                story = engine.Story(html=html, user_css=css)
                more, rect = story.place(engine.Rect(43, top, 552, 794))
                if not more:
                    story.draw(page)
                    top = rect[3]
                    break
                if attempt:
                    raise ValueError
                writer.end_page()
                page = writer.begin_page(engine.paper_rect("a4"))
                top = 40
        writer.end_page()
    writer.close()
    return target.getvalue()
