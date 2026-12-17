"""Only explicit endpoints can be requested. Directory entries open in the reader's browser."""

from typing import NamedTuple


class Feed(NamedTuple):
    institution: str
    category: str
    root: str
    path: str


RBI = "https://rbi.org.in"
WB = "https://api.worldbank.org"
FEEDS = {
    "rbi-news": Feed("RBI", "Press release", RBI, "/pressreleases_rss.xml"),
    "rbi-notices": Feed("RBI", "Notification", RBI, "/notifications_rss.xml"),
    "rbi-publications": Feed("RBI", "Publication", RBI, "/Publication_rss.xml"),
    "sebi": Feed("SEBI", "Regulation", "https://www.sebi.gov.in", "/sebirss.xml"),
    "pib": Feed(
        "PIB",
        "Government",
        "https://pib.gov.in",
        "/RssMain.aspx?ModId=6&Lang=1&Regid=1",
    ),
    "bis": Feed(
        "BIS", "Global finance", "https://www.bis.org", "/doclist/all_pressrels.rss"
    ),
    "fed": Feed(
        "Federal Reserve",
        "Global finance",
        "https://www.federalreserve.gov",
        "/feeds/press_monetary.xml",
    ),
    "ecb": Feed(
        "ECB", "Global finance", "https://www.ecb.europa.eu", "/rss/press.html"
    ),
    "boe": Feed(
        "Bank of England",
        "Global finance",
        "https://www.bankofengland.co.uk",
        "/rss/news",
    ),
    "boj": Feed(
        "Bank of Japan",
        "Global finance",
        "https://www.boj.or.jp",
        "/en/rss/whatsnew.xml",
    ),
}
SERIES = {
    "gdp": ("NY.GDP.MKTP.KD.ZG", "GDP growth"),
    "cpi": ("FP.CPI.TOTL.ZG", "CPI inflation"),
    "jobs": ("SL.UEM.TOTL.ZS", "Unemployment"),
}
COUNTRIES = {
    "IND": "India",
    "USA": "United States",
    "CHN": "China",
    "DEU": "Germany",
    "JPN": "Japan",
}
for key, (indicator, name) in SERIES.items():
    FEEDS[key] = Feed(
        "World Bank",
        name,
        WB,
        f"/v2/country/{';'.join(COUNTRIES)}/indicator/{indicator}?format=json&per_page=100&mrnev=8",
    )

DIRECTORY = {
    "Government": {
        "Ministry of Finance": "finmin.gov.in",
        "Department of Financial Services": "financialservices.gov.in",
        "NITI Aayog": "www.niti.gov.in",
        "Budget and Economic Survey": "www.indiabudget.gov.in",
        "MoSPI and NSO": "www.mospi.gov.in",
    },
    "Banking": {
        "NABARD": "www.nabard.org",
        "State Bank of India": "sbi.co.in",
        "NPCI": "www.npci.org.in",
    },
    "Global finance": {
        "IMF": "www.imf.org",
        "World Bank": "www.worldbank.org",
        "ADB": "www.adb.org",
        "FSB": "www.fsb.org",
        "OECD": "www.oecd.org",
        "WTO": "www.wto.org",
        "UNCTAD": "unctad.org",
    },
    "Secondary": {
        "Reuters": "www.reuters.com",
        "Economic Times": "economictimes.indiatimes.com",
        "Business Standard": "www.business-standard.com",
        "Mint": "www.livemint.com",
    },
}
SYLLABUS = "https://www.rbi.org.in/hindi1/Upload/content/PDFs/DEPR29042026_HA2.pdf"
PAPERS = [
    "Economic and Social Issues · growth, poverty, social justice, fiscal and monetary policy, the Budget, Economic Survey and globalisation",
    "English · written expression and understanding of the topic",
    "General Finance and Management · RBI functions, banking, markets, risk, management theory, organisational behaviour and ethics",
]


def syllabus(year: int | None) -> dict[str, object]:
    return (
        {
            "year": year,
            "source": SYLLABUS,
            "papers": PAPERS,
            "section": "General · Appendix II · Phase II · pp. 38–40",
        }
        if year == 2026
        else {
            "year": year,
            "source": "",
            "papers": [],
            "section": "No checked syllabus for this selection. General study only.",
        }
    )
