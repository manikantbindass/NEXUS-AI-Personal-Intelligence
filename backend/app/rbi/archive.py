"""Dated, manually reviewed public-source summaries. Imported only on request."""

from datetime import date
from decimal import Decimal

from .contracts import Point, Publication

REVIEWED = "2026-12-17"


def rate(name: str, day: str, value: str) -> Point:
    return Point(
        name=name,
        value=Decimal(value),
        unit="%",
        period=day,
        frequency="Decision",
        status="Reported",
    )


def reviewed() -> list[Publication]:
    rows = []
    for day, prid, repo, sdf, msf, gdp, cpi, action, reason in [
        (
            "2026-10-07",
            63742,
            "5.50",
            "5.25",
            "5.75",
            "7.1",
            "5.2",
            "raised the repo rate by 25 basis points and shifted to calibrated tightening",
            "The committee discussed inflation risks from commodity costs and strong monetary and credit growth.",
        ),
        (
            "2026-12-04",
            64116,
            "6.00",
            "5.75",
            "6.25",
            "7.5",
            "5.3",
            "increased the repo rate by 50 basis points and retained calibrated tightening",
            "The committee cited wider price pressures and the need to anchor expectations while growth remained resilient.",
        ),
    ]:
        rows.append(
            Publication(
                title=f"RBI monetary policy decision · {day}",
                institution="RBI",
                department="Monetary Policy Committee",
                topic="Monetary policy",
                category="MPC resolution",
                published=date.fromisoformat(day),
                event=date.fromisoformat(day),
                reference="Decision date and FY 2026–27 projections",
                url=f"https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid={prid}",
                section="Decision, growth and inflation outlook, rationale",
                summary=f"The MPC {action}.",
                rationale=reason,
                points=[
                    rate("Repo", day, repo),
                    rate("SDF", day, sdf),
                    rate("MSF", day, msf),
                    rate("Bank rate", day, msf),
                    *[
                        Point(
                            name=name,
                            value=Decimal(v),
                            unit="%",
                            period="FY2027",
                            frequency="Annual",
                            status="Forecast",
                        )
                        for name, v in [("GDP growth", gdp), ("CPI inflation", cpi)]
                    ],
                ],
            )
        )
    rows.extend(
        [
            Publication(
                title="Commercial bank reserve requirements · CRR and SLR",
                institution="RBI",
                identifier="RBI/DOR/2025-26/150",
                department="Department of Regulation",
                topic="Banking",
                category="Directions",
                published=date(2025, 11, 28),
                revision="Updated 2026-11-27",
                affected="Commercial banks within the direction’s scope",
                reference="Historical schedule in paragraph 9",
                url="https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13160",
                section="Paragraphs 9 and 25",
                summary="The directions describe a phased cash reserve schedule and a statutory liquidity requirement of 18% of the applicable liabilities base. Read the definitions and amendments before using either figure.",
                points=[
                    rate("CRR", d, v)
                    for d, v in [
                        ("2025-09-06", "3.75"),
                        ("2025-10-04", "3.5"),
                        ("2025-11-01", "3.25"),
                        ("2025-11-29", "3.0"),
                    ]
                ],
            ),
            Publication(
                title="Economic Survey 2025–26 · bank asset quality",
                institution="Ministry of Finance",
                topic="Economy",
                category="Economic Survey",
                published=date(2026, 1, 29),
                reference="September 2025",
                url="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219907&lang=2&reg=3",
                section="Highlights · banking",
                summary="The Survey highlights a decline in the gross non-performing asset ratio. The observation predates the January release.",
                points=[
                    Point(
                        name="Gross NPA ratio",
                        period="2025-09",
                        frequency="Monthly",
                        unit="%",
                        value=Decimal("2.2"),
                        status="Reported",
                    )
                ],
            ),
            Publication(
                title="Union Budget 2026–27 · MSME financing proposals",
                institution="Ministry of Finance",
                topic="Government",
                category="Union Budget",
                published=date(2026, 2, 1),
                reference="FY 2026–27",
                url="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2221455&lang=8&reg=20",
                section="SME Growth Fund and TReDS",
                summary="The Budget proposed an SME growth fund and measures to expand invoice financing through TReDS. Proposals require separate implementation evidence.",
                tags="Financial inclusion, government schemes, trade receivables",
            ),
            Publication(
                title="Digital rupee and UPI · two roles at checkout",
                institution="RBI",
                topic="Fintech",
                category="FAQ",
                published=date(2026, 10, 1),
                revision="FAQ updated 2026-10-01",
                url="https://www.rbi.org.in/scripts/FAQView.aspx/upload/FAQView.aspx?Id=169",
                section="Retail CBDC questions 1 and 19",
                summary="The digital rupee (CBDC) is currency issued by RBI. UPI is a payment mechanism. At a shop, compare spending a wallet balance in e₹ with instructing a transfer from a bank account.",
            ),
            Publication(
                title="World Economic Outlook · October 2026",
                institution="IMF",
                topic="Global finance",
                category="World Economic Outlook",
                published=date(2026, 10, 13),
                reference="Calendar years 2026 and 2027",
                url="https://www.imf.org/-/media/files/publications/weo/2026/october/english/text.pdf#page=26",
                section="Table 1.1 · annual projections · India on calendar basis per footnote 4",
                summary="The IMF projected a slowdown followed by a rebound in global growth. These projections are conditional and can change.",
                points=[
                    Point(
                        name="GDP growth",
                        country=country,
                        frequency="Annual",
                        period=y,
                        value=Decimal(v),
                        unit="%",
                        status="Forecast",
                    )
                    for country, a, b in [
                        ("India", "7.4", "7.0"),
                        ("China", "4.5", "4.0"),
                        ("United States", "2.3", "2.3"),
                        ("Germany", "1.3", "1.1"),
                        ("Japan", "0.7", "0.7"),
                        ("World", "3.1", "3.4"),
                    ]
                    for y, v in [("2026", a), ("2027", b)]
                ],
            ),
        ]
    )
    rows.extend(
        [
            Publication(
                title="India consumer prices · November 2026",
                institution="MoSPI",
                department="National Statistical Office",
                category="CPI release",
                topic="Economy",
                published=date(2026, 12, 14),
                url="https://mospi.gov.in/uploads/latestreleasesfiles/1797245162241-Press%20Release%20of%20CPI%20for%20November%202026.pdf#page=1",
                section="Page 1 · I.A",
                reference="November 2026 vs November 2025",
                summary="NSO reported provisional all-India retail inflation using the 2024 CPI base. This monthly year-on-year figure measures a different period from the MPC’s full-year projection.",
                points=[
                    Point(
                        name="CPI inflation",
                        frequency="Monthly",
                        period="2026-11",
                        value=Decimal("6.17"),
                        unit="%",
                        status="Provisional",
                    )
                ],
            ),
            Publication(
                title="PMJDY · account access and financial inclusion",
                institution="Ministry of Finance",
                topic="Banking",
                category="Government scheme",
                published=date(2026, 8, 27),
                reference="19 August 2026",
                url="https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2303643&lang=1&reg=3",
                section="Account coverage",
                tags="PM Jan Dhan Yojana, deposits, financial inclusion",
                summary="The Ministry counted 59.09 crore Jan Dhan accounts, including 45.95 crore in rural and semi-urban areas. Account coverage alone cannot show regular usage.",
            ),
            Publication(
                title="Global Economic Prospects · June 2026",
                institution="World Bank",
                topic="Global finance",
                category="Outlook",
                published=date(2026, 6, 11),
                url="https://www.worldbank.org/en/news/press-release/2026/06/11/global-economic-prospects-june-2026-press-release",
                section="Opening assessment",
                summary="The World Bank identified energy prices, borrowing costs and inflation as risks to global growth from conflict in the Middle East. The outlook depends on how conditions evolve.",
            ),
            Publication(
                title="Global Financial Stability Report · October briefing",
                institution="IMF",
                topic="Global finance",
                category="Financial stability",
                published=date(2026, 10, 13),
                url="https://www.imf.org/en/news/articles/2026/10/13/tr-101326-press-briefing-transcript-global-financial-stability-report-annual-meetings-2026",
                section="Opening remarks",
                summary="IMF staff highlighted potential shocks from an AI asset repricing, rising yields and cyber threats. These are risk scenarios.",
            ),
            Publication(
                title="India · 2025 Article IV consultation",
                institution="IMF",
                topic="Global finance",
                category="Country assessment",
                published=date(2025, 11, 26),
                url="https://www.imf.org/en/News/Articles/2025/11/24/pr-25392-india-imf-executive-board-concludes-2025-article-iv-consultation",
                section="Press release 25/392 · recent performance",
                reference="FY 2024–25 and Q1 FY 2025–26",
                summary="The IMF discussed India’s economic resilience, reporting growth for a fiscal year and a subsequent quarter. Compare each observation with periods of the same length.",
                points=[
                    Point(
                        name="GDP growth",
                        frequency="Annual",
                        period="FY2025",
                        value=Decimal("6.5"),
                        unit="%",
                        status="Reported",
                    ),
                    Point(
                        name="GDP growth",
                        frequency="Quarterly",
                        period="FY2026-Q1",
                        value=Decimal("7.8"),
                        unit="%",
                        status="Reported",
                    ),
                ],
            ),
        ]
    )
    return rows
