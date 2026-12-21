# More sources: Stack Overflow survey, Indeed index, public job APIs

Three sources next to the HN "Who is hiring?" count: what developers say they are (Stack Overflow survey), how many software postings exist at all (Indeed index), and a one-day snapshot of public job APIs classified with the same `roles.py` patterns.

```bash
/usr/bin/python3 so_survey.py      # Stack Overflow survey 2023-2026 -> so_survey.json
/usr/bin/python3 indeed_index.py   # Indeed Hiring Lab index -> indeed_index.json
/usr/bin/python3 job_apis.py       # Arbeitnow, Remotive, Remote OK snapshot -> job_apis.json
```

Standard library only, Python 3.9 (`/usr/bin/python3` 3.9.6 used). Raw downloads go to `cache/so/`, `cache/indeed/`, `cache/jobs/` (git-ignored, about 650 MB, mostly the survey CSVs). The JSON files hold counts, shares and medians only, never a row. Each script was run twice on the same cache: identical output, byte for byte, for all three.

All fetched 2026-12-16.

---

## 1. Stack Overflow Developer Survey 2023-2026 (`so_survey.py`)

**Supply side, not hiring demand.** It shows what respondents call their own job, not what companies hire for. A fall in "front-end developer" here means fewer people describe themselves that way.

### Method

- **Source:** the public results CSVs in `github.com/StackExchange/Survey`, `packages/archive/<year>/` (`results.csv` for 2023-2025, `survey_results_public.csv` for 2026), linked from survey.stackoverflow.co. License ODbL 1.0. The `survey.stackoverflow.co/datasets/stack-overflow-developer-survey-<year>.zip` URLs from the brief return 404 now; the site's own "DataDownload" links point to the GitHub files above. The 2026 survey is published.
- **Role column:** `DevType` (2023-2025), `Role` (2026). In all four years it is one answer per person (single choice), so shares add up to 100%.
- **Population "working"** (main table): `Employment` says employed or self-employed, and a role is given (not NA, Student, Retired). Same filter in all four years. Respondents: 72,415 / 49,661 / 36,568 / 20,952.
- **Population "pro"** (check): as above plus `MainBranch` = "I am a developer by profession" (2023-2025). 2026 has no MainBranch question; the closest is `CodeMain` = "I create code as a primary part of my job" or "I manage or support people who create code". The two populations give the same trends (pro shares in `so_survey.json`), so only "working" is shown below.
- **Pay:** median `ConvertedCompYearly` (USD, as converted by Stack Overflow), US respondents (`Country` = "United States of America"), values above 0, same population. Cells with fewer than 50 answers are dropped and shown as `n<50`.
- **Groups:** raw labels are joined across years where only the wording changed (e.g. "Engineer, data" -> "Data engineer"; "Security professional" -> "Cybersecurity or InfoSec professional"). Raw label counts per year are in `so_survey.json`.

### Category changes between years (they move the shares)

- **2024:** "Developer, AI" added.
- **2025:** "Architect, software or solutions" added (7.0% at once; this likely pulled people from back-end and full-stack, so their drop in 2025 is partly the new option, not a real move). "Data scientist or machine learning specialist" split into "Data scientist" and "AI/ML engineer". "Developer, AI" became "Developer, AI apps or physical AI". "Research & Development role" removed, "Applied scientist" added. "Engineer, site reliability" removed (no SRE option in 2025). "Developer Experience", "Blockchain", "Developer Advocate", "Educator", "Scientist", "Hardware Engineer", "Designer" removed or renamed. "DevOps specialist" became "DevOps engineer or professional". "Founder", "Support engineer or analyst", "Financial analyst or engineer" added. Employment became single choice.
- **2026:** column renamed to `Role`, MainBranch question dropped. Added: "Solutions engineer, implementation engineer, or forward-deployed engineer", "Software engineer" (generic), "Platform engineer", "Site reliability engineer" (back), "Technical writer", "Developer advocate or developer relations professional", "Educator or instructor", "Hardware engineer".

### Results: share of working respondents by role (count)

| Role group | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| Respondents | 72,415 | 49,661 | 36,568 | 20,952 |
| Full-stack developer | 34.5% (24,952) | 34.3% (17,030) | 31.4% (11,466) | 30.7% (6,428) |
| Back-end developer | 18.4% (13,333) | 18.6% (9,263) | 16.5% (6,025) | 15.1% (3,171) |
| Front-end developer | 6.6% (4,761) | 6.0% (2,985) | 4.8% (1,744) | **3.8% (799)** |
| Mobile developer | 3.4% (2,488) | 3.7% (1,832) | 3.5% (1,275) | 2.9% (606) |
| Engineering manager | 2.8% (2,006) | 2.5% (1,246) | 2.8% (1,030) | 2.7% (567) |
| Architect, software or solutions | - | - | 7.0% (2,570) | **8.2% (1,712)** |
| Data engineer | 1.7% (1,221) | 2.2% (1,076) | 1.9% (714) | 1.9% (389) |
| Data scientist or ML specialist (2023-24 option) | 2.1% (1,515) | 1.9% (927) | - | - |
| Data scientist (2025+) | - | - | 1.4% (500) | 1.3% (266) |
| AI/ML engineer (2025+) | - | - | 1.6% (580) | 1.8% (377) |
| Developer, AI / AI apps | - | 0.9% (471) | 0.5% (195) | 0.8% (169) |
| DevOps | 1.9% (1,362) | 1.9% (970) | 2.7% (1,002) | 2.3% (481) |
| Cloud infrastructure engineer | 1.4% (1,022) | 1.2% (608) | 1.1% (404) | 1.0% (204) |
| SRE | 0.6% (422) | 0.6% (293) | - (no option) | 0.5% (114) |
| Platform engineer (2026 option) | - | - | - | 0.1% (31) |
| Security | 0.6% (460) | 0.6% (309) | 0.9% (324) | 0.9% (189) |
| R&D role (2023-24 option) | 1.8% (1,328) | 1.8% (881) | - | - |
| Applied scientist (2025+) | - | - | 0.7% (262) | 0.7% (156) |
| Senior executive | 1.8% (1,318) | 1.6% (809) | 1.4% (512) | 1.7% (351) |
| Solutions / implementation / forward-deployed engineer (2026 option) | - | - | - | 1.1% (231) |
| Software engineer, generic (2026 option) | - | - | - | 0.9% (199) |
| Developer Experience (2023-24 option) | 0.4% (315) | 0.4% (199) | - | - |
| QA / test developer | 0.8% (569) | 1.0% (491) | 0.9% (319) | 0.9% (180) |

### Results: median US pay, USD (N answers)

| Role group | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|
| All roles | 150,000 (11,844) | 144,000 (4,643) | 150,000 (4,913) | 153,000 (2,937) |
| Full-stack developer | 140,000 (4,383) | 130,000 (1,736) | 137,470 (1,611) | 140,000 (986) |
| Back-end developer | 165,000 (1,985) | 170,000 (776) | 175,000 (666) | 180,000 (366) |
| Front-end developer | 140,000 (655) | 135,000 (182) | 149,500 (190) | 150,000 (94) |
| Mobile developer | 163,000 (287) | 185,000 (96) | 170,000 (121) | 176,500 (74) |
| Engineering manager | 195,000 (434) | 192,500 (156) | 200,000 (224) | 212,500 (118) |
| Architect, software or solutions | - | - | 185,000 (319) | 187,500 (220) |
| Data engineer | 160,000 (248) | 150,000 (145) | 150,000 (116) | 165,000 (74) |
| Data scientist or ML specialist (2023-24) | 160,000 (250) | 159,000 (106) | - | - |
| Data scientist (2025+) | - | - | 150,000 (89) | n<50 (47) |
| AI/ML engineer (2025+) | - | - | 190,000 (77) | n<50 (43) |
| Developer, AI / AI apps | - | n<50 (42) | n<50 (21) | n<50 (19) |
| DevOps | 160,000 (224) | 145,000 (83) | 165,000 (147) | 157,000 (55) |
| Cloud infrastructure engineer | 185,000 (258) | 165,000 (70) | 195,000 (75) | n<50 (29) |
| SRE | 180,000 (113) | n<50 (44) | - | n<50 (29) |
| Security | 173,000 (86) | n<50 (32) | 160,000 (53) | n<50 (31) |
| R&D role (2023-24) | 160,000 (212) | 150,000 (88) | - | - |
| Applied scientist (2025+) | - | - | 160,000 (53) | n<50 (31) |
| Senior executive | 220,000 (224) | 225,000 (81) | 225,000 (79) | 250,000 (51) |
| Solutions / FDE (2026) | - | - | - | n<50 (41) |
| Developer Experience (2023-24) | 210,000 (77) | n<50 (23) | - | - |
| QA / test developer | 124,000 (89) | n<50 (42) | n<50 (41) | n<50 (15) |

### Limits

- Self-selected Stack Overflow users, and the sample shrinks fast (89,184 responses in 2023, 30,903 in 2026). Fewer answers make the small roles noisy; most 2026 pay cells for small roles are under 50.
- The answer options change every year (list above); a share that jumps in the year an option was added or removed is the survey, not the market.
- One role per person: someone doing back-end and architecture picks one.
- US pay is self-reported, in nominal dollars, not inflation-adjusted.

---

## 2. Indeed Hiring Lab job postings index (`indeed_index.py`)

**Market context only, not role level.** It says how many software postings exist compared with before the pandemic, not which roles.

### Method

- **Source:** `github.com/hiring-lab/job_postings_tracker`, files `<CC>/job_postings_by_sector_<CC>.csv` and `<CC>/aggregate_job_postings_<CC>.csv` (raw.githubusercontent.com, master branch). License CC BY 4.0: cite "Indeed Hiring Lab".
- **Value:** index of total postings, 1 February 2020 = 100, seasonally adjusted, 7-day trailing average (the repo's definition). The aggregate file's `indeed_job_postings_index_SA` for all postings.
- **Points:** the first observation of 2023, 2024, 2025 (all fall on 1 January), the lowest value since 1 January 2023 with its date, and the latest (2026-12-04, the repo refreshes weekly).
- **Sectors:** Software Development, Data & Analytics, plus IT Systems & Solutions and IT Infrastructure, Operations & Support in `indeed_index.json`. France has no Data & Analytics sector in its file.

### Results: Software Development index (1 Feb 2020 = 100)

| Country | Jan 2023 | Jan 2024 | Jan 2025 | Low since 2023 (date) | Latest 2026-12-04 | All postings, latest |
|---|---|---|---|---|---|---|
| US | 130.3 | 72.6 | 67.5 | 61.1 (2025-05-17) | **82.0** | 107.1 |
| UK | 124.9 | 72.5 | 57.5 | 53.4 (2025-04-01) | 61.4 | 71.9 |
| Germany | 139.7 | 101.6 | 70.2 | 46.5 (2026-12-03) | **46.5** | 103.3 |
| France | 133.1 | 105.3 | 71.8 | 50.6 (2026-12-04) | 50.6 | 91.5 |
| Canada | 126.9 | 73.0 | 73.1 | 68.1 (2024-03-16) | 75.2 | 111.2 |
| Australia | 190.7 | 108.0 | 108.4 | 97.0 (2026-12-03) | 97.0 | 156.8 |

### Results: Data & Analytics index

| Country | Jan 2023 | Jan 2024 | Jan 2025 | Low since 2023 (date) | Latest 2026-12-04 |
|---|---|---|---|---|---|
| US | 128.4 | 74.6 | 68.1 | 58.0 (2026-01-06) | 62.3 |
| UK | 124.5 | 73.4 | 57.2 | 47.8 (2026-11-24) | 48.3 |
| Germany | 150.0 | 117.2 | 90.6 | 65.3 (2026-12-03) | 65.3 |
| France | not published | | | | |
| Canada | 148.6 | 89.6 | 85.6 | 81.6 (2024-05-24) | 88.7 |
| Australia | 172.9 | 103.7 | 103.9 | 69.6 (2026-10-11) | 73.8 |

### Limits

- Indeed postings only, and Indeed's own sector mapping from job titles. Not role level: back-end, front-end and AI engineers all sit inside "Software Development".
- An index, not a count: it compares a country with its own February 2020, so countries can't be compared by level, only by direction.
- Indeed revises history when its seasonal adjustment changes (last in November 2024); a re-fetch can move old values slightly.

---

## 3. Public job APIs, one-day snapshot (`job_apis.py`)

### Method

- **Sources** (no key; each asks to be credited, which this note does):
  - Arbeitnow, `https://www.arbeitnow.com/api/job-board-api`: paginated (300 per page) until `links.next` is empty, 1 s between pages. Mostly Germany and Europe; it also carries jobs from company boards (several US AI companies appear).
  - Remotive, `https://remotive.com/api/remote-jobs` (source: Remotive, remotive.com). **Returned only 11 jobs**, with or without `limit`, `category` or `search` parameters; its legal notice says the public feed is delayed 24 h and asks for at most 4 calls a day. 11 postings are too few to use; they are kept in the JSON but not read.
  - Remote OK, `https://remoteok.com/api` (source: Remote OK, remoteok.com). Element 0 is the legal notice and is skipped. **Returned only 100 jobs** (the latest), so its shares swing by 1 point per posting.
- **De-duplication:** within a source by URL (Arbeitnow 4,361 raw -> 4,246). Across sources, same company + same title counts once (4,051 combined); this also folds the same job posted in several cities.
- **Classification:** `roles.match(title)` and separately `roles.match(title + description)`. Share of all postings, and share of "tech titles": titles matching developer, engineer, programmer, architect, DevOps, SRE, scientist, CTO, engineering, Entwickler, Ingenieur, Informatiker. HN posts are all tech posts, so the tech-title share is the closer comparison. Most Arbeitnow tech titles are in English (953 titles with engineer/developer vs 57 with Entwickler/Ingenieur), so the English patterns in `roles.py` miss little.

### Results: Arbeitnow (4,246 postings, 1,245 tech titles), by title (title rules of 2026-12-18)

| Path | Count | Share of all | Share of tech titles | Title + description count (share of all) |
|---|---|---|---|---|
| SRE / platform / DevOps | 105 | 2.5% | 8.4% | 168 (4.0%) |
| Staff / principal engineer | 70 | 1.6% | 5.6% | 95 (2.2%) |
| AI engineer | 68 | 1.6% | 5.5% | 104 (2.4%) |
| Engineering manager | 59 | 1.4% | 4.7% | 126 (3.0%) |
| Architect (any) | 56 | 1.3% | 4.5% | 130 (3.1%) |
| Data engineer | 52 | 1.2% | 4.2% | 88 (2.1%) |
| Solutions / sales engineer | 40 | 0.9% | 3.2% | 98 (2.3%) |
| Backend engineer | 36 | 0.8% | 2.9% | 57 (1.3%) |
| Forward deployed engineer | 30 | 0.7% | 2.4% | 69 (1.6%) |
| Security engineer | 30 | 0.7% | 2.4% | 36 (0.8%) |
| Full-stack engineer | 27 | 0.6% | 2.2% | 30 (0.7%) |
| ML engineer | 21 | 0.5% | 1.7% | 44 (1.0%) |
| Product engineer | 16 | 0.4% | 1.3% | 37 (0.9%) |
| Research engineer | 12 | 0.3% | 1.0% | 19 (0.4%) |
| Frontend engineer | 9 | 0.2% | 0.7% | 22 (0.5%) |
| AI architect / AI solutions architect | 7 | 0.2% | 0.6% | 15 (0.4%) |
| AI agent engineer | 7 | 0.2% | 0.6% | 9 (0.2%) |
| ML / AI infra engineer | 5 | 0.1% | 0.4% | 54 (1.3%) |
| AI security | 1 | 0.0% | 0.1% | 18 (0.4%) |
| Prompt engineer | 0 | 0.0% | 0.0% | 0 (0.0%) |
| *Mentions AI at all* | 309 | 7.3% | 24.8% | 2,112 (49.7%) |

### Results: Remote OK (100 postings, 27 tech titles), by title

Staff / principal 6, backend 3, AI engineer 2, FDE 2, architect 2, solutions engineer 2, full-stack 1, SRE / platform 1; every other path 0 by title (title rules of 2026-12-18). By title + description: 68 of 100 mention AI. Too small for shares to mean much.

### Results: combined (4,051 postings, 1,179 tech titles), by title

| Path | Count | Share of all | Share of tech titles |
|---|---|---|---|
| SRE / platform / DevOps | 93 | 2.3% | 7.9% |
| AI engineer | 65 | 1.6% | 5.5% |
| Staff / principal engineer | 58 | 1.4% | 4.9% |
| Architect (any) | 54 | 1.3% | 4.6% |
| Engineering manager | 53 | 1.3% | 4.5% |
| Data engineer | 49 | 1.2% | 4.2% |
| Solutions / sales engineer | 40 | 1.0% | 3.4% |
| Backend engineer | 36 | 0.9% | 3.1% |
| Forward deployed engineer | 31 | 0.8% | 2.6% |
| Security engineer | 30 | 0.7% | 2.5% |
| Full-stack engineer | 29 | 0.7% | 2.5% |
| ML engineer | 16 | 0.4% | 1.4% |
| Product engineer | 15 | 0.4% | 1.3% |
| Research engineer | 12 | 0.3% | 1.0% |
| Frontend engineer | 9 | 0.2% | 0.8% |
| AI architect / AI solutions architect | 7 | 0.2% | 0.6% |
| AI agent engineer | 7 | 0.2% | 0.6% |
| ML / AI infra engineer | 5 | 0.1% | 0.4% |
| AI security | 1 | 0.0% | 0.1% |
| Prompt engineer | 0 | 0.0% | 0.0% |

### Limits

- **One day** (2026-12-16, about 14:52 UTC+5). No trend: a snapshot only says what is listed today.
- In practice this is Arbeitnow (4,246 of 4,357 deduplicated postings), so it describes the German and European market plus the company boards Arbeitnow pulls in. Remotive (11) and Remote OK (100) are too small.
- Titles are short: a "Software Engineer" title names no path, so title shares are lower than HN's, which match the whole post. The title + description column is closer to HN's method but counts mentions ("you'll work with our data engineers").
- The tech-title filter is a word list: it keeps some non-software jobs (e.g. other engineering disciplines) and misses odd titles.

---

## Credits

Stack Overflow Developer Survey (ODbL 1.0); Indeed Hiring Lab (CC BY 4.0); job listings from Arbeitnow (arbeitnow.com), Remotive (remotive.com) and Remote OK (remoteok.com).
