# 12 - Which career paths are growing in job posts?

A backend engineer picking a path for 2027 hears "AI architect", "forward deployed engineer", "AI security", "prompt engineer". This lab checks which of these titles real employers ask for, in independent sources on several continents, and which stay flat, shrink or never existed.

```bash
python3 fetch.py 2019 && python3 count.py     # 1. HN "Who is hiring?" 2019-2026 -> counts.json
python3 ats_fetch.py && python3 ats_count.py  # 2. company job boards today -> ats_counts.json
python3 ats_fetch.py --regional               # boards of employers in Africa and the CIS (by_region.py only)
python3 feeds.py                              # more job feeds (Germany, Singapore, Latin America, remote, Sweden trend) -> feeds.json
python3 hiringlab.py                          # Indeed Hiring Lab: software postings, AI share, remote share since 2019-20 -> hiringlab.json
python3 jobbank.py                            # Canada Job Bank, computer occupations, May + Nov 2023-2026 -> jobbank.json
python3 so_survey.py                          # 3. Stack Overflow survey 2023-2026 -> so_survey.json
python3 job_apis.py                           # 4. Arbeitnow (Europe) today -> job_apis.json
python3 indeed_index.py                       # 5. Indeed software postings index -> indeed_index.json
python3 skills.py                             # skills per path (job descriptions) + HN skill trend -> skills.json
python3 all_sources.py                        # every role in every source (reads the result files, no network) -> all_sources.json
python3 by_region.py                          # every path by region: HN, job boards, survey -> by_region.json
python3 deeper.py                             # per path: posted US pay, years asked, remote, level -> deeper.json
python3 sources.py                            # open postings read per source and per hiring system -> sources.json
python3 pay_regions.py --pull && python3 pay_regions.py  # posted pay by region and path, USD at ECB rates -> fx.json, pay_regions.json
python3 diagrams.py OUT_DIR                   # the article diagrams and six cover concepts, dark + light (needs Google Chrome)
python3 count.py --sample fde                 # check any pattern by eye (ats_count.py --titles fde)
python3 title_variants.py                     # titles each pattern misses (e.g. "Solutions Architect, AI/ML"), to judge by eye
```

Standard library only (Python 3.9+). On a python.org build on macOS that fails with `CERTIFICATE_VERIFY_FAILED`, use the system `/usr/bin/python3` or run that build's "Install Certificates.command". All sources share one pattern list (`roles.py`). Raw downloads stay in `cache/` (git-ignored: posts carry recruiters' names and emails, and the survey CSVs are about 650 MB); the JSON files hold counts only. No timings, so no VM: every script was run twice on the same cache with identical output (2026-12-17; again on 2026-12-18 after the deeper pass below, and twice on 2026-12-21: after the stack-title, mobile and general-SWE rules, then after Rust, data science, iOS / Android and full-stack or product, see [below](#stack-titles-mobile-and-general-swe-rules-changed-2026-12-21)).

**2026-12-18 deeper pass (every table below is this run):** title rules widened after a title-variant check and O*NET's alternate titles (qualifiers after the role, "Member of Technical Staff", AI-lab and cloud-vendor spellings), non-software titles left out of the tech base, product engineer / full-stack / context engineer counted, job boards grown to 10 systems (Personio, Gem, Breezy, Rippling added), and sources added: Germany's Bundesagentur, Singapore's MyCareersFuture, Himalayas, Indeed Hiring Lab, Canada Job Bank, posted pay per path. Left out: Workable probing (HTTP 429 even at one call per 5 s), Manatal (blocked the lab with HTTP 403), Workday (terms bar data gathering), Habr Career (terms bar storing data), Adzuna (terms need written agreement for commercial analysis).

## The sources

| # | Source | What it measures | Time | Size |
|---|---|---|---|---|
| 1 | HN "Ask HN: Who is hiring?" | demand, US startups mostly | Jan 2019 to Dec 2026, monthly | 96 threads, 48,844 posts |
| 2 | Public company job boards (Greenhouse, Lever, Ashby, Recruitee, SmartRecruiters, Workable, Personio, Gem, Breezy, Rippling) | demand, today | snapshot 2026-12-18 | 2,267 boards, 2,246 companies, 132,194 open jobs (30,046 tech titles) |
| 3 | Stack Overflow Developer Survey | supply: what developers call themselves, and pay | 2023 to 2026, yearly | 20,952 to 72,415 working respondents a year |
| 4 | Germany, Bundesagentur für Arbeit (`feeds.py`) | demand, local employers | snapshot 2026-12-18 | 6,378 IT jobs, 1,629 tech titles, 880 companies |
| 5 | Singapore, MyCareersFuture (`feeds.py`) | demand, local employers | snapshot 2026-12-18 | 8,021 IT jobs, 4,087 tech titles, 936 companies |
| 6 | Himalayas (`feeds.py`) | remote demand, with the countries each job accepts | last 14 days to 2026-12-18 | 48,215 jobs, 10,197 tech titles, 3,908 companies |
| 7 | Indeed Hiring Lab (`hiringlab.py`, `indeed_index.py`) | all software postings per country, AI share, remote share (no roles) | 2019-2020 to Dec 2026 | 6 to 9 countries |
| - | Smaller: Arbeitnow, Get on Board, We Work Remotely, Sweden's JobTech, Canada Job Bank | direction only | see below | |

A path gets a strong claim only when at least two demand sources agree.

### Where the open jobs come from (`sources.py`, added 2026-12-21)

Every open posting read, before the tech-title filter: 200,543. Cache and result files only; two runs give the same output. Hacker News is not in it (a trend over eight years, not open jobs), and neither are the regional boards for Africa and the CIS.

| Source | Open postings | Share |
|---|---|---|
| Company job boards (2,246 boards after merging) | 132,194 | 65.9% |
| - Greenhouse (626 boards) | 54,166 | 27.0% |
| - SmartRecruiters (88) | 32,450 | 16.2% |
| - Ashby (936) | 22,989 | 11.5% |
| - Lever (202) | 15,494 | 7.7% |
| - Recruitee, Rippling, Personio, Workable, Gem, Breezy (394) | 7,095 | 3.5% |
| Himalayas, remote jobs | 48,215 | 24.0% |
| Singapore, MyCareersFuture | 8,021 | 4.0% |
| Germany, Bundesagentur für Arbeit | 6,378 | 3.2% |
| 6 smaller feeds (Arbeitnow, Remotive and Remote OK counted once: 4,051; Get on Board 960; We Work Remotely 663; Landing.jobs 61) | 5,735 | 2.9% |

Read it with care: Ashby has the most boards and Greenhouse the most postings, and SmartRecruiters' 88 boards hold 369 postings each on average. The company boards count every job a company posts (30,046 of the 132,194 have a tech title), while the two government portals were asked for IT jobs only. Diagram: `Career - 1 Sources`.

## All sources side by side

"% of companies" = share of companies with at least one opening for the path. Source 2 is shown without the boards linked from HN, so it does not repeat source 1. German titles rarely say "staff" or "product engineer" (most ads use the agency's occupation names), so read that column for AI, data, platform, architect, backend and frontend roles. Bases differ between columns: compare the direction and the rank, not the exact percent.

| Path | HN, % of posts 2023 → 2026 | Job boards, % of 1,838 companies | Germany, % of 880 companies | Singapore, % of 936 companies | Remote (Himalayas), % of 3,908 companies | Read |
|---|---|---|---|---|---|---|
| Forward deployed engineer | 0.0% → 3.7% | 12.5% | 0.2% | 1.9% | 2.2% | **Up in every source; a US and UK role** |
| AI engineer | 1.7% → 7.1% | 18.2% | 8.8% | 10.5% | 8.4% | **Up everywhere, now mainstream** |
| Staff / principal engineer | 6.6% → 10.3% | 25.4% | 0.2% | 4.5% | 9.4% | Up on HN every year since 2019 |
| SRE / platform / DevOps | 12.1% → 9.9% | 31.9% | 9.2% | 20.2% | 13.6% | Down on HN since 2023; the opening most companies have |
| Backend engineer | 14.1% → 11.9% | 20.0% | 5.5% | 15.1% | 13.1% | Down on HN since 2021; open at 1 company in 5 |
| Software engineer (general) | 32.9% → 32.1% | 40.0% | 18.6% | 28.1% | 21.2% | Flat at a third of HN posts; the most common opening |
| Full-stack engineer | 14.9% → 13.7% | 15.1% | 2.5% | 11.8% | 9.8% | Holding |
| Mobile engineer | 3.8% → 2.8% | 7.1% | 0.0% | 2.4% | 3.6% | Down on HN 2019-2023, flat since 2024 |
| iOS (mobile) | 1.3% → 1.0% | 3.0% | 0.0% | 1.2% | 1.2% | Part of mobile |
| Android (mobile) | 1.3% → 0.5% | 3.1% | 0.0% | 0.9% | 1.5% | Part of mobile |
| Data scientist | 3.9% → 2.6% | 11.9% | 8.4% | 4.8% | 4.3% | Down on HN since 2019; 1 company in 8, strong in Germany |
| Full-stack or product engineer | 16.9% → 20.7% | 23.6% | 2.6% | 11.9% | 11.0% | **Up: where the frontend work went** |
| Product engineer | 2.4% → 7.4% | 11.2% | 0.1% | 0.7% | 1.5% | **Up: full-stack work with product ownership** |
| Frontend or product engineer | 11.9% → 10.8% | 17.7% | 5.2% | 6.6% | 7.9% | Down from 17-18% of HN posts to 11-13% since 2023 |
| Security engineer | 2.7% → 3.2% | 18.4% | 5.0% | 12.1% | 6.6% | Steady |
| Engineering manager | 7.1% → 5.4% | 21.3% | 0.5% | 2.8% | 5.1% | Down on HN, steady on job boards |
| Solutions / sales engineer | 1.0% → 1.8% | 15.1% | 1.6% | 5.3% | 7.4% | Up a little |
| Data engineer | 4.4% → 3.2% | 16.7% | 13.4% | 11.6% | 8.5% | Down on HN; first named path in Germany |
| ML engineer | 4.3% → 4.1% | 11.4% | 2.0% | 3.4% | 3.2% | Up on HN to 2025, down in 2026; 1 company in 9, pay matches staff with fewer years asked |
| Research engineer | 0.3% → 1.6% | 4.5% | 0.0% | 0.9% | 0.3% | Small, growing |
| ML / AI infra engineer | 0.6% → 1.8% | 7.2% | 0.7% | 1.7% | 1.5% | Small, growing |
| Systems programming | 1.9% → 1.8% | 5.3% | 3.6% | 3.7% | 1.8% | Steady since 2019; half the jobs at ten companies |
| AI agent engineer | 0.0% → 0.5% | 6.7% | 1.4% | 1.4% | 1.4% | New title, small |
| Architect (any) | 1.1% → 1.0% | 12.7% | 12.2% | 13.6% | 13.2% | Flat; 8.2% of surveyed devs call themselves architects |
| Frontend engineer | 9.7% → 3.6% | 8.4% | 5.1% | 6.0% | 6.6% | **Title down in every source** |
| AI architect / AI solutions architect | 0.0% → 0.1% | 2.9% | 2.3% | 2.0% | 1.4% | Small; half at two AI labs |
| AI security | 0.0% → 0.3% | 1.8% | 0.0% | 1.0% | 0.5% | Tiny |
| Prompt engineer | 0.0% → 0.0% | 0.2% | 0.1% | 0.0% | 0.2% | **Gone** |
| Context engineer | - | 0.1% | 0.0% | 0.0% | 0.0% | Not a job yet |

Market around it (Indeed Hiring Lab, 1 Feb 2020 = 100, latest 2026-12-04): software postings US 82.0 (66.5 a year earlier, the only one of six that grew), UK 61.4, Germany 46.5, France 50.6, Canada 75.2, Australia 97.0. Every share above sits inside a market still below 2020.

## Source 1: HN "Who is hiring?" (`fetch.py`, `count.py`)

### Method

- **Source:** every monthly "Ask HN: Who is hiring?" thread on Hacker News, January 2019 to December 2026 (96 threads), via the public Algolia HN API. Each top-level comment is one job post by a company. 2019-2022 were added on 2026-12-17 as a baseline (`python3 fetch.py 2019`).
- **Count:** a post counts once per path if it names the role (pattern list in `roles.py`, kept narrow: a job title or a clear phrase). **Share** = posts naming the path / all posts that year, so a smaller thread doesn't move it. General software engineer counts a post that names a full-stack role, or a plain "Software Engineer" with no specialty path anywhere in the post (`roles.match_clean`, the same rule as every other source).
- **Method check across the years:** the share of posts naming any role stays at 75.1-80.5% every year (a role other than general SWE and full-stack: 52.1-57.7%), the average post at 1,003-1,104 characters and full-stack at 13.7-17.7% (recounted 2026-12-21 with the current rules), so a change in a path's share is a change in who is hiring, not in how posts are written.
- **Raw posts are not committed.** They hold recruiters' names and emails. `counts.json` keeps the counts, the thread ids and the patterns, so anyone can re-fetch and check.
- No timings, so no VM: two runs on the same cache must match exactly (they do). A re-fetch can differ by a few posts, as authors edit or delete comments; the fetch date is in `counts.json`.

### Results (2019-2022 fetched 2026-12-17, 2023-2026 fetched 2026-12-16; title rules of 2026-12-21)

Share of job posts naming each path (post count in brackets):

| Path | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|
| All posts | 8,435 | 7,118 | 10,283 | 7,577 | 4,155 | 3,912 | 4,018 | 3,346 |
| Forward deployed engineer | 0.2% (13) | 0.2% (11) | 0.0% (4) | 0.1% (6) | 0.0% (1) | 0.3% (12) | 1.4% (55) | 3.7% (125) |
| AI engineer | 0.3% (27) | 0.5% (37) | 0.2% (21) | 0.2% (15) | 1.7% (69) | 3.7% (143) | 6.0% (241) | 7.1% (236) |
| Staff / principal engineer | 2.1% (180) | 3.2% (226) | 4.0% (409) | 5.5% (417) | 6.6% (273) | 8.7% (342) | 10.4% (416) | 10.3% (345) |
| SRE / platform / DevOps | 13.1% (1,109) | 13.8% (980) | 14.4% (1,484) | 13.3% (1,008) | 12.1% (501) | 8.7% (341) | 9.6% (387) | 9.9% (332) |
| Backend engineer | 17.6% (1,482) | 18.4% (1,311) | 19.7% (2,023) | 17.3% (1,310) | 14.1% (584) | 13.0% (510) | 13.2% (531) | 11.9% (398) |
| Software engineer (general) | 33.7% (2,840) | 32.0% (2,277) | 34.7% (3,566) | 35.0% (2,652) | 32.9% (1,368) | 34.8% (1,360) | 35.1% (1,410) | 32.1% (1,074) |
| Full-stack engineer | 15.8% (1,332) | 16.5% (1,178) | 17.7% (1,821) | 15.9% (1,203) | 14.9% (621) | 16.1% (629) | 17.0% (685) | 13.7% (457) |
| Mobile engineer | 7.6% (640) | 7.4% (529) | 6.4% (663) | 5.6% (423) | 3.8% (159) | 2.8% (108) | 3.0% (119) | 2.8% (94) |
| iOS (mobile) | 2.8% (234) | 3.3% (232) | 3.0% (305) | 1.8% (140) | 1.3% (53) | 0.7% (26) | 0.8% (34) | 1.0% (33) |
| Android (mobile) | 3.1% (264) | 3.6% (254) | 2.3% (234) | 1.8% (134) | 1.3% (53) | 0.9% (37) | 0.8% (34) | 0.5% (16) |
| Data scientist | 6.9% (585) | 5.4% (386) | 5.3% (549) | 5.1% (386) | 3.9% (164) | 3.1% (122) | 2.6% (105) | 2.6% (86) |
| Full-stack or product engineer | 16.5% (1,388) | 17.8% (1,266) | 19.1% (1,961) | 17.2% (1,305) | 16.9% (704) | 19.4% (758) | 22.1% (888) | 20.7% (691) |
| Product engineer | 0.9% (74) | 1.4% (103) | 1.6% (160) | 1.8% (136) | 2.4% (98) | 4.1% (160) | 5.6% (225) | 7.4% (247) |
| Frontend or product engineer | 17.8% (1,501) | 17.2% (1,223) | 17.5% (1,800) | 16.7% (1,264) | 11.9% (494) | 12.6% (493) | 12.1% (485) | 10.8% (361) |
| Security engineer | 2.4% (200) | 3.2% (226) | 2.7% (279) | 3.1% (232) | 2.7% (112) | 1.7% (66) | 2.3% (91) | 3.2% (108) |
| Engineering manager | 7.4% (628) | 7.5% (534) | 9.5% (976) | 10.4% (788) | 7.1% (295) | 6.1% (239) | 4.7% (189) | 5.4% (181) |
| Solutions / sales engineer | 1.1% (93) | 1.2% (82) | 1.7% (174) | 1.3% (96) | 1.0% (43) | 1.7% (68) | 2.0% (80) | 1.8% (61) |
| Data engineer | 6.2% (520) | 5.8% (413) | 6.1% (631) | 6.6% (498) | 4.4% (184) | 4.2% (164) | 4.3% (173) | 3.2% (106) |
| ML engineer | 3.4% (289) | 3.9% (276) | 3.3% (341) | 3.9% (292) | 4.3% (180) | 5.3% (209) | 5.5% (222) | 4.1% (137) |
| Research engineer | 0.4% (30) | 0.3% (21) | 0.4% (43) | 0.5% (40) | 0.3% (14) | 0.7% (29) | 1.0% (40) | 1.6% (55) |
| ML / AI infra engineer | 0.1% (11) | 0.1% (6) | 0.6% (59) | 0.9% (71) | 0.6% (26) | 0.9% (36) | 1.3% (54) | 1.8% (60) |
| Systems programming | 2.1% (175) | 1.5% (107) | 1.9% (195) | 2.2% (169) | 1.9% (79) | 1.8% (70) | 1.9% (77) | 1.8% (61) |
| AI agent engineer | 0.0% (2) | 0.0% (0) | 0.0% (1) | 0.0% (1) | 0.0% (0) | 0.0% (1) | 0.4% (18) | 0.5% (16) |
| Architect (any) | 1.8% (155) | 1.9% (138) | 1.7% (174) | 1.6% (123) | 1.1% (45) | 0.9% (36) | 1.0% (40) | 1.0% (34) |
| Frontend engineer | 17.1% (1,446) | 15.9% (1,132) | 16.1% (1,655) | 15.0% (1,138) | 9.7% (401) | 8.7% (339) | 6.6% (265) | 3.6% (119) |
| AI architect / AI solutions architect | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.0% (1) | 0.0% (1) | 0.0% (2) | 0.1% (4) |
| AI security | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.0% (1) | 0.0% (1) | 0.4% (14) | 0.3% (12) | 0.3% (10) |
| Prompt engineer | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.0% (0) | 0.1% (4) | 0.0% (0) | 0.0% (0) |
| *Post mentions AI at all* | 7.8% (660) | 9.3% (663) | 8.5% (873) | 10.0% (759) | 18.0% (747) | 30.4% (1,191) | 46.6% (1,873) | 57.1% (1,912) |

### What it shows

- Forward deployed engineer was near zero until 2024 (1 to 13 posts a year) and reached 125 posts in 2026, about 1 post in 27, while all posts fell by more than half from 2019.
- AI engineer was 0.2-0.5% of posts until 2022 and is now a standard title: 7.1% of posts, against 11.9% for backend, but its growth slowed in 2026 (6.0% to 7.1%). "AI agent engineer" as its own title is still small (16 to 18 posts a year).
- Staff and principal roles rose every year since 2019 (2.1% to 10.3%), before AI: companies ask for senior ICs more than for managers, which peaked in 2022 (10.4%) and fell to 5.4%.
- The frontend title (with web developer and React, Angular, Vue or JavaScript titles) held at 15-17% of posts from 2019 to 2022, then fell to 3.6% (119 posts in 2026). Posts with a frontend title and no full-stack or product engineer title in the same post fell from 13.6% (2019) to 2.4% (2026). In the same years product engineer rose from 0.9% to 7.4%, while full-stack alone held and then slipped (15.8% in 2019, 17.0% in 2025, 13.7% in 2026). So the rise of the combined "full-stack or product" count (16.5% to 20.7%, 22.1% in 2025) is product engineer alone: the article says "frontend fell, product engineer rose, full-stack held", not "the work moved into full-stack" (corrected 2026-12-21). The combined count stays in the tables as a context row; the article and diagram 4 (Frontend) show the three titles separately. Backend (with Python, Java, Go, .NET, Rust and other stack titles) fell from 17.3-19.7% in 2019-2022 to 14.1% in 2023 and 11.9% in 2026. SRE / platform held at about 13-14% until 2023, then about 9-10%.
- Mobile titles (Android, iOS, React Native, Flutter) fell from 7.6% of posts in 2019 to 3.8% in 2023 and have held at 2.8-3.0% since 2024. iOS fell from 2.8% to 1.0% and Android from 3.1% to 0.5% (2019 → 2026). The general software engineer title (full-stack, or a plain "Software Engineer" with no specialty) held at 32.0-35.1% every year: the specialist titles fall while the general one holds.
- ML engineer held at 3.3-3.9% of posts from 2019 to 2022, rose to 5.5% in 2025 and fell back to 4.1% in 2026. Data scientist fell every year but the last, from 6.9% (2019) to 2.6% (2025 and 2026).
- Architect titles fell (1.6-1.9% before 2023, 1.0% in 2026), and "AI architect" appears 1 to 4 times a year since 2023. The title the internet calls hot barely exists in these posts.
- Prompt engineer never became a job title here: 4 posts in eight years, all from one company in 2024.
- AI security is 10 to 14 posts a year since 2024, mostly from companies that sell AI security products. Too few to call a trend in this source.
- More than half of all 2026 posts mention AI somewhere, up from 8-10% in 2019-2022. AI is now a skill inside most roles, not only a role of its own.

### Limits

- HN skews toward US startups and remote-friendly tech companies. It shows the trend in that market, not all demand. Banks, government and big enterprises rarely post here, and security hiring mostly happens elsewhere.
- One post can list many roles; a post counts once per path, so shares add up to more than 100%. The post is matched as a whole: a post that names a plain "Software Engineer" and also a specialty counts for the specialty only.
- Pattern matching, not reading. Titles end on a word boundary ("data engineering team" is not a data engineer post), but a few hits are still mentions, not openings ("our founders are former AI engineers"). Check any path with `--sample`.
- December 2026 was fetched mid-month, so its thread is not complete; shares are less affected than counts.
- A title is not a job: "AI engineer" at one company is backend work with an LLM call, at another it's model training.

## Source 2: company job boards (`ats_fetch.py`, `ats_count.py`)

### Method

- **Companies:** company names tried on the public job-board APIs: Y Combinator companies that are active or public with a team of 10+ (yc-oss public API), the S&P 500 (Wikipedia), Wikipedia's list of unicorn startups, the Hiring Without Whiteboards list, the companies in the job feeds of `job_apis.py` and `feeds.py`, and boards linked from HN posts since 2023. 2,267 boards had open jobs on 2026-12-18 (feeds 767, YC 596, HN 411, unicorns 323, HWW 128, S&P 500 42), on ten systems: Ashby 941, Greenhouse 638, Lever 202, Recruitee 173, SmartRecruiters 88, Personio 75, Gem 43, Breezy 41, Rippling 38, Workable 28 (through direct links only: its API answers HTTP 429 to probing). The list of boards found is committed (`companies/boards.json`), so anyone can re-pull the same boards; lookups are cached in `cache/probes.json`.
- **Jobs:** every open job on those boards on 2026-12-18 (133,251). A company running several boards with the same postings is merged into one, each posting kept once (`merge_boards` in `ats_count.py`): 2,246 companies, 132,194 jobs. Only tech titles count (engineer, developer, architect, scientist, researcher, SRE, DevOps, "member of technical staff"; data-centre, electrical, mechanical and civil titles left out: 30,046), so "Forward Deployed Accountant" is not an FDE. A qualifier after the role is read as a title of its own ("Software Engineer, Backend (Remote)" also counts as "backend software engineer"), unless the head is a non-engineering job (sales, support, research, deployed).
- **Regional boards (added 2026-12-21):** the six seeds reach few employers in Africa and the CIS, so 73 more boards were found by a targeted search (web searches for job-board links with African and CIS city names, and known employers) and listed in `companies/boards_regional.json`. `ats_fetch.py --regional` pulls them into `cache/ats_regional/` without touching the main snapshot. Only `by_region.py` reads them, and only for the Africa and CIS regions, so every number in this section is unchanged. Left out: boards already in `boards.json`, three recruitment-agency boards (they post for other employers) and one board with 3,000+ postings and 4 in-region jobs.
- **Two shares:** % of tech titles (big employers weigh more) and % of companies with at least one opening (each company counts once).
- **Four views:** all boards; without the HN-linked boards (1,838 companies, 26,778 tech titles; the column used in the side-by-side table); YC only; S&P 500 only.

### Results (pulled 2026-12-18)

% of tech titles (count) | % of companies with at least one opening, sorted by the "without HN boards" company share:

| Path | All (2,246 cos) | Without HN boards (1,838 cos) | YC (593 cos) | S&P 500 (41 cos) |
|---|---|---|---|---|
| Software engineer (general) | 16.4% (4,937) \| 41.3% | 16.4% (4,403) \| 40.0% | 18.6% (657) \| 37.8% | 17.9% (268) \| 46.3% |
| SRE / platform / DevOps | 7.9% (2,369) \| 30.8% | 7.8% (2,093) \| 31.9% | 9.2% (324) \| 23.4% | 6.7% (100) \| 39.0% |
| Staff / principal engineer | 11.4% (3,419) \| 25.5% | 11.3% (3,029) \| 25.4% | 11.1% (392) \| 18.4% | 13.7% (205) \| 29.3% |
| Full-stack or product engineer | 4.4% (1,319) \| 24.0% | 4.3% (1,140) \| 23.6% | 7.2% (253) \| 24.1% | 1.7% (26) \| 24.4% |
| Engineering manager | 4.2% (1,251) \| 19.9% | 4.3% (1,152) \| 21.3% | 5.7% (202) \| 15.2% | 2.9% (43) \| 34.1% |
| Backend engineer | 4.8% (1,447) \| 19.5% | 4.9% (1,314) \| 20.0% | 5.5% (195) \| 13.0% | 1.9% (28) \| 22.0% |
| Security engineer | 3.4% (1,021) \| 18.0% | 3.4% (899) \| 18.4% | 3.5% (124) \| 11.5% | 2.4% (36) \| 24.4% |
| AI engineer | 3.5% (1,057) \| 17.1% | 3.5% (945) \| 18.2% | 3.8% (135) \| 13.3% | 1.2% (18) \| 19.5% |
| Frontend or product engineer | 2.6% (782) \| 17.7% | 2.5% (675) \| 17.7% | 4.8% (169) \| 17.5% | 0.8% (12) \| 9.8% |
| Data engineer | 2.6% (788) \| 16.0% | 2.6% (686) \| 16.7% | 1.6% (57) \| 7.1% | 2.0% (30) \| 24.4% |
| Full-stack engineer | 3.0% (909) \| 15.4% | 2.9% (789) \| 15.1% | 4.0% (141) \| 13.2% | 1.5% (23) \| 22.0% |
| Solutions / sales engineer | 3.8% (1,142) \| 14.3% | 4.0% (1,065) \| 15.1% | 3.6% (126) \| 11.6% | 5.9% (88) \| 19.5% |
| Architect (any) | 4.0% (1,188) \| 11.6% | 4.2% (1,138) \| 12.7% | 3.3% (118) \| 4.9% | 1.8% (27) \| 29.3% |
| Forward deployed engineer | 2.9% (869) \| 12.3% | 2.9% (778) \| 12.5% | 4.5% (159) \| 15.7% | 0.5% (7) \| 9.8% |
| Data scientist | 2.4% (712) \| 11.3% | 2.4% (640) \| 11.9% | 2.0% (70) \| 5.2% | 2.0% (30) \| 24.4% |
| ML engineer | 2.6% (770) \| 11.2% | 2.6% (687) \| 11.4% | 2.2% (78) \| 6.7% | 2.4% (36) \| 19.5% |
| Product engineer | 1.5% (436) \| 11.1% | 1.4% (374) \| 11.2% | 3.3% (116) \| 13.0% | 0.2% (3) \| 2.4% |
| Frontend engineer | 1.2% (348) \| 8.3% | 1.1% (303) \| 8.4% | 1.5% (53) \| 5.6% | 0.6% (9) \| 7.3% |
| ML / AI infra engineer | 1.0% (306) \| 6.8% | 1.0% (274) \| 7.2% | 0.6% (21) \| 3.0% | 0.6% (9) \| 12.2% |
| Mobile engineer | 1.2% (346) \| 6.5% | 1.1% (304) \| 7.1% | 1.2% (43) \| 4.0% | 1.1% (16) \| 12.2% |
| AI agent engineer | 1.1% (324) \| 6.4% | 1.1% (297) \| 6.7% | 1.1% (40) \| 4.2% | 0.1% (1) \| 2.4% |
| Systems programming | 1.4% (426) \| 5.1% | 1.4% (387) \| 5.3% | 0.3% (10) \| 1.3% | 1.6% (24) \| 9.8% |
| Research engineer | 1.0% (297) \| 5.1% | 0.8% (216) \| 4.5% | 1.5% (52) \| 5.4% | 0.4% (6) \| 4.9% |
| Android (mobile) | 0.4% (116) \| 2.9% | 0.4% (107) \| 3.1% | 0.3% (12) \| 1.2% | 0.3% (4) \| 7.3% |
| iOS (mobile) | 0.3% (98) \| 2.9% | 0.3% (86) \| 3.0% | 0.4% (13) \| 1.7% | 0.5% (7) \| 4.9% |
| AI architect / AI solutions architect | 0.6% (187) \| 2.6% | 0.7% (176) \| 2.9% | 0.1% (4) \| 0.7% | 0.4% (6) \| 14.6% |
| AI security | 0.2% (62) \| 1.8% | 0.2% (54) \| 1.8% | 0.2% (6) \| 0.8% | 0.1% (1) \| 2.4% |
| Prompt engineer | 0.0% (8) \| 0.1% | 0.0% (8) \| 0.2% | 0 | 0 |
| Context engineer | 0.0% (2) \| 0.1% | 0.0% (2) \| 0.1% | 0.0% (1) \| 0.2% | 0 |

### What it shows

- 1 company in 8 (12.5%, without the HN boards) has at least one forward deployed engineer opening, for a title almost no HN post used before 2024. That is fewer than have a backend (20.0%) or engineering manager (21.3%) opening.
- SRE / platform / DevOps is the opening the most companies have (31.9%, 1 in 3); staff and principal titles are the most posted named path (11.3% of tech titles).
- Full-stack or product engineer: 433 companies (23.6%) hire one of the two, more than backend (368, 20.0%); full-stack alone 277, product engineer alone 206, frontend alone 154. Mobile: 131 companies (7.1%), iOS 56 and Android 57.
- ML engineer: 209 companies (11.4%); data scientist: 219 (11.9%), at about the same share as FDE (12.5%).
- AI architect: 176 jobs at 2.9% of companies (1 in 35); Anthropic 44 and OpenAI 39 hold 83 (47%), titled "Applied AI Architect": a customer-facing job close to FDE. Databricks is next with 13.
- Agent engineer: 1 company in 15 (6.7%). Prompt engineer: 8 of 26,778 tech jobs, 6 of them part-time "Project Lion" gigs at one data-annotation vendor. Context engineer: 2. AI security: 54 jobs.
- The general software engineer title (full-stack, or a plain "Software Engineer" with no specialty) is the most common opening: 40.0% of companies, 16.5% of tech titles. Every share here is lower than on HN, where a post names several roles. Compare ranks and direction across sources, not percents.

### Pay, years and level (`deeper.py`)

Diagram `Career - 8 Posted pay` draws the US pay columns of this table for 14 roles (a bar from the low to the high end, the middle as the number). Pay by region is the survey only (`Career - 6 Pay`): a rough check on 2026-12-21 found a posted range in about 180 UK, 380 European and 430 Canadian tech postings, under 10 of them for forward deployed engineer in each region, so posted pay outside the US is not counted.

From the text of US postings in the view without HN boards: the first yearly USD range (US pay-transparency laws require one; multi-zone ranges take the first zone, usually the highest), the smallest "N+ years" asked, remote from title and location, junior and senior from the title. Paths with under 20 ranges are left out.

| Path | Middle of posted range | Asks 8+ years | Junior titles | Remote |
|---|---|---|---|---|
| Research engineer | $340k | 10% | 4% | 6% |
| AI architect | $266k | 42% | 0% | 9% |
| Engineering manager | $255k | 40% | 0.2% | 15% |
| Staff / principal | $238k | 65% | 0.5% | 17% |
| ML engineer | $238k | 14% | 5% | 15% |
| AI agent engineer | $237k | 26% | 3% | 11% |
| iOS (mobile) | $229k | 22% | 1% | 17% |
| AI engineer | $220k | 14% | 2% | 8% |
| Frontend | $213k | 21% | 3% | 11% |
| Mobile | $213k | 18% | 2% | 17% |
| Android (mobile) | $213k | 10% | 4% | 14% |
| Backend | $206k | 16% | 2% | 14% |
| Software engineer (general) | $205k | 23% | 4.5% | 10% |
| FDE | $205k | 13% | 5% | 9% |
| Product engineer | $205k | 10% | 2% | 13% |
| Data scientist | $200k | 16% | 3% | 14% |
| Solutions / sales engineer | $174k (base, before commission) | 12% | 2% | 25% |
| *All tech jobs (7,249 ranges)* | $193k | 21% | 5% | 11% |

### Posted pay by region (`pay_regions.py`, added 2026-12-21)

The median midpoint of the posted yearly range, in USD (postings). A posting counts when it states a range in the region's own currency: $ in the US (the rule of `deeper.py`, same numbers), CAD-marked in Canada, £ in the UK, € in Europe; Singapore's MyCareersFuture gives a monthly range in SGD as a field (times 12), Get on Board a monthly range in USD. Converted at the ECB euro reference rates of 2026-12-18 (`fx.json`: 1 EUR = 1.0704 USD). A cell needs 20 postings. Two runs give the same output. Diagram: `Career - 6 Pay`.

| Path | US, boards | Canada, boards | UK, boards | Europe, boards | Singapore, portal | Latin America, Get on Board |
|---|---|---|---|---|---|---|
| All tech jobs | $193k (7,249) | $115k (338) | $146k (136) | $93k (349) | $68k (4,059) | $26k (107) |
| Forward deployed engineer | $205k (183) | - | - | - | $97k (23) | - |
| AI engineer | $220k (162) | - | - | - | $74k (158) | - |
| Staff / principal | $238k (1,075) | $138k (76) | - | $101k (64) | $98k (64) | - |
| Software engineer (general) | $205k (1,339) | $115k (110) | - | $85k (76) | $71k (572) | $27k (31) |
| Backend | $206k (181) | $115k (30) | - | $110k (30) | $74k (341) | - |
| Frontend | $213k (59) | - | - | - | $65k (74) | - |
| SRE / platform | $207k (564) | $114k (29) | - | $83k (35) | $71k (456) | - |
| Solutions architect | $214k (164) | - | - | - | $97k (109) | - |
| Software architect | $198k (34) | - | - | - | $115k (20) | - |
| Engineering manager | $255k (291) | - | - | $110k (23) | $115k (31) | - |
| ML engineer | $238k (174) | - | - | - | $90k (89) | - |
| Data engineer | $200k (137) | - | - | - | $74k (205) | - |

Limits: outside the US few postings state a range, so the UK and Latin America have only the all-tech cell, and Asia outside Singapore, Africa, the Middle East, Oceania and the CIS have none. Europe's and Canada's cells are small, and the company boards lean towards US companies hiring abroad. Remote jobs are not in: the Himalayas API has salary fields, but on 2026-12-21 it answered HTTP 429 after 24,000 jobs and kept doing so for 25 minutes, so that pull was stopped (`pay_regions.py --pull --remote` tries it again and keeps a partial result). The survey's medians by region stay in the region section below; the article no longer uses them.

### Limits

- Startups and tech companies only. Big employers mostly use Workday or their own sites, which have no public API (Workday's terms also bar data gathering): only 41 of the S&P 500 were found, so that column is a hint, not a sample.
- Workable rate-limits its public API (HTTP 429 even at one call per 5 s), so only its 28 directly linked boards are in. Workable is popular with smaller European companies, so Europe is undercounted.
- One day. A snapshot shows what is open now, not the trend.
- Board discovery tries simple slug spellings ("Acme Inc" → `acme`); companies with other slugs are missed, at random as far as the paths are concerned.

## Skills per path (`skills.py`)

Which skills each path asks for, from the job descriptions on the company job boards (source 2, all boards, 28,265 tech jobs with a description on 2026-12-18): of the jobs whose title names the path, the share whose description names each skill. One job, one title, one description, so this is the cleanest per-path signal in the lab. The trend comes from HN posts (source 1). Skill patterns are in `skills.py`; "travel" counts only stated travel requirements ("up to 25% travel", "willingness to travel"), not travel perks. Paths with under 30 jobs are left out (context engineer, 2 jobs). Two runs, identical output.

| Path (jobs) | Must-have now (named in 40%+ of the path's jobs) | Level-up (10-40%, and 1.5x+ the average tech job) | AI coding tools named |
|---|---|---|---|
| Software engineer (general) (4,700) | Python 47% | distributed systems 35%, React 31%, TypeScript 30%, Java 28%, C++ 25%, Go 17%, Rust 15%, profiling / performance 13%, concurrency / memory 12%, Node.js 11% | 21% |
| Backend engineer (1,345) | cloud 49%, distributed systems 46%, SQL 41%, Python 41% | Java 39%, Kubernetes 39%, observability 36%, Go 24%, profiling / performance 17%, on-call 16%, Kotlin 13%, concurrency / memory 13%, Rust 10% | 18% |
| Frontend engineer (338) | React 79%, TypeScript 74% | AI coding tools 24%, profiling / performance 17%, Node.js 16% | 24% |
| Product engineer (419) | TypeScript 56%, React 47%, Python 45%, product and business thinking 41%, LLMs 41% | AI coding tools 37%, agents 36%, SQL 36%, Node.js 20%, Rust 11% | 37% |
| Full-stack engineer (865) | React 73%, TypeScript 62%, Python 48%, SQL 46% | Java 29%, AI coding tools 25%, Node.js 23%, profiling / performance 17%, C# / .NET 15% | 25% |
| Mobile engineer (321) | Kotlin 58%, Android / iOS SDKs 52%, Swift 51% | React Native / Flutter 32%, trade-offs 27%, AI coding tools 25%, React 24%, concurrency / memory 24%, profiling / performance 24%, product and business thinking 22% | 25% |
| iOS (mobile) (91) | Swift 93%, Android / iOS SDKs 78%, concurrency / memory 44% | profiling / performance 27%, Kotlin 19%, React Native / Flutter 14% | 20% |
| Android (mobile) (106) | Kotlin 93%, Android / iOS SDKs 58% | Java 35%, product and business thinking 29%, trade-offs 27%, React Native / Flutter 17%, profiling / performance 14%, Swift 13%, concurrency / memory 13% | 14% |
| AI engineer (988) | LLMs 75%, Python 70%, agents 62%, cloud 40% | observability 39%, RAG 38%, evals 36%, TypeScript 31%, AI coding tools 30%, product and business thinking 28%, MCP 25%, fine-tuning 19%, GPU / inference 18%, React 18%, agent observability 12%, PyTorch 12% | 30% |
| AI agent engineer (319) | agents 88%, LLMs 69%, Python 51%, observability 49%, evals 49% | TypeScript 37%, RAG 36%, distributed systems 31%, AI coding tools 29%, React 26%, trade-offs 26%, MCP 25%, product and business thinking 24%, Go 22%, harness 19%, fine-tuning 12%, Rust 11%, agent observability 10% | 29% |
| Forward deployed engineer (858) | customer-facing 64%, Python 59%, LLMs 44%, travel 41% | agents 37%, trade-offs 35%, product and business thinking 31%, TypeScript 31%, RAG 21%, evals 18% | 18% |
| Staff / principal engineer (3,267) | mentoring 56%, Python 46% | distributed systems 38%, observability 33%, trade-offs 27%, Java 23%, secure engineering (AppSec, OWASP, least privilege) 14%, profiling / performance 12%, concurrency / memory 10% | 19% |
| SRE / platform / DevOps (2,247) | Python 62%, Kubernetes 61%, cloud 57%, observability 56%, IaC 54% | distributed systems 36%, on-call 31%, Go 27%, GPU / inference 16%, secure engineering (AppSec, OWASP, least privilege) 15%, profiling / performance 12% | 18% |
| ML / AI infra engineer (294) | Python 73%, GPU / inference 70%, Kubernetes 58%, LLMs 58%, observability 51% | distributed systems 39%, IaC 29%, C++ 27%, Go 23%, PyTorch 21%, profiling / performance 21%, fine-tuning 18%, evals 17%, RAG 15%, Rust 15%, MCP 13%, concurrency / memory 12%, token / model cost 12% | 14% |
| Systems programming (399) | C++ 67% | profiling / performance 38%, Rust 29%, concurrency / memory 29%, GPU / inference 26%, Linux kernel / OS internals 19%, Go 16% | 10% (below average) |
| ML engineer (733) | Python 83%, LLMs 56%, PyTorch 52%, GPU / inference 49% | fine-tuning 29%, RAG 27%, C++ 23%, evals 19% | 17% |
| Data scientist (640) | Python 85%, SQL 63% | GPU / inference 37%, LLMs 35%, product and business thinking 30%, PyTorch 18%, evals 11% | 13% |
| Research engineer (292) | LLMs 57%, Python 55%, GPU / inference 43%, fine-tuning 43%, PyTorch 41% | evals 29% | 12% |
| AI architect (184) | LLMs 69%, customer-facing 66%, Python 59%, agents 56%, trade-offs 55%, mentoring 45% | AI coding tools 38%, product and business thinking 36%, RAG 27%, evals 24%, travel 21%, secure engineering (AppSec, OWASP, least privilege) 17%, MCP 13%, offensive security (threat models, pentest, CVEs) 11%, fine-tuning 10% | 38% |
| AI security (61) | LLMs 72%, agents 70%, offensive security (threat models, pentest, CVEs) 70%, Python 67%, secure engineering (AppSec, OWASP, least privilege) 66%, cloud 57%, Kubernetes 49%, MCP 41% | RAG 30%, AI coding tools 28%, Go 23%, TypeScript 21%, IaC 21%, C++ 21%, Rust 13% | 28% |
| Security engineer (973) | secure engineering (AppSec, OWASP, least privilege) 65%, Python 61%, offensive security (threat models, pentest, CVEs) 55%, cloud 51% | Kubernetes 35%, IaC 34%, Go 19%, on-call 15%, Rust 10% | 14% |
| Data engineer (723) | Python 79%, SQL 77%, cloud 58% | IaC 25%, profiling / performance 18%, Scala 13% | 20% |
| Engineering manager (1,182) | mentoring 40% | trade-offs 34%, distributed systems 32%, product and business thinking 24%, on-call 19% | 18% |
| Solutions / sales engineer (1,091) | customer-facing 49% | travel 34%, product and business thinking 28% | 9% (below average) |
| Architect, any (1,147) | cloud 46%, customer-facing 45%, Python 43% | trade-offs 27%, product and business thinking 25%, travel 25%, RAG 13%, secure engineering (AppSec, OWASP, least privilege) 13% | 16% |
| *All tech jobs (28,265)* | Python 46% | | 15% |

Rising fastest (share of all HN posts naming the skill, 2023 → 2026): AI coding tools 0.4% → 7.9%, agents 0.3% → 11.5%, evals 0.0% → 3.1%, MCP 0.0% → 2.2%, customer-facing 0.9% → 3.8%, LLMs 5.5% → 15.0%. Flat: Kubernetes 9.1% → 9.4%, React 23.0% → 23.3% (31.4% in 2019). TypeScript 10.1% (2019) → 23.3%. Falling: Go 5.6% → 2.8%. Harness: 0.4% in 2026; in job descriptions mostly AI agent engineer (19%) and AI engineer (10%). Agent / LLM observability (LangSmith, Langfuse, "LLM tracing"): HN 2 posts in 2023, 15 in 2026; in job descriptions 11.6% of AI engineer and 10.3% of AI agent engineer jobs, 1.7% of platform jobs.

### Systems programming (path added 2026-12-18)

New path in `roles.py`: kernels, compilers, runtimes, database and storage engines, browsers, networking data planes, low-level, low-latency and performance roles, and C++ / Rust / Zig titles. Left out on purpose: bare "systems engineer" (mostly IT, GTM and aerospace titles), "X systems software engineer" after a domain word ("marketing systems"), distributed systems (backend work) and embedded / firmware (a hardware path). Checked on samples of matched titles first. Adding it changed no other path's count in any result file (every JSON compared with the earlier run, `systems` keys removed); every script run twice, identical output. Skills added for it: C++, Linux kernel / OS internals, concurrency / memory, profiling / performance ("benchmarks" left out, since in ML posts it means model evaluation).

Results: HN 2.1% of posts (2019) → 1.8% (2026), flat; job boards 387 tech jobs at 97 of 1,838 companies (5.3%), about half of them (192) at ten companies (SpaceX, Anduril, Arista, Mozilla, OpenAI, Elastic, Qube, Pure Storage, Databricks, SentinelOne); US posted pay $204k middle of range (backend $206k since the 2026-12-21 rules; $213k before), 25% ask 8+ years (backend 16%), remote 10% (backend 14%). Germany (BA) 32 companies (3.6%), Singapore (MCF) 35 (3.7%), remote (Himalayas) 1.8%. Must-have C++ 67%; level-ups profiling / performance 38%, Rust 29%, concurrency / memory 29%, GPU / inference 26%, Linux kernel / OS internals 19%, Go 16%. On HN, Rust 3.2% → 8.5% of posts (2019 → 2026), passing C++ (7.1% → 4.5%) in 2024.

### Stack titles, mobile and general SWE (rules changed 2026-12-21)

Javlon's call: the paths should cover the titles engineers are hired under, not only role words. Changes in `roles.py`: frontend also takes "web developer" and React, Angular, Vue, Svelte, Next.js and JavaScript titles; backend also takes Python, Java, Go, .NET, C#, PHP, Ruby / Rails, Node, Scala, Elixir, Django, Spring, Laravel and Symfony titles ("Python Developer", "Java/Kotlin Engineer"); a new mobile path takes Android, iOS, React Native, Flutter, Swift, Xamarin and Ionic titles; a new general software engineer path (`swe`) takes full-stack titles plus plain "Software Engineer / Developer", SDE and SWE titles, kept only when no specialty path matched the same text (staff and engineering manager don't count as specialties). `count.py` now goes through `roles.match_clean`, so HN uses the same rule. `feeds.py` reads one-word German and Swedish stack titles ("Webentwickler", "C#-Entwickler", "Javautvecklare", "Android-Entwickler"). `skills.py` gained Java, Kotlin, Swift, Android / iOS SDKs and React Native / Flutter. Left out on purpose: TypeScript and Kotlin developer titles (written on both sides: Node back ends, Android apps) and "app developer" (often web or Power Apps).

Checks: every script run twice, identical output. Every path outside frontend, backend, frontend or product, mobile and general SWE kept its counts in every result file, except Germany's tech base, which grew by 9 jobs (1,620 to 1,629, 876 to 880 companies) because the new German titles now read as tech titles. No old skill count changed. 166 HN posts name a Go role ("Go engineer", "Go developers"); every sampled one was a real Go job. `feeds.json` "fetched" now records the date of the cached data, not the date of a `--count` re-run (it said 2026-12-21 for data from 2026-12-18 before the fix).

Results of this first round (backend, mobile and general SWE moved again in the second round below):

- HN, share of posts 2019 → 2023 → 2026: backend 17.3% → 13.6% → 11.2%; frontend 17.1% → 9.7% → 3.6%; frontend or product 17.8% → 11.9% → 10.8%; mobile 7.5% → 3.6% → 2.8%; general software engineer 34.7% → 33.7% → 32.4%.
- Job boards (1,838 companies, without HN boards): general software engineer 736 companies (40.0%), backend 363 (19.7%), frontend or product 326, frontend 154, mobile 119 (6.5%). Germany (880 companies): general 164, backend 46, frontend 45, mobile 0. Singapore (936): general 263, backend 141, frontend 56, mobile 20.
- US posted pay, middle of range: mobile $213k (17% ask 8+ years, 18% remote), backend $206k (16%, 14%), general software engineer $205k (23%, 10%).
- Skills: mobile must-haves Kotlin 58%, Android / iOS SDKs 53%, Swift 49%; level-up React Native / Flutter 33%. Backend must-haves cloud 50%, distributed systems 47%, SQL 42%, Python 41%, with Java at 40% just under the line.

Reading: the specialist titles (frontend, stack-named backend, mobile) fall on HN while the general title holds at about a third of posts, so part of each fall is titles turning general, not work going away. Posts naming frontend or product engineer also fell, from 17-18% to 11-13%, which read at first as frontend work shrinking; the second round below shows that work moving to full-stack and product titles instead.

Limits: HN posts that list several roles are matched as a whole post. "Go" is matched only right before a role word, so "we go developer-first" would count; the sample found none. A stack after the role ("Software Engineer (Python)") counts as backend on the job boards and feeds, where the title is reordered, but as general software engineer in an HN post.

#### Second round: Rust, data science, iOS / Android, full-stack or product (2026-12-21)

Javlon's questions after the first round: Rust titles, an ML and data science path, why product engineer sat next to frontend, and whether the iOS count was too low. Changes in `roles.py`:

- "Rust Engineer" and other Rust titles count as backend as well as systems programming (Rust added to the backend stack list).
- The mobile rule allows up to three words between the platform and the role ("iOS Platform Engineer", "Mobile Team Software Engineer", "macOS/iOS SW Engineer", "Mobile Programmer"). Before the fix, 93 job-board titles with a mobile word were missed. "Mobile Product Engineer" now counts as mobile only, not as product engineer. Two context keys split mobile into iOS (`mobile_ios`: iOS, iPhone, iPadOS, Swift) and Android (`mobile_android`: Android, Kotlin Multiplatform).
- New path `data_science`: data scientist, data science engineer, and applied, ML and decision scientist titles, next to ML engineer.
- New context key `fullstack_or_product`: a post or job naming full-stack or product engineer. `frontend_or_product` stays in the files but is no longer the main comparison.
- `skills.py` gained C# / .NET, Ruby, PHP, Scala and Node.js, so the backend language mix can be read in full.

Why product engineer moved from the frontend side to the full-stack side: its job descriptions read like full-stack jobs with product ownership. Of 419 product engineer jobs with a description, 61% name backend, 52% frontend and 41% full-stack; 63% say "end to end", and 11% ask the engineer to talk to users or run user research (1% in frontend, full-stack, backend and FDE jobs). Python is named in 45% and SQL in 36%, about as often as in full-stack jobs (48%, 46%) and far more than in frontend jobs (17%, 17%); React in 47% (frontend 79%, full-stack 73%). On HN, of the 632 posts naming product engineer in 2024-2026, 10% also name full-stack, 10% backend, 3% frontend and 15% AI engineer.

Checks: every script run twice, identical output. Every count outside backend, mobile, general SWE, the new keys and product engineer (mobile product engineers moved out) is unchanged in every result file; one Canada Job Bank backend pay median moved with the Rust titles (93k to 94k CAD, 2025).

Results:

- HN, share of posts 2019 → 2026: backend 17.6% → 11.9%; mobile 7.6% → 2.8% (iOS 2.8% → 1.0%, Android 3.1% → 0.5%); ML engineer 3.4% → 5.5% (2025) → 4.1%; data scientist 6.9% → 2.6%; full-stack or product 16.5% → 20.7% (22.1% in 2025); posts with a frontend title and no full-stack or product title 13.6% → 2.4%.
- Job boards (1,838 companies, without HN boards): full-stack or product 433 companies (23.6%), backend 368 (20.0%), data scientist 219 (11.9%), ML engineer 209 (11.4%), mobile 131 (7.1%), iOS 56, Android 57. Germany (880 companies): data scientist 74, backend 48, ML engineer 18, mobile 0. Singapore (936): backend 141, data scientist 45, ML engineer 32, mobile 22.
- US posted pay, middle of range: ML engineer $238k, iOS $229k, Android $213k, mobile $213k, backend $206k, data scientist $200k.
- Skills: backend jobs name Python 41%, Java 39%, Go 24%, TypeScript 18%, Kotlin 13%, C++ 11% and Rust 10%; no language reaches the 40% must-have line except Python. General SWE jobs name Rust in 15% (all tech jobs 6.5%). iOS jobs (91 with a description): Swift 93%, Android / iOS SDKs 78%. Android jobs (106): Kotlin 93%, SDKs 58%, Java 35%. Data scientist must-haves: Python 85%, SQL 63%.

Reading: the frontend title did not lose its work so much as hand it to full-stack and product engineer titles, which together grew while frontend-only posts fell to 2.4%. iOS was not too small a market: the old rule missed qualifier titles, and with them iOS and Android are about the same size on the job boards. ML engineer grew on HN until 2025 and its posted pay ($238k) matches staff titles; data scientist is shrinking on HN but is still open at 1 company in 8, and in Germany at more companies than backend.

Limits: the product engineer description shares above come from a one-off check on the cached job texts with simple phrase patterns (backend, frontend, full-stack, "end to end", talking to users or user research), not from a committed script.

### Solutions and software architect (counted on their own since 2026-12-21)

The `architect` path holds several jobs. Its two largest kinds now have their own keys in `roles.py` (context keys: they do not change any other count; two runs identical, only the new keys differ from the run before).

| | Solutions architect | Software architect | Architect, any | AI architect |
|---|---|---|---|---|
| HN posts, 2019 → 2026 | 0.8% (67) → 0.4% (12) | 0.5% (44) → 0.4% (15) | 1.8% (155) → 1.0% (34) | 0 → 0.1% (4) |
| Job boards: jobs, companies (of 1,838) | 709, 149 (8.1%) | 130, 78 (4.2%) | 1,138, 233 (12.7%) | 176, 53 (2.9%) |
| US posted pay, middle (postings) | $214k (164) | $198k (34) | $214k (247) | $266k (41) |
| Ask 8+ years | 20% | 64% (44 postings state years) | 32% | 42% |
| Germany portal, companies (of 880) | 37 | 20 | 107 | |
| Singapore portal, companies (of 936) | 79 | 20 | 127 | |
| Must-have skills | customer work 52%, cloud 48%, Python 46% | none (mentoring 37%, cloud 35%) | cloud 46%, customer work 45%, Python 43% | |
| Level-up skills | SQL 37%, travel 34%, product sense 27% | trade-offs 35%, secure engineering 16% | trade-offs 27%, product sense 25%, travel 25% | |

Solutions architect is a customer-facing job (pattern: "solution(s) architect"); software architect is the system designer (software, application, system, technical or platform architect). The second is a small title: 130 open jobs against 3,029 staff and principal jobs on the same boards.

### Skills beyond code (added 2026-12-18)

Five skills no language list covers, same jobs and same rule (**must** 40%+, **level-up** 10-40% and 1.5x+ the average tech job). Phrase lists in `skills.py`: `security_practice` (secure coding or design, application security, AppSec, OWASP, least privilege, security reviews, OAuth, "authentication and authorization"), `ai_cost` (token cost, usage or budgets; LLM, inference, model, AI or GPU cost or spend; cost per token; prompt caching; model routing), `cloud_cost` (FinOps, cloud cost or spend, cost optimization), `business_product` (product sense, thinking, mindset or judgment; product-minded; business impact, outcomes or acumen; commercial acumen; customer or user empathy; own the outcome), `trade_offs` ("trade-off", "tradeoff"). Matches were checked on samples first; boilerplate phrases ("business needs", "customer obsession", "cost efficiency", generic "latency and cost") were dropped before the counted run. Adding them changed no other skill's count. Two runs, identical output. Diagram: `Career - 10 Beyond code`.

| Path (jobs) | Secure engineering | Token / model cost | Cloud cost | Product / business | Trade-offs | Agent observability |
|---|---|---|---|---|---|---|
| Software engineer (general) (4,700) | 9% | 1% | 1% | 14% | 20% | 1% |
| Backend engineer (1,345) | 10% | 1% | 1% | 9% | 25% | 1% |
| Frontend engineer (338) | 5% | 0% | 0% | 14% | 23% | 2% |
| Product engineer (419) | 3% | 3% | 1% | 41% **must** | 25% | 5% |
| Full-stack engineer (865) | 7% | 0% | 0% | 16% | 18% | 1% |
| Mobile engineer (321) | 2% | 2% | 0% | 22% **level-up** | 27% **level-up** | 0% |
| iOS (mobile) (91) | 2% | 2% | 0% | 18% | 16% | 0% |
| Android (mobile) (106) | 3% | 1% | 0% | 29% **level-up** | 27% **level-up** | 0% |
| AI engineer (988) | 8% | 6% | 3% | 28% **level-up** | 23% | 12% **level-up** |
| AI agent engineer (319) | 8% | 8% | 1% | 24% **level-up** | 26% **level-up** | 10% **level-up** |
| Forward deployed engineer (858) | 10% | 1% | 1% | 31% **level-up** | 35% **level-up** | 4% |
| Staff / principal engineer (3,267) | 14% **level-up** | 3% | 3% | 15% | 27% **level-up** | 2% |
| SRE / platform / DevOps (2,247) | 15% **level-up** | 3% | 8% | 9% | 20% | 2% |
| ML / AI infra engineer (294) | 7% | 12% **level-up** | 6% | 14% | 23% | 7% |
| Systems programming (399) | 4% | 0% | 0% | 3% | 12% | 0% |
| ML engineer (733) | 2% | 4% | 1% | 12% | 19% | 10% |
| Data scientist (640) | 0% | 2% | 0% | 30% **level-up** | 24% | 5% |
| Research engineer (292) | 4% | 7% | 0% | 1% | 16% | 1% |
| AI architect (184) | 17% **level-up** | 3% | 0% | 36% **level-up** | 55% **must** | 7% |
| AI security (61) | 66% **must** | 2% | 0% | 7% | 15% | 5% |
| Security engineer (973) | 65% **must** | 1% | 0% | 8% | 15% | 1% |
| Data engineer (723) | 3% | 1% | 4% | 15% | 18% | 1% |
| Engineering manager (1,182) | 6% | 2% | 4% | 24% **level-up** | 34% **level-up** | 2% |
| Solutions / sales engineer (1,091) | 10% | 1% | 0% | 28% **level-up** | 4% | 1% |
| Architect, any (1,147) | 13% **level-up** | 1% | 3% | 25% **level-up** | 27% **level-up** | 1% |
| *All tech jobs (28,265)* | 8.8% | 1.3% | 1.8% | 14.3% | 16.9% | 1.5% |

HN, share of all posts (count): secure engineering (AppSec, OWASP, least privilege) 1.2% (50) → 1.4% (47); token / model cost 0.0% (0) → 0.2% (7); cloud cost / FinOps 0.0% (2) → 0.7% (25); product and business thinking 0.7% (28) → 3.0% (102); trade-offs 0.4% (16) → 1.1% (38); agent observability 0.0% (2) → 0.4% (15)

What it shows: backend jobs name trade-offs well above average (25% vs 17%, just under the level-up line since the 2026-12-21 rules widened backend), and secure engineering slightly above (10% vs 9%); trade-offs grows with seniority (AI architect 55%, FDE 35%, engineering manager 34%, staff 27%). Product and business thinking is a must for product engineer (41%) and a level-up for FDE, AI engineer, AI agent engineer, data scientist (30%), mobile (22%; Android 29%), engineering manager, architects and solutions engineer; on HN it gained the most share of the five (0.7% → 3.0%). Secure engineering is a must only in security roles and a level-up for staff, platform and architects; AI engineer and AI agent engineer jobs name it in 8%. Token / model cost is a level-up only for ML / AI infra (12%), but 5-6x the average in AI engineer and AI agent engineer jobs (6.5%, 7.5%).

Limits: a skill named in a description is not always required (it can sit under "nice to have" or in the company blurb). Phrase lists miss skills described in other words ("weigh speed against quality") and catch some non-skill uses ("security reviews" in a sales job). Job-board descriptions are from startups and tech companies. AI coding tools are sometimes listed as a perk ("access to Claude Code and Cursor"), which still says the team expects you to use them.

## By region (`by_region.py`, `region.py`)

The same paths split by region. One location classifier (`region.py`) reads a job's location field (job boards), the first line of an HN post (where the location usually is), a survey respondent's country, or the countries a remote job accepts (Himalayas). A job open in two regions counts in both. Regions under the sample floor are left out of a table: job boards 300 tech jobs, HN 100 posts a year, survey 300 respondents, pay 50 answers. Job boards here use all boards (HN-linked included). Two runs, identical output. Egypt is in two lists since 2026-12-21: a job in Cairo counts for the Middle East (as before) and for Africa; in the survey, where a respondent has one region, it stays Middle East.

Coverage, honestly (2026-12-18): the job boards clear the floor in eight regions: the US, Canada, the UK, Europe, the Middle East (307 tech jobs), Asia, Oceania (399) and Latin America (713). HN has enough posts only for the US, Canada, the UK, Europe and Asia. Africa and the CIS are under the floor on both, even after the regional boards were added on 2026-12-21 (Africa 223 job-board tech jobs, 13 HN posts in 2026; the CIS 62 and 1; see "Africa and the CIS" below); Himalayas covers them for remote jobs (CIS 364 tech jobs, Africa 245). The Middle East, Oceania and Latin America job-board cells rest on 86 to 130 companies, so read them as direction only.

### HN: share of posts naming the path, 2023 → 2026

| Path | US | Canada | UK | Europe | Asia |
|---|---|---|---|---|---|
| Posts | 2,427 → 2,095 | 326 → 230 | 366 → 265 | 859 → 684 | 175 → 123 |
| Forward deployed engineer | 0.0% → 4.4% | 0.0% → 1.3% | 0.0% → 4.2% | 0.1% → 3.4% | 0.0% → 1.6% |
| AI engineer | 2.1% → 7.0% | 2.8% → 11.3% | 1.9% → 10.2% | 0.6% → 8.3% | 0.6% → 3.3% |
| AI agent engineer | 0.0% → 0.4% | 0.0% → 0.0% | 0.0% → 0.4% | 0.0% → 0.3% | 0.0% → 0.0% |
| Staff / principal engineer | 8.7% → 12.6% | 12.9% → 16.5% | 6.8% → 9.1% | 4.5% → 8.2% | 10.9% → 7.3% |
| Backend engineer | 12.7% → 10.8% | 12.0% → 15.2% | 18.6% → 9.8% | 19.8% → 19.3% | 15.4% → 14.6% |
| Frontend engineer | 8.5% → 3.2% | 10.4% → 4.8% | 9.3% → 4.2% | 11.8% → 4.5% | 11.4% → 4.1% |
| SRE / platform / DevOps | 12.5% → 10.4% | 13.8% → 11.7% | 10.7% → 10.2% | 15.5% → 12.7% | 17.7% → 13.8% |
| Engineering manager | 7.9% → 5.1% | 12.3% → 9.6% | 9.3% → 4.9% | 3.7% → 4.8% | 8.6% → 7.3% |
| Security engineer | 3.6% → 3.1% | 3.7% → 3.0% | 3.3% → 3.4% | 2.4% → 3.7% | 3.4% → 1.6% |
| Data engineer | 4.3% → 3.0% | 4.0% → 7.4% | 2.7% → 5.7% | 5.1% → 2.9% | 5.1% → 1.6% |
| Systems programming | 1.5% → 2.0% | 1.5% → 0.0% | 2.5% → 1.9% | 3.4% → 2.3% | 1.1% → 1.6% |
| Mobile engineer | 3.4% → 3.0% | 7.4% → 4.8% | 2.7% → 0.4% | 5.1% → 1.8% | 5.1% → 2.4% |
| Software engineer (general) | 33.5% → 36.3% | 46.3% → 45.7% | 36.3% → 31.7% | 34.7% → 28.1% | 30.3% → 26.8% |

### Job boards: share of companies hiring in the region that have at least one opening (2026-12-18)

| Path | US | Canada | UK | Europe | Middle East | Asia | Oceania | Latin America |
|---|---|---|---|---|---|---|---|---|
| Tech jobs (companies) | 15,094 (1,055) | 1,139 (207) | 2,422 (465) | 5,505 (675) | 307 (86) | 3,435 (374) | 399 (109) | 713 (130) |
| Forward deployed engineer | 18.4% | 6.3% | 12.0% | 9.3% | 8.1% | 10.4% | 8.3% | 6.9% |
| AI engineer | 19.1% | 12.1% | 13.8% | 15.7% | 14.0% | 15.8% | 7.3% | 7.7% |
| AI agent engineer | 7.2% | 6.3% | 3.9% | 5.6% | 2.3% | 4.5% | 4.6% | 2.3% |
| Staff / principal engineer | 33.6% | 32.9% | 22.2% | 24.4% | 23.3% | 29.9% | 13.8% | 15.4% |
| Backend engineer | 15.4% | 17.9% | 12.7% | 25.6% | 16.3% | 19.0% | 4.6% | 15.4% |
| Frontend engineer | 7.7% | 6.3% | 3.2% | 7.0% | 4.7% | 9.4% | 1.8% | 5.4% |
| SRE / platform / DevOps | 34.5% | 22.2% | 23.2% | 30.7% | 17.4% | 31.0% | 19.3% | 19.2% |
| Engineering manager | 22.8% | 20.8% | 15.3% | 20.3% | 11.6% | 17.1% | 5.5% | 10.8% |
| Security engineer | 20.9% | 12.1% | 12.3% | 14.2% | 12.8% | 13.1% | 8.3% | 10.0% |
| Data engineer | 15.2% | 10.6% | 10.3% | 16.0% | 8.1% | 15.8% | 4.6% | 14.6% |
| Systems programming | 6.1% | 6.3% | 3.4% | 5.3% | 1.2% | 5.1% | 2.8% | 0 |
| Mobile engineer | 5.9% | 6.8% | 2.8% | 6.4% | 5.8% | 6.7% | 0 | 3.1% |
| Software engineer (general) | 49.5% | 45.9% | 29.2% | 38.5% | 24.4% | 38.0% | 19.3% | 38.5% |
| AI architect / AI solutions architect | 3.4% (70 jobs) | 1.4% (4 jobs) | 1.1% (13 jobs) | 2.4% (41 jobs) | 2.3% (2 jobs) | 3.2% (36 jobs) | 2.8% (7 jobs) | 3.1% (7 jobs) |
| Prompt engineer | 0 | 0 | 0 | 0.1% (5 jobs) | 1.2% (1 job) | 0.3% (1 job) | 0 | 0.8% (1 job) |

### Africa and the CIS: main boards plus regional boards (2026-12-21)

Both regions stay under the floor of 300 tech jobs, so they are not in the table above. Direction only:

| Region | Tech jobs | Companies | Main boards alone | Paths open at the most companies |
|---|---|---|---|---|
| Africa | 223 | 53 | 81 jobs at 26 companies | data engineer 15 (28%), general software engineer 15 (28%), SRE / platform 10 (19%), backend 9 (17%), frontend 6, security 6, data scientist 6, AI engineer 5 (9%), staff 5, engineering manager 5, architect 5, FDE 4 (8%), mobile 3 |
| CIS | 62 | 14 | 12 jobs at 6 companies | backend 5, general software engineer 5, SRE / platform 4, frontend 3; every other path 2 or fewer |

- The 73 regional boards were pulled on 2026-12-21, three days after the main snapshot; a posting already in the main snapshot counts once.
- Africa's location list was widened the same day (Egypt, Tunisia, Algeria, Ethiopia, Uganda, Tanzania, Senegal and more cities): the main boards alone went from 52 tech jobs at 18 companies to 81 at 26, HN from 9 posts in 2026 to 13, the survey's Africa column from 403 respondents in 2026 to 416, and Himalayas from 209 remote tech jobs to 245.
- Why the CIS stays small: most employers there hire through their own career sites, Workday or hh.ru, none of which these ten systems cover. Titles written in local languages also fail the English tech-title test. Georgia and Ukraine count as Europe here.
- The companies were picked because they hire in these regions, so these rows say what such employers post, not how the regions compare with the eight in the table.

### Himalayas, remote jobs: share of companies hiring in the region (2026-12-18)

| Region (tech jobs, companies) | AI engineer | FDE |
|---|---|---|
| US (4,788, 2,177) | 7.1% | 2.8% |
| Canada (652, 348) | 7.2% | 2.9% |
| UK (687, 402) | 7.5% | 2.5% |
| Europe (2,066, 886) | 10.0% | 1.2% |
| CIS (364, 212) | 9.4% | 0.5% |
| Middle East (229, 142) | 2.8% | 0.7% |
| Asia (1,423, 625) | 9.1% | 0.8% |
| Oceania (156, 88) | 4.5% | 1.1% |
| Latin America (1,459, 617) | 8.1% | 2.4% |
| Africa (245, 155) | 5.2% | 0 |

### Survey: share of working respondents, every region

| Role | US | Canada | UK | Europe | Middle East | Asia | Oceania | Latin America | Africa |
|---|---|---|---|---|---|---|---|---|---|
| Respondents 2023 → 2026 | 15,809 → 3,773 | 2,930 → 693 | 4,730 → 1,139 | 29,555 → 7,418 | 1,899 → 336 | 8,026 → 1,700 | 2,311 → 532 | 4,123 → 803 | 1,415 → 416 |
| Frontend, 2023 → 2026 | 5.1% → 3.1% | 5.2% → 3.2% | 5.1% → 3.2% | 6.5% → 4.0% | 7.6% → 2.4% | 10.0% → 4.5% | 4.3% → 2.3% | 7.9% → 2.5% | 8.4% → 4.6% |
| Backend, 2023 → 2026 | 15.3% → 12.0% | 16.7% → 12.7% | 19.0% → 14.1% | 19.8% → 17.0% | 22.1% → 17.0% | 19.2% → 14.6% | 12.9% → 13.3% | 19.6% → 17.2% | 12.5% → 10.3% |
| Mobile, 2023 → 2026 | 2.3% → 2.4% | 2.3% → 1.9% | 2.6% → 1.8% | 3.3% → 2.9% | 5.8% → 3.3% | 6.2% → 4.6% | 2.4% → 2.3% | 3.6% → 1.9% | 4.6% → 3.6% |
| Architect, 2026 | 7.6% | 7.2% | 7.6% | 9.3% | 8.3% | 7.9% | 5.1% | 9.7% | 7.7% |
| AI/ML engineer, 2026 | 1.5% | 1.9% | 1.5% | 1.4% | 3.3% | 3.3% | 1.1% | 1.2% | 3.1% |
| Solutions / FDE, 2026 | 1.3% | 0.9% | 1.5% | 0.9% | 0.9% | 1.2% | 1.7% | 1.6% | 0.5% |

Median pay for back-end developers, 2026, in USD: US 180,000 (366 answers), Canada 124,099 (77), UK 114,378 (134), Oceania 104,550 (61), Europe 73,923 (1,011), Latin America 32,701 (115), Asia 25,353 (130). Middle East and Africa: under 50 answers. Diagram `Career - 6 Pay` shows the same medians for nine roles and seven regions (a cell needs 50 answers, a region two such cells).

### What it shows

- The US leads five of the seven main paths on the job boards (FDE, AI engineer, staff, platform, manager). Europe leads backend (25.6% of companies); Asia leads frontend (9.4%).
- The frontend title fell in every region in the survey and on HN; on the job boards it is the lowest of the main paths in every region (1.8% to 9.4% of companies; tied with FDE in Canada).
- The general software engineer title is open at about half of US companies (49.5%) and Canadian ones (45.9%), 38-39% in Europe, Asia and Latin America, and 19-29% in the UK, the Middle East and Oceania. Mobile is open at 6-7% of companies in the US, Canada, Europe, Asia and the Middle East (5.8%, on 86 companies), 3% or less in the UK, Latin America and Oceania; on HN it fell in every region, least in the US (3.4% to 3.0%).
- AI engineer grew in every region on HN, most in Canada (11.3%) and the UK (10.2%), least in Asia (3.3%). On the job boards it is open at 12-19% of companies in the US, Canada, the UK, Europe, the Middle East and Asia, and about 7-8% in Oceania and Latin America. On Himalayas it is 7-10% in most regions, the CIS included.
- Forward deployed engineer is a US and UK role: open at 18.4% of US companies and 12.0% of UK ones, against 6-10% elsewhere; on Himalayas 2.5-2.9% for the US, Canada and the UK, 0.5% for the CIS and none for Africa.
- Platform openings are at 31-35% of companies in the US, Europe and Asia, 17-23% elsewhere. On HN backend rose only in Canada (12.0% to 15.2%) and fell most in the UK (18.6% to 9.8%).
- Staff / principal is open at about a third of companies in the US and Canada, 22-30% in the UK, Europe, the Middle East and Asia, and 14-15% in Oceania and Latin America.
- Engineering manager fell on HN in the US and the UK and rose slightly in Europe.
- AI architect is 1.1% to 3.4% of companies in every region. Prompt engineer is 8 jobs worldwide.
- In the survey, 5-10% of developers call themselves architects in every region; AI/ML engineers are the largest share in the Middle East and Asia (3.3%).

### Limits

- The job boards are mostly US and European tech companies; a job open in Asia or the Middle East here is often at a foreign company. The German and Singapore portals are the local check.
- Workable is nearly missing (28 boards), and it is popular with smaller European companies, so Europe is undercounted.
- Location text is matched by name: jobs that say only "Remote" or "Hybrid" have no region.
- HN regions come from the post's first line; a post that names its location later is counted as "unknown".
- Himalayas is remote jobs only: its CIS and Africa numbers say nothing about local hiring. The regional boards add local employers, but both regions stay under the floor (Africa 223 tech jobs, the CIS 62). hh.ru, the main board in the CIS, needs an app token (`HH_APP_TOKEN`).

## Every role in every source (`all_sources.py`)

Hacker News is one board, read mostly by US startups, so each role is put next to every other source that has it. Three sources have a trend: Hacker News posts (2019 to 2026), the IT job ads of Sweden's public employment service (2020 to 2026; the 2018 and 2019 ads have no usable text in the API) and the Stack Overflow survey (2023 to 2026, working respondents). Two show today: the share of hiring companies in Germany's and Singapore's government portals with an opening for the role. The script reads the result files of the other scripts and writes `all_sources.json` with the share and count for every year. Two runs, identical output. Diagram 11 (`Career - 11 All sources`) is drawn from it; the article's diagram 2 (Growth) stays the Hacker News line chart, because Hacker News is the one source with eight years of history, and its title says so.

A trend is marked **up** or **down** when the pooled last two years differ from the pooled first two by a quarter or more (the two ends when a source has fewer than four years), so one noisy year does not decide it. It needs at least 50 posts, ads or answers a year in one of the two windows; under that the cell is "small" and shows counts. The cells below show the first and the last year.

| Role | Hacker News posts, 2019 → 2026 | Sweden IT ads, 2020 → 2026 | Stack Overflow survey, 2023 → 2026 | Germany, companies | Singapore, companies |
|---|---|---|---|---|---|
| Staff / principal | 2.13% → 10.31% (180 → 345) **up** | 12 → 18 (small) | - | 0.2% (2) | 4.5% (42) |
| AI engineer | 0.32% → 7.05% (27 → 236) **up** | 0.01% → 0.44% (4 → 127) **up** | - | 8.8% (77) | 10.5% (98) |
| Forward deployed engineer | 0.15% → 3.74% (13 → 125) **up** | 0 → 18 (small) | new in 2026: 1.1% (231) | 0.2% (2) | 1.9% (18) |
| Product engineer | 0.88% → 7.38% (74 → 247) **up** | - | - | 0.1% (1) | 0.7% (7) |
| Software engineer (general) | 33.67% → 32.10% (2,840 → 1,074) **flat** | - | 34.46% → 30.68% (24,952 → 6,428) **flat** | 18.6% (164) | 28.1% (263) |
| Backend | 17.57% → 11.89% (1,482 → 398) **down** | 7.12% → 6.78% (2,382 → 1,979) **flat** | 18.41% → 15.13% (13,333 → 3,171) **flat** | 5.5% (48) | 15.1% (141) |
| Frontend | 17.14% → 3.56% (1,446 → 119) **down** | 5.89% → 4.60% (1,970 → 1,341) **down** | 6.57% → 3.81% (4,761 → 799) **down** | 5.1% (45) | 6.0% (56) |
| Mobile | 7.59% → 2.81% (640 → 94) **down** | - | 3.44% → 2.89% (2,488 → 606) **flat** | 0.0% (0) | 2.4% (22) |
| SRE / platform | 13.15% → 9.92% (1,109 → 332) **down** | 0.76% → 1.02% (255 → 297) **flat** | 3.87% → 3.96% (2,806 → 830) **flat** | 9.2% (81) | 20.2% (189) |
| Engineering manager | 7.45% → 5.41% (628 → 181) **down** | 0.21% → 0.32% (71 → 94) **up** | 2.77% → 2.71% (2,006 → 567) **flat** | 0.5% (4) | 2.8% (26) |
| Data engineer | 6.16% → 3.17% (520 → 106) **down** | 0.61% → 1.32% (203 → 385) **up** | 1.69% → 1.86% (1,221 → 389) **flat** | 13.4% (118) | 11.6% (109) |
| Data scientist | 6.94% → 2.57% (585 → 86) **down** | - | - | 8.4% (74) | 4.8% (45) |
| ML engineer | 3.43% → 4.09% (289 → 137) **up** | 0.09% → 0.33% (29 → 96) **up** | - | 2.0% (18) | 3.4% (32) |
| ML / AI infra | 0.13% → 1.79% (11 → 60) **up** | - | - | 0.7% (6) | 1.7% (16) |
| Research engineer | 30 → 55 (small) | - | - | 0.0% (0) | 0.9% (8) |
| Systems programming | 2.07% → 1.82% (175 → 61) **flat** | - | - | 3.6% (32) | 3.7% (35) |
| Security engineer | 2.37% → 3.23% (200 → 108) **flat** | 0.21% → 0.36% (69 → 106) **up** | 0.64% → 0.90% (460 → 189) **up** | 5.0% (44) | 12.1% (113) |
| Architect (any) | 1.84% → 1.02% (155 → 34) **down** | 0.23% → 0.21% (78 → 60) **flat** | 7.03% → 8.17% (2,570 → 1,712) **flat** | 12.2% (107) | 13.6% (127) |
| AI agent engineer | 2 → 16 (small) | 0 → 2 (small) | - | 1.4% (12) | 1.4% (13) |
| AI security | 0 → 10 (small) | 1 → 9 (small) | - | 0.0% (0) | 1.0% (9) |
| AI architect | 0 → 4 (small) | 2 → 10 (small) | - | 2.3% (20) | 2.0% (19) |

What it shows:

- AI engineer is up in both sources that have a trend for it, and at about one hiring company in ten in both portals.
- Forward deployed engineer and staff / principal are up on Hacker News only. Sweden's ads and Germany's portal barely have either title; the 2026 survey added forward deployed engineer as an answer (1.1%, together with solutions and implementation engineers).
- Hacker News shows backend, SRE / platform, engineering manager, data engineer and architect falling, and no other source agrees: the survey has all five flat, and in Sweden's ads data engineer and engineering manager are up. Frontend is down in all three.
- Security engineer (Sweden, survey) and ML engineer (Hacker News, Sweden) are up in two sources each, by much less than the three roles above. Security is flat on Hacker News: the 2019 to 2026 ends look like a rise, the pooled windows do not.
- Limits: Sweden's ads are counted with the English title rules, so roles that Swedish employers name in Swedish are undercounted, and the shares are small. The survey row for the general software engineer is its "full-stack developer" answer; SRE / platform is DevOps, cloud infrastructure, SRE and (2026) platform engineer added up; the architect answer exists since 2025; data scientist and ML engineer have no survey trend because the answer options changed in 2025. Product engineer, staff, ML / AI infra, research engineer, systems programming and data scientist have one trend source each.

## More feeds (`feeds.py`, `hiringlab.py`, `jobbank.py`)

Extra job feeds, counted like the job boards (tech titles, `roles.py`), plus long trends. `python3 feeds.py` pulls and counts; `python3 feeds.py --count` recounts the cache. Two runs, identical output.

- **Germany, Bundesagentur für Arbeit (2026-12-18):** every open job in the "Informatik" field, apprenticeships left out, 6,378 jobs, 880 companies with a tech title. Companies with an opening: general software engineer 164, data engineer 118 (13.4%), architect 107, SRE / platform 81, AI engineer 77 (8.8%), data scientist 74 (8.4%), backend 48, frontend 45, security 44, ML engineer 18; FDE 2, prompt engineer 1, mobile 0 (the IT field has almost no Android or iOS titles; the mobile-looking hits are device management and robotics). The agency's own "KI-Engineer" occupation: 78 ads. The client id is read from the public bund.dev README at run time, never stored here.
- **Singapore, MyCareersFuture (2026-12-18):** every open Information Technology job, 8,021 jobs, 936 companies with a tech title: general software engineer 263, SRE / platform 189 (20.2%), backend 141, data engineer 109, AI engineer 98 (10.5%), frontend 56, data scientist 45, ML engineer 32, mobile 22 (iOS 11, Android 8), FDE 18, prompt engineer 0.
- **Himalayas (2026-12-18):** remote jobs from the last 14 days, 48,215 jobs, 10,197 tech titles, 3,908 companies; by region in the table above.
- **Indeed Hiring Lab (`hiringlab.py`, CC BY 4.0):** Software Development postings, 1 Feb 2020 = 100, on 2026-12-04: US 82.0 (peak 233.8 in Feb 2022, 66.5 a year earlier), UK 61.4, Germany 46.5, France 50.6, Canada 75.2, Australia 97.0; all postings in the same countries 71.9 to 156.8. AI share of all postings, Nov 2026: US 7.9% (1.7% in Jan 2019), UK 10.4%, Germany 6.5%, Ireland 15.1%, Canada 19.8%. Remote or hybrid share of software postings: US 29.8% (peak 45.2%, May 2023), UK 44.1%, Germany 44.3%.
- **Canada Job Bank (`jobbank.py`, Open Government Licence - Canada):** postings in computer occupations (NOC 21211, 2122x, 2123x, 21311), May plus November: 4,609 (2023) to 1,218 (2026). AI engineer titles 1 to 16, frontend titles 190 to 19, mobile titles 45 to 3. Job Bank leans to small firms and jobs open to temporary foreign workers, so read it for direction only. A bulk poster with 10 titles posted 958 times each on 2026-11-27 is left out (a title posted 50+ times in a month is dropped).
- **Sweden, JobTech (the public employment service's historical ads), share of IT ads naming each phrase:** frontend 5.9% (2020) → 5.5% (2022) → 4.6% (2026); backend 7.1% → 6.6% → 6.8%; AI engineer 0.01% → 0.43%; FDE 0 → 18 ads in 2026. IT ads per year: 33,452 (2020), 66,675 (2022 peak), 29,180 (2026, to mid-December). Read: the same direction as HN, but frontend fell much less in Sweden.
- **Get on Board (Latin America):** 960 jobs, 437 tech titles: general software engineer 23.8%, full-stack or product 21.5%, full-stack 20.1%, backend 15.6%, frontend 9.4%, data engineer 8.0%, SRE / platform 7.1%, AI engineer 4.6%.
- **We Work Remotely (remote), RSS:** 663 jobs, 427 tech titles: general software engineer 19.4%, staff 17.1%, SRE / platform 11.9%, engineering manager 10.3%, security 9.1%.
- **Landing.jobs (Europe):** 41 tech titles, too few to read.
- **Not in, and why:** Reed (UK) and hh.ru (Russia and the CIS) have official APIs that need a key: `REED_API_KEY` and `HH_APP_TOKEN`, set in your own terminal, never in the chat; then `python3 feeds.py` pulls them. Remotive, Remote OK, Jobicy and Djinni return about 100 recent jobs or fewer. LinkedIn, Glassdoor and SEEK have no public job API and ban scraping, so only their published reports are used.

## Stack Overflow survey, Arbeitnow, Indeed index

Method, results, category changes between survey years and limits: [more-sources.md](more-sources.md).

Cover F draws the land as dots from `ne_110m_land.geojson`: Natural Earth 1:110m land, public domain (naturalearthdata.com).

**Regions with no posted pay (`pay_regions.py`, source `survey`).** No tech posting located in the Middle East, the CIS or Africa states a yearly pay range (checked in US dollars too: 0 of 281, 8 and 81 tech jobs on the main boards). For those three regions the script also writes the Stack Overflow survey's 2026 median yearly pay of working developers who live there, all roles together: Middle East $60k (198 answers), CIS $26k (130), Africa $9k (290). It is a different measure from posted pay (what developers say they earn, against what employers post), so it sits in its own source and is never mixed into a posted-pay cell; in the US the same survey gives $153k against $193k posted. Cover F marks these regions with a ring, not a dot.

Cover F also fills the rest of Asia and Oceania from the same survey (Javlon, 2026-12-22: no gray countries on the map): Asia $20k (953 answers), Oceania $98k (415). Fewer than 20 tech postings there state a range, so neither has a posted-pay figure; Singapore keeps its own posted figure. Asia is one median for South, East and Southeast Asia together, so it says little about Japan or South Korea on their own. Greenland stays gray: no source has a figure for it.

**Diagram 7, "Where to go from where you are" (five starts since 2026-12-22).** The letters are the author's judgment, not a count: outlook from the trends above, then how far the move is from five starts (any software engineer, frontend, backend, mobile, DevOps/SRE), read from the must-have overlap in the skills table. A dash marks the start itself. They live in `GRADES` in `diagrams.py`.

**Numbers (2026-12-22).** The ten in-text diagrams are numbered in the order they appear in the article: 1 Sources, 2 Growth, 3 Hype, 4 Frontend, 5 Regions, 6 Pay, 7 Where to go, 8 Posted pay, 9 Skills, 10 Beyond code. Before that day they were 8, 1, 2, 4, 3, 9, 5, 10, 6, 7, so older commits and notes use those numbers.

**Phone versions (added 2026-12-22).** All ten in-text diagrams also render as `<name> Phone.png`: portrait, 1200 wide, row labels and numbers 30 px and up. The two wide grids are cut into two blocks of columns, the two-panel charts (9 skills, 10 beyond code) are stacked, the sources ring sits over its lists, and chart 3 (Hype) has no "1 in N" column. On a 390 px phone the wide grids' 26 px numbers come out under 6 px; the phone versions come out at 10 px or more. Same data and colours.

Diagram 6 (Pay) is a table with nothing behind or around a number: a bold number with a gray bar of its size has 20 or more postings, a lighter number without a bar has 5 to 19 (Javlon, 2026-12-22: no empty cells where there is any data; the gray fills and dashed outlines tried first were hard to read, most of all in light mode). Those cells are direction only: the UK's forward deployed figure, for one, is the median of 6 postings. The tables above keep the floor of 20.
