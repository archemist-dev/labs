"""Public job feeds outside the US: today's snapshot per feed, and a ten-year trend for Sweden.

Snapshot feeds (one pull of what is open today; titles classified with roles.py):
  getonbrd   - Get on Board, tech jobs in Latin America (public API v0)
  landing    - Landing.jobs, tech jobs in Portugal and Europe (public API v1)
  himalayas  - Himalayas, remote jobs with the countries they accept (public API; last 14 days)
  wwr        - We Work Remotely, programming and DevOps categories (public RSS)
  mcf        - MyCareersFuture, Singapore's public job portal: every open Information Technology job
  ba         - Bundesagentur für Arbeit, Germany's public job search: every open job in "Informatik"
Keyed feeds (skipped with a message when the key is not set; keys come from the environment only):
  reed       - Reed.co.uk job search API, UK (free key: reed.co.uk/developers) -> REED_API_KEY
  hh         - hh.ru vacancy search, CIS (free app token: dev.hh.ru) -> HH_APP_TOKEN
Trend:
  jobtech    - Sweden's public employment service (JobTech historical API): IT ads per year 2016-2026
               and the share naming each path, as exact phrases in the ad text

Titles in Spanish, Portuguese, German and Swedish get English role words first (english_title), so
"Desarrollador Frontend" counts as a frontend developer. Raw pulls go to cache/feeds/ (git-ignored);
feeds.json holds counts only.

    python3 feeds.py            # pull what is missing for today, then count -> feeds.json
    python3 feeds.py --count    # count from cache only
"""

import base64
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from ats_count import is_tech, title_text
from region import ORDER, code_name, regions
from roles import PATHS, match

HERE = Path(__file__).parent
CACHE = HERE / "cache" / "feeds"
TODAY = time.strftime("%Y-%m-%d")
UA = {"User-Agent": "archemist-labs/1.0", "Accept": "application/json"}


def get(url, headers=None, raw=False, tries=6):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={**UA, **(headers or {})})
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
            return body.decode("utf-8", "replace") if raw else json.loads(body)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < tries - 1:  # rate limit: wait as told (at most 5 min), then go on
                retry = e.headers.get("Retry-After") or ""
                wait = min(int(retry) if retry.isdigit() else 60, 300)
                print(f"  429 from {url.split('?')[0]}, waiting {wait} s", file=sys.stderr, flush=True)
                time.sleep(wait)
                continue
            if e.code in (400, 401, 403, 404) or attempt == tries - 1:
                raise RuntimeError(f"HTTP {e.code}: {url.split('?')[0]}") from e
        except Exception as e:
            if attempt == tries - 1:
                raise RuntimeError(f"GET failed: {url.split('?')[0]}") from e
        time.sleep(3 * (attempt + 1))


def plain(text):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(html.unescape(text or "")))).strip()


# Role words in other languages -> English word order, specific phrases first.
NATIVE = [
    # Stack and web titles written as one word or after a symbol (added 2026-12-21): "C#-Entwickler",
    # "Webentwickler", "Javautvecklare", "Android-Entwickler" (the next rule splits the hyphen).
    (r"(c\+\+|c#)-(entwickler(?:in)?|developer|engineer)\b", r"\1 developer"),
    (r"\b(?:webentwickler(?:in)?|webbutvecklare|webbutvecklar)\b", "web developer"),
    (r"\b(java|python|php|golang|ruby|scala|react|angular|javascript|android|ios|flutter)(?:utvecklare|entwickler(?:in)?)\b",
     r"\1 developer"),
    (r"(\w)-(entwickler(?:in)?|architekt(?:in)?|engineer|developer|architect|ingenieur(?:in)?)\b", r"\1 \2"),
    (r"\bki\b", "ai"),
    (r"\b(?:team|abteilungs|bereichs)?leit(?:er|erin|ung)\s+(?:der\s+)?(?:software)?entwicklung\b", "engineering manager"),  # German "KI" (künstliche Intelligenz): "KI-Engineer" is an AI engineer
    (r"\b(?:desarrollador|desarrolladora|desenvolvedor|desenvolvedora|programador|programadora)a?\s+"
     r"(front[- ]?end|back[- ]?end|full[- ]?stack)", r"\1 developer"),
    (r"\b(front[- ]?end|back[- ]?end|full[- ]?stack)[- ]?(?:entwickler(?:in)?|utvecklare)", r"\1 developer"),
    (r"\b(?:ingenier[oa]|engenheir[oa])\s+(?:de\s+)?(?:datos|dados)\b", "data engineer"),
    (r"\b(?:ingenier[oa]|engenheir[oa])\s+(?:de\s+)?(?:machine learning|ml|aprendizaje autom[aá]tico)\b",
     "machine learning engineer"),
    (r"\b(?:ingenier[oa]|engenheir[oa])\s+(?:de\s+)?(?:ia|inteligencia artificial|intelig[eê]ncia artificial)\b",
     "ai engineer"),
    (r"\b(?:ingenier[oa]|engenheir[oa])\s+(devops|sre)\b", r"\1 engineer"),
    (r"\b(?:ingenier[oa]|engenheir[oa])\s+(?:de\s+)?(?:seguridad|seguran[cç]a)\b", "security engineer"),
    (r"\b(?:arquitect[oa]|arquitet[oa])\s+(?:de\s+)?(?:soluciones|solu[cç][oõ]es)\b", "solutions architect"),
    (r"\b(?:arquitect[oa]|arquitet[oa])\s+(?:de\s+)?software\b", "software architect"),
    (r"\b(?:arquitect[oa]|arquitet[oa])\s+(?:de\s+)?(?:ia|inteligencia artificial)\b", "ai architect"),
    (r"\b(?:gerente|jefe|l[ií]der)\s+de\s+(?:ingenier[ií]a|engenharia)\b", "engineering manager"),
    (r"\b(?:softwareentwickler(?:in)?|systemutvecklare|mjukvaruutvecklare)\b", "software developer"),
    (r"\b(?:desarrollador|desarrolladora|desenvolvedor|desenvolvedora|programador|programadora|entwickler(?:in)?"
     r"|utvecklare)\b", "developer"),
    (r"\b(?:ingenier[oa]|engenheir[oa]|ingenieur(?:in)?|ingenjör)\b", "engineer"),
    (r"\b(?:arquitect[oa]|arquitet[oa]|architekt(?:in)?|arkitekt)\b", "architect"),
]
NATIVE = [(re.compile(a, re.I), b) for a, b in NATIVE]


def english_title(title):
    t = title.lower()
    for rx, sub in NATIVE:
        t = rx.sub(sub, t)
    return t


# --- snapshot feeds -------------------------------------------------------------------------

def pull_getonbrd():
    cats = [c["id"] for c in get("https://www.getonbrd.com/api/v0/categories?per_page=100")["data"]]
    jobs = []
    for cat in cats:
        page = 1
        while True:
            d = get(f"https://www.getonbrd.com/api/v0/categories/{cat}/jobs?per_page=100&page={page}&expand=[%22company%22]")
            for j in d["data"]:
                a = j["attributes"]
                comp = ((a.get("company") or {}).get("data") or {}).get("attributes", {}).get("name", "")
                loc = " / ".join(str(c) for c in a.get("countries") or [])  # "Remote" = no country given
                jobs.append({"title": a.get("title", ""), "location": loc, "company": comp,
                             "text": plain(" ".join(str(a.get(k) or "") for k in ("description", "functions", "desirable")))})
            if page >= d["meta"]["total_pages"]:
                break
            page += 1
            time.sleep(0.3)
    return jobs


def pull_landing():
    jobs, off = [], 0
    while True:
        d = get(f"https://landing.jobs/api/v1/jobs?limit=50&offset={off}")
        if not d:
            return jobs
        for j in d:
            loc = " / ".join(f"{l.get('city') or ''}, {code_name(l.get('country_code'))}" for l in j.get("locations") or [])
            jobs.append({"title": j.get("title", ""), "location": loc or ("remote" if j.get("remote") else ""),
                         "company": "", "text": plain(" ".join(str(j.get(k) or "") for k in
                                                               ("role_description", "main_requirements", "nice_to_have")))})
        off += 50
        time.sleep(0.3)


def pull_himalayas(days=14):
    jobs, cursor, stop = [], None, time.time() - days * 86400
    while True:
        d = get("https://himalayas.app/jobs/api?limit=20" + (f"&cursor={urllib.parse.quote(cursor)}" if cursor else ""))
        for j in d.get("jobs") or []:
            if (j.get("pubDate") or 0) < stop:
                return jobs
            jobs.append({"title": j.get("title", ""), "location": " / ".join(j.get("locationRestrictions") or []),
                         "company": j.get("companyName") or "", "text": plain(j.get("description"))})
        cursor = d.get("nextCursor")
        if not cursor or not d.get("jobs"):
            return jobs
        time.sleep(1.0)


WWR = ("remote-programming-jobs", "remote-back-end-programming-jobs", "remote-front-end-programming-jobs",
       "remote-full-stack-programming-jobs", "remote-devops-sysadmin-jobs")


def pull_wwr():
    jobs, seen = [], set()
    for cat in WWR:
        rss = get(f"https://weworkremotely.com/categories/{cat}.rss", raw=True)
        for item in re.findall(r"<item>(.*?)</item>", rss, re.S):
            f = {k: html.unescape(re.sub(r"<!\[CDATA\[|\]\]>", "", (re.search(f"<{k}>(.*?)</{k}>", item, re.S) or [None, ""])[1])).strip()
                 for k in ("title", "region", "country", "state", "guid", "description")}
            if f["guid"] in seen:
                continue
            seen.add(f["guid"])
            company, _, title = f["title"].partition(": ")
            jobs.append({"title": title or company, "company": company if title else "",
                         "location": " / ".join(x for x in (f["state"], f["country"], f["region"]) if x),
                         "text": plain(f["description"])})
    return jobs


# --- keyed feeds: counts by query, not listings ---------------------------------------------

# Exact title phrases per path, English plus the local word where one is common.
QUERIES = {
    "backend": ["backend developer", "backend engineer"], "frontend": ["frontend developer", "frontend engineer"],
    "fde": ["forward deployed"], "ai_engineer": ["AI engineer"], "ml_engineer": ["machine learning engineer"],
    "agent_engineer": ["AI agent engineer"], "prompt_engineer": ["prompt engineer"],
    "ai_architect": ["AI architect"], "ai_security": ["AI security"], "staff": ["staff engineer", "principal engineer"],
    "eng_manager": ["engineering manager"], "data_engineer": ["data engineer"],
    "sre_platform": ["devops engineer", "site reliability", "platform engineer"],
    "security": ["security engineer"], "architect": ["software architect", "solutions architect"],
}


def pull_reed():
    key = os.environ.get("REED_API_KEY")
    if not key:
        return None
    auth = {"Authorization": "Basic " + base64.b64encode(f"{key}:".encode()).decode()}
    count = lambda q: get("https://www.reed.co.uk/api/1.0/search?" + urllib.parse.urlencode(
        {"keywords": f'"{q}"', "resultsToTake": 1}), auth)["totalResults"]
    out = {"base_software_developer": count("software developer"), "base_software_engineer": count("software engineer")}
    for path, qs in QUERIES.items():
        out[path] = {q: count(q) for q in qs}
        time.sleep(0.5)
    return out


HH_AREAS = {"russia": 113, "kazakhstan": 40, "uzbekistan": 97, "belarus": 16, "kyrgyzstan": 48,
            "azerbaijan": 9, "armenia": 13}
HH_LOCAL = {"backend": ["бэкенд", "backend"], "frontend": ["фронтенд", "frontend"],
            "ai_engineer": ["AI engineer", "AI-инженер", "инженер ИИ"], "ml_engineer": ["ML engineer", "ML-инженер"],
            "prompt_engineer": ["prompt engineer", "промпт-инженер"], "ai_architect": ["AI architect", "архитектор ИИ"],
            "data_engineer": ["data engineer", "дата-инженер"], "sre_platform": ["devops", "SRE"],
            "fde": ["forward deployed"], "eng_manager": ["engineering manager", "руководитель разработки"]}


def pull_hh():
    token = os.environ.get("HH_APP_TOKEN")
    if not token:
        return None
    auth = {"Authorization": f"Bearer {token}", "HH-User-Agent": "archemist-labs/1.0"}

    def found(area, **params):
        return get("https://api.hh.ru/vacancies?" + urllib.parse.urlencode(
            {"area": area, "per_page": 0, **params}), auth)["found"]
    out = {}
    for name, area in HH_AREAS.items():
        row = {"base_developer_role": found(area, professional_role=96)}  # "Программист, разработчик"
        for path, words in HH_LOCAL.items():
            row[path] = found(area, text=" OR ".join(f'"{w}"' for w in words), search_field="name")
            time.sleep(0.3)
        out[name] = row
    return out


# --- trend: Sweden ----------------------------------------------------------------------------

JT = "https://historical.api.jobtechdev.se/search"
JT_IT = "apaJ_2ja_LuF"  # occupation field "Data/IT"
JT_QUERIES = {**{k: v for k, v in QUERIES.items()}, "frontend": ["frontend", "front-end"], "backend": ["backend", "back-end"],
              "ai_engineer": ["AI engineer", "AI-ingenjör", "AI-utvecklare"], "mentions_genai": ["generativ AI", "generative AI", "LLM"]}


def pull_jobtech(first=2016, last=2026):
    out = {}
    for y in range(first, last + 1):
        span = {"historical-from": f"{y}-01-01T00:00:00", "historical-to": f"{y}-12-31T23:59:59"}
        q = lambda extra: get(JT + "?" + urllib.parse.urlencode({"occupation-field": JT_IT, "limit": 0, **span, **extra}))["total"]["value"]
        row = {"it_ads": q({})}
        for path, phrases in JT_QUERIES.items():
            row[path] = q({"q": " ".join(f'"{p}"' for p in phrases)}) if len(phrases) == 1 else \
                max(q({"q": f'"{p}"'}) for p in phrases)  # the API ANDs words; the largest phrase is a floor
            time.sleep(0.2)
        out[str(y)] = row
    return out


def pull_mcf():
    """Singapore's public job portal (MyCareersFuture, run by Workforce Singapore): every open job in the
    Information Technology category, 100 a page, with the minimum years and the salary it states."""
    jobs, page = [], 0
    while True:
        d = get(f"https://api.mycareersfuture.gov.sg/v2/jobs?categories=Information%20Technology&limit=100&page={page}")
        for j in d.get("results") or []:
            sal = j.get("salary") or {}
            jobs.append({"title": j.get("title", ""), "location": "Singapore",
                         "company": (j.get("postedCompany") or {}).get("name", ""),
                         "min_years": j.get("minimumYearsExperience"),
                         "salary": [sal.get("minimum"), sal.get("maximum"), (sal.get("type") or {}).get("salaryType")],
                         "levels": [x.get("position") for x in j.get("positionLevels") or []]})
        page += 1
        if not d.get("results") or page * 100 >= d.get("total", 0):
            return jobs
        time.sleep(1.0)


BA = "https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/v6/jobs"


def ba_client_id():
    """Germany's job search needs the client id the Bundesagentur publishes for its own site; bund.dev
    documents it. Read from that README at run time rather than copied into the code."""
    readme = get("https://raw.githubusercontent.com/bundesAPI/jobsuche-api/main/README.md", raw=True)
    m = re.search(r"X-API-Key[^\n`]*?[:=]\s*`?([A-Za-z0-9-]+)", readme)
    if not m:
        raise RuntimeError("client id not found in the bund.dev README")
    return m.group(1)


def pull_ba():
    """Germany's Federal Employment Agency job search: every open job (not apprenticeships) in the
    "Informatik" occupation field, 100 a page."""
    head, jobs, page = {"X-API-Key": ba_client_id()}, [], 1
    while True:
        d = get(f"{BA}?berufsfeld=Informatik&angebotsart=1&size=100&page={page}", headers=head)
        items = d.get("ergebnisliste") or []
        for j in items:
            loc = (j.get("stellenlokationen") or [{}])[0].get("adresse") or {}
            jobs.append({"title": j.get("stellenangebotsTitel", ""), "location": f"{loc.get('ort') or ''}, {loc.get('land') or ''}",
                         "company": j.get("firma") or "", "occupation": j.get("hauptberuf") or "",
                         "kind": j.get("stellenangebotsart")})
        if not items or page * 100 >= (d.get("maxErgebnisse") or 0):
            return [j for j in jobs if j["kind"] in (None, "ARBEIT")]
        page += 1
        time.sleep(1.0)


SNAPSHOTS = {"getonbrd": pull_getonbrd, "landing": pull_landing, "himalayas": pull_himalayas, "wwr": pull_wwr,
             "mcf": pull_mcf, "ba": pull_ba}
KEYED = {"reed": pull_reed, "hh": pull_hh, "jobtech": pull_jobtech}


USED = []  # dates of the cache files counted, so "fetched" is the data's date, not the day of a --count re-run


def cached(name, fn):
    f = CACHE / f"{name}-{TODAY}.json"
    old = sorted(CACHE.glob(f"{name}-*.json"))
    if "--count" in sys.argv or f.exists():
        if not old:
            return None
        USED.append(json.loads(old[-1].read_text())["fetched"])
        return json.loads(old[-1].read_text())["data"]
    USED.append(TODAY)
    try:
        data = fn()
    except RuntimeError as e:  # one feed down must not stop the others; reported, never counted as empty
        print(f"WARNING {name}: {e}", flush=True)
        return None
    if data is None:
        print(f"{name}: skipped (no key in the environment)")
        return None
    f.write_text(json.dumps({"source": name, "fetched": TODAY, "data": data}))
    print(f"{name}: pulled {len(data)} {'jobs' if isinstance(data, list) else 'rows'}", flush=True)
    return data


def count(jobs):
    """Same rules as the job boards: tech titles only; share of jobs and of companies, by region."""
    res = {r: {"jobs": 0, "companies": set(), "paths_jobs": dict.fromkeys(PATHS, 0), "paths_companies": {}}
           for r in ["all"] + ORDER}
    for j in jobs:
        title = title_text(english_title(j["title"]))
        if not is_tech(title):
            continue
        ps = match(title)
        for r in ["all"] + sorted(regions(j.get("location") or "")):
            v = res[r]
            v["jobs"] += 1
            comp = (j.get("company") or "").lower()
            if comp:
                v["companies"].add(comp)
            for p in ps:
                v["paths_jobs"][p] += 1
                if comp:
                    v["paths_companies"].setdefault(p, set()).add(comp)
    return {r: {"tech_jobs": v["jobs"], "companies": len(v["companies"]), "paths_jobs": v["paths_jobs"],
                "paths_companies": {p: len(c) for p, c in sorted(v["paths_companies"].items())}}
            for r, v in res.items() if v["jobs"]}


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    out = {"fetched": TODAY, "note": "snapshot feeds: tech titles only, counted like the job boards; "
                                     "jobtech: Swedish IT ads per year naming each phrase in the ad text"}
    for name, fn in SNAPSHOTS.items():
        jobs = cached(name, fn)
        if jobs is not None:
            out[name] = {"all_jobs": len(jobs), "by_region": count(jobs)}
    for name, fn in KEYED.items():
        data = cached(name, fn)
        if data is not None:
            out[name] = data
    out["fetched"] = max(USED) if USED else TODAY
    (HERE / "feeds.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    for name in SNAPSHOTS:
        if name in out:
            a = out[name]["by_region"].get("all", {})
            n = a.get("tech_jobs", 0)
            top = sorted(((v, k) for k, v in a.get("paths_jobs", {}).items() if v), reverse=True)[:6]
            print(f"{name:<10} {out[name]['all_jobs']:>6} jobs, {n:>5} tech   " +
                  "  ".join(f"{k} {100 * v / n:.1f}%" for v, k in top))
    if "jobtech" in out:
        print("Sweden IT ads:", {y: r["it_ads"] for y, r in out["jobtech"].items()})


if __name__ == "__main__":
    main()
