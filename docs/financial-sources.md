# Financial evidence and publisher coverage

[Workspace](../README.md#rbi-intelligence) · [Registry](../backend/app/rbi/registry.py) · [Retrieval](../backend/app/rbi/sources.py) · [Reviewed publications](../backend/app/rbi/archive.py)

## Publisher checks

The registry controls which endpoints the server can read. Each owner can keep checks manual or select 6, 12, 24 or 168 hours per source. **Sources** shows the endpoint, publisher, category, access method, last attempt, last successful check and outcome. The following results are individual read-only checks on 17 December 2026. They describe access from the verification environment.

| Primary source | Method and scope | Result |
| --- | --- | --- |
| [SEBI](https://www.sebi.gov.in/rss.html) | RSS, regulation | 30 dated entries |
| [BIS](https://www.bis.org/rss) | RSS, press releases | 6 dated entries |
| [Federal Reserve](https://www.federalreserve.gov/feeds/feeds.htm) | RSS, monetary policy | 15 dated entries |
| [ECB](https://www.ecb.europa.eu/rss/press.html) | RSS, press releases | 15 dated entries |
| [Bank of England](https://www.bankofengland.co.uk/rss/news) | RSS, news | 30 dated entries |
| [RBI](https://www.rbi.org.in/Scripts/rss.aspx) | RSS, press releases, notifications and publications | HTTP 418 on the robots check. No automated retrieval. |
| [PIB](https://www.pib.gov.in/ViewRss.aspx?lang=1&reg=1) | RSS, finance-related headlines | HTTP 301 on the robots check. Redirect declined. |
| [Bank of Japan](https://www.boj.or.jp/en/rss/whatsnew.xml) | RSS, English updates | Timed out |
| [World Bank](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api) | Indicators API, annual GDP growth, CPI inflation and unemployment | All three checks timed out. Parsing was tested offline. |

The World Bank request selects up to eight nonempty annual values for India, the US, China, Germany and Japan. Codes are `NY.GDP.MKTP.KD.ZG`, `FP.CPI.TOTL.ZG` and `SL.UEM.TOTL.ZS`. The API vintage applies to the dataset. Without an individual publication date these records are excluded from dated briefings.

Directory-only publishers include the Finance Ministry, DFS, NITI Aayog, Ministry of Statistics and Programme Implementation, budget portal, NABARD, SBI, NPCI, IMF, World Bank publications, ADB, FSB, OECD, WTO and UNCTAD. Reuters, Economic Times, Business Standard and Mint are secondary reading links. No subscriptions, scraping or automated access to directory sites. Open the original and use **Library** to record a permitted summary. Primary or secondary attribution on a private entry remains a reader assertion.

## How a document becomes evidence

1. The client checks publisher robots rules and delays, limits response sizes and refuses redirects. Manual checks have a 15-minute cooldown per owner and source. A failure preserves the last successful material. No credentials are sent to publishers.
2. RSS processing considers up to 100 items and retains at most 30 usable entries. It requires a title, publication date and publisher-hosted link. Text is extracted from markup. Linked pages, PDFs and attachments are never executed or retrieved. A headline alone cannot establish a regulatory duty.
3. Classification uses keywords. The parser accepts explicitly labelled department, scope, version, circular number, provisions, rationale and dates when available. A numeric RBI policy observation requires an explicit decision date and an unambiguous labelled rate. Partial descriptions need review. **Library** allows manual entry of missing metadata, figures, tags and a page or section.
4. Versions match a canonical URL or an institution and identifier. A SHA-256 digest detects unchanged content. Historical URL aliases still resolve to the latest version. Conflicting identities are rejected. The publisher, reviewed archive and private import histories are separate so a private entry cannot change an official feed record.
5. Publication determines the reporting window. The reference period describes the measurement. Event, effective and compliance dates drive separate reminders. The recorded timestamp shows when the owner acquired that version. For manual entries it records entry time. For curated entries the source review date is listed separately. Loading old material never makes it today's publication.

## Interpreting a comparison

[Observation rules](../backend/app/rbi/contracts.py) constrain indicator names, units, decimal precision, calendar formats and rate ranges. Fiscal years use the ending year. Series keep countries, issuers, origins, units, frequencies, fiscal bases and projected versus observed values separate. Changes between the last two available points use percentage points for percent series. Gaps can span several periods. A chart shows a single selected value per period. Compare the underlying records when sources disagree.

Briefings rank publisher and reviewed material ahead of imports, then use keyword overlap. They display up to 15 records and the first 12 observations per record. Numeric disagreements for matching periods and units are flagged for review. Check revisions, definitions and methodology before inferring an error. Editorial implications are labelled. The tool cannot verify every sentence, infer applicability from a headline or reconcile conflicting narratives automatically.

## Reviewed material

The optional archive was checked on 17 December 2026. It contains short dated summaries with links and sections. These are a starting collection for study.

- Compare the [October](https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=63742) and [December](https://rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64116) MPC decisions. Read [commercial bank reserve directions](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13160) for the historical CRR schedule and SLR scope. See the [RBI digital rupee FAQ](https://www.rbi.org.in/scripts/FAQView.aspx/upload/FAQView.aspx?Id=169) for checkout examples.
- The [Survey](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2219907&lang=2&reg=3), [Budget](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2221455&lang=8&reg=20), [Jan Dhan release](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2303643&lang=1&reg=3) and [NSO CPI release](https://mospi.gov.in/uploads/latestreleasesfiles/1797245162241-Press%20Release%20of%20CPI%20for%20November%202026.pdf#page=1) cover asset quality, MSME proposals, access and inflation.
- The [IMF World Economic Outlook](https://www.imf.org/-/media/files/publications/weo/2026/october/english/text.pdf#page=26) uses Table 1.1 footnote 4 for India's calendar-year comparison. Other readings include the [IMF stability briefing](https://www.imf.org/en/news/articles/2026/10/13/tr-101326-press-briefing-transcript-global-financial-stability-report-annual-meetings-2026), [India Article IV release](https://www.imf.org/en/News/Articles/2025/11/24/pr-25392-india-imf-executive-board-concludes-2025-article-iv-consultation) and [World Bank outlook](https://www.worldbank.org/en/news/press-release/2026/06/11/global-economic-prospects-june-2026-press-release).
- Only the [Grade B General 2026 notice, Appendix II](https://www.rbi.org.in/hindi1/Upload/content/PDFs/DEPR29042026_HA2.pdf) is mapped. The workspace gives a short English study outline of the Phase II topics on printed pages 38–40. Check the original notice and amendments before relying on any exam information.
