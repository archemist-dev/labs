"""Count today's open jobs per career path from the job-board snapshot (ats_fetch.py).

Classifies tech job TITLES (engineer, developer, architect, scientist,
researcher, SRE, DevOps) with the shared patterns in roles.py. Titles written as
"Software Engineer, Backend (Remote)" also get one copy per qualifier ("backend software
engineer") so they match the same patterns as free text.

Two shares per path:
  jobs      - postings naming the path / all postings (big employers weigh more)
  companies - companies with at least one such posting / companies with any posting

Read four ways: all boards, without the HN-linked boards (no overlap with the
HN source), S&P 500 only (big companies), YC only (startups).

    python3 ats_count.py              # table + ats_counts.json
    python3 ats_count.py --titles fde # list matched titles, to check a pattern by eye
"""

import json
import re
import sys
from pathlib import Path

from roles import PATHS, match

HERE = Path(__file__).parent
JOBS = HERE / "cache" / "ats"
TECH = re.compile(r"engineer|developer|architect|scientist|sre\b|devops|programmer|researcher")
# "Member of Technical Staff" (AI labs, Perplexity, Cohere, Modal) is an engineering title with no level:
# read it as "engineer", so "Member of Technical Staff, Applied AI" is an applied AI engineer, not staff.
MTS = re.compile(r"\bmember of (the )?technical staff\b|\bmts\b")
# Building and plant roles that share the words: "Electrical Architect, AI/HPC Data Centers".
NOT_SOFTWARE = re.compile(r"data cent(er|re)|electrical|mechanical|\bcivil\b|landscape|interior design")
ROLE = re.compile(r"\b((solutions? |software |security |data )?(engineer|developer|architect))s?\b")
# Words before the role that make it another job: qualifiers after it then describe that job's
# work, not a path ("Forward Deployed Engineer, Agentic Platform" is an FDE, not a platform engineer).
OTHER_JOB = re.compile(r"deployed|\bsales|\bpre-?sales|\bfield\b|\bsupport|\bresearch|\blegal|\bcustomer"
                       r"|\bsuccess|technical staff")
SPLIT = re.compile(r"\s*(?:[,()\[\]/|:\u2013\u2014&;]|\s-\s?|-\s| and | with | for | in )\s*")
VIEWS = {
    "all": lambda b: True,
    "no_hn": lambda b: b["seed"] != "hn",
    "sp500": lambda b: b["seed"] == "sp500",
    "yc": lambda b: b["seed"] == "yc",
}


def title_text(title):
    """The title, plus one copy per qualifier written after the role, so the order does not matter:
    "Software Engineer, Backend (Remote)" also reads "backend software engineer", and
    "Solutions Architect - AI/ML" also reads "ai solutions architect" and "ml solutions architect"."""
    t = MTS.sub("engineer", " ".join(title.lower().split()))
    m = ROLE.search(t)
    if not m or OTHER_JOB.search(t[:m.start()]):
        return t  # "Forward Deployed Engineer, Agentic Platform" stays an FDE, not a platform engineer
    quals = [q for q in SPLIT.split(t[m.end():]) if q and len(q.split()) <= 4]
    return " / ".join([t] + [f"{q} {m.group(1)}" for q in quals])


def is_tech(text):
    return bool(TECH.search(text)) and not NOT_SOFTWARE.search(text)


def job_key(j):
    n = lambda s: re.sub(r"\W+", " ", (s or "").lower()).strip()
    return n(j["title"]), n(j.get("location")), n(j.get("text"))[:400]


def merge_boards(boards, min_shared=2):
    """One company can run several boards with the same postings (Artefact has three, Elastic a
    referrals copy). Boards sharing at least min_shared identical postings (same title, location and
    description of 200+ characters) are merged into the first one, each posting kept once."""
    owner, parent = {}, list(range(len(boards)))

    def root(i):
        while parent[i] != i:
            i = parent[i]
        return i

    shared = {}
    for i, b in enumerate(boards):
        for j in b["jobs"]:
            if len(j.get("text") or "") < 200:
                continue
            k = job_key(j)
            if k in owner and root(owner[k]) != root(i):
                pair = (root(owner[k]), root(i))
                shared[pair] = shared.get(pair, 0) + 1
                if shared[pair] == min_shared:
                    parent[pair[1]] = pair[0]
            owner.setdefault(k, i)
    merged, groups = {}, {}
    for i in range(len(boards)):
        groups.setdefault(root(i), []).append(i)
    for i, b in enumerate(boards):
        r = root(i)
        if len(groups[r]) == 1:  # a board on its own keeps every posting, repeats included
            merged[r] = b
            continue
        if r not in merged:
            merged[r] = {**boards[r], "jobs": [], "_keys": set()}
        m = merged[r]
        for j in b["jobs"]:
            k = job_key(j)
            if k not in m["_keys"]:
                m["_keys"].add(k)
                m["jobs"].append(j)
    return [{k: v for k, v in m.items() if k != "_keys"} for m in merged.values()]  # board order kept


def load():
    files = [f for f in sorted(JOBS.glob("*.json")) if not f.name.startswith("_")]
    if not files:
        sys.exit("cache/ats/ is empty: run ats_fetch.py first")
    meta = json.loads((JOBS / "_meta.json").read_text())
    return meta["pulled"], merge_boards([json.loads(f.read_text()) for f in files])


def count(boards):
    res = {}
    for view, keep in VIEWS.items():
        v = {"companies": 0, "jobs": 0, "tech_jobs": 0,
             "paths_jobs": {k: 0 for k in PATHS}, "paths_companies": {k: 0 for k in PATHS}}
        for b in boards:
            if not keep(b) or not b["jobs"]:
                continue
            v["companies"] += 1
            seen = set()
            for j in b["jobs"]:
                text = title_text(j["title"])
                v["jobs"] += 1
                if not is_tech(text):
                    continue  # "Forward Deployed Accountant" is not a career path for this reader
                v["tech_jobs"] += 1
                for k in match(text):
                    v["paths_jobs"][k] += 1
                    seen.add(k)
            for k in seen:
                v["paths_companies"][k] += 1
        res[view] = v
    return res


def table(res):
    views = list(VIEWS)
    print(f"{'':<16}" + "".join(f"{v:>22}" for v in views))
    print(f"{'companies':<16}" + "".join(f"{res[v]['companies']:>22,}" for v in views))
    print(f"{'jobs (tech)':<16}" + "".join(f"{res[v]['jobs']:>13,} ({res[v]['tech_jobs']:,})".rjust(22) for v in views))
    print(f"{'path':<16}" + "".join(f"{'% tech jobs | % cos':>22}" for v in views))
    for k in PATHS:
        if k == "mentions_ai":
            continue
        cells = []
        for v in views:
            r = res[v]
            pj = 100 * r["paths_jobs"][k] / r["tech_jobs"] if r["tech_jobs"] else 0
            pc = 100 * r["paths_companies"][k] / r["companies"] if r["companies"] else 0
            cells.append(f"{pj:6.2f}% {r['paths_jobs'][k]:>5} | {pc:5.1f}%")
        print(f"{k:<16}" + "".join(f"{c:>22}" for c in cells))


def titles(boards, key, n=40):
    hits = sorted({j["title"] for b in boards for j in b["jobs"]
                   if is_tech(title_text(j["title"])) and key in match(title_text(j["title"]))})
    print(f"{len(hits)} distinct titles")
    for t in hits[:n]:
        print("  " + t)


def main():
    pulled, boards = load()
    if "--titles" in sys.argv:
        titles(boards, sys.argv[sys.argv.index("--titles") + 1])
        return
    res = count(boards)
    (HERE / "ats_counts.json").write_text(json.dumps(
        {"source": "public company job boards on ten systems (companies/boards.json), titles only",
         "pulled": pulled, "share_base": "tech jobs (title names an engineer, developer, architect, "
         "scientist, researcher, SRE or DevOps role)", "views": res}, indent=1) + "\n")
    table(res)


if __name__ == "__main__":
    main()
