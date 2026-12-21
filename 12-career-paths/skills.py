"""Which skills does each career path ask for, and which skills are rising?

1. Per path (company job boards, ats_fetch.py): of the tech jobs whose TITLE names
   the path, the share whose DESCRIPTION names each skill, against all tech jobs.
   One job, one title, one description: the cleanest per-path signal in this lab.
2. Trend (HN, fetch.py): share of all HN job posts naming each skill, 2023 to 2026.

Labels, from the per-path share (a rule of thumb, stated so anyone can redo it):
  MUST  - named in at least 40% of the path's jobs
  NICE  - named in 10-40% of the path's jobs AND at least 1.5x as often as in all tech jobs
  (blank) otherwise

    python3 skills.py                 # tables + skills.json
    python3 skills.py --min-jobs 30   # hide paths with fewer jobs (default 30)
"""

import json
import re
import sys
from pathlib import Path

from ats_count import is_tech, load, title_text
from roles import PATHS, clean, match

HERE = Path(__file__).parent
HN = HERE / "cache"

SKILLS = {
    "ai_coding_tools": r"\b(cursor|claude code|github copilot|codex|windsurf|aider)\b"
                       r"|\bai[- ](assisted|augmented|first|native) (coding|development|engineering|software)"
                       r"|\bagentic (coding|development|software engineering)\b"
                       r"|\bai coding (tools?|assistants?|agents?)\b|\bcoding agents?\b|\bvibe[- ]coding\b",
    "llm":             r"\bllms?\b|\blarge language models?\b|\bgen ?ai\b|\bgenerative ai\b|\bfoundation models?\b",
    "agents":          r"\bai agents?\b|\bagentic (ai|systems?|workflows?|applications?)\b|\bmulti[- ]agent\b"
                       r"|\bagent (frameworks?|orchestration|architectures?)\b|\blanggraph\b|\bcrewai\b"
                       r"|\bautogen\b|\btool[- ]calling\b|\bfunction[- ]calling\b",
    "mcp":             r"\bmcp\b|\bmodel context protocol\b",
    "rag":             r"\brag\b|\bretrieval[- ]augmented\b|\bvector (db|database|store|search)s?\b"
                       r"|\bembeddings?\b|\bpgvector\b|\bpinecone\b",
    "evals":           r"\bevals?\b|\bllm evaluations?\b|\bevaluation (frameworks?|pipelines?|harness(es)?)\b",
    "harness":         r"\b(agent|agentic|eval|evaluation|llm|model) harness(es)?\b|\bharness engineering\b",
    "agent_observability": r"\b(llm|agent|ai|model|genai) (observability|monitoring|tracing|telemetry)\b"
                           r"|\blangsmith\b|\blangfuse\b|\bhelicone\b|\barize\b|\bbraintrust\b|\bopenllmetry\b",
    "fine_tuning":     r"\bfine[- ]tun(e|es|ed|ing)\b|\blora\b|\brlhf\b|\bpost[- ]training\b",
    "pytorch":         r"\bpytorch\b|\bjax\b",
    "gpu_inference":   r"\bgpus?\b|\bcuda\b|\bvllm\b|\btensorrt\b|\bmodel serving\b|\binference\b",
    "python":          r"\bpython\b",
    "typescript":      r"\btypescript\b",
    "react":           r"\breact\b",
    "go":              r"\bgolang\b|\b(in|or|and) go\b|\bgo(,| or| and)\b",
    "rust":            r"\brust\b",
    "cpp":             r"(?<![\w+])c\+\+|\bcpp\b",
    # Mobile and back-end stack skills (added 2026-12-21 with the mobile path)
    "java":            r"\bjava\b",
    "kotlin":          r"\bkotlin\b",
    "csharp":          r"(?<![\w+])c#|(?<![\w.])\.net\b|\basp\.net\b",
    "ruby":            r"\bruby\b|\brails\b",
    "php":             r"\bphp\b|\blaravel\b|\bsymfony\b",
    "scala":           r"\bscala\b",
    "node":            r"\bnode\.?js\b",
    "swift":           r"\bswift(ui)?\b",
    "mobile_native":   r"\bandroid (sdk|studio)\b|\bjetpack compose\b|\buikit\b|\bswiftui\b|\bxcode\b|\bios sdk\b",
    "cross_platform":  r"\breact native\b|\bflutter\b|\bkotlin multiplatform\b",
    "linux_internals": r"\blinux kernel\b|\bkernel (development|internals|modules?|drivers?)\b|\b(operating systems?|os) internals\b"
                       r"|\bebpf\b|\bsys(tem )?calls?\b",
    "concurrency":     r"\bconcurren(cy|t (programming|systems))\b|\bmulti[- ]?thread(ed|ing)\b|\block[- ]free\b"
                       r"|\bmemory (management|models?|safety|allocation|allocators?)\b",
    "profiling":       r"\bprofil(ing|ers?)\b|\bperformance (tuning|optimi[sz]ation|analysis|engineering)\b|\bflame ?graphs?\b",
    "sql":             r"\bsql\b|\bpostgres(ql)?\b",
    "distributed":     r"\bdistributed systems?\b|\bsystem design\b",
    "cloud":           r"\baws\b|\bgcp\b|\bazure\b|\bgoogle cloud\b",
    "kubernetes":      r"\bkubernetes\b|\bk8s\b",
    "iac":             r"\bterraform\b|\bpulumi\b|\bopentofu\b|\binfrastructure[- ]as[- ]code\b",
    "observability":   r"\bobservability\b|\bopentelemetry\b|\bprometheus\b|\bgrafana\b|\bdatadog\b",
    "on_call":         r"\bon[- ]call\b",
    "security_offense": r"\bthreat model(s|ing)?\b|\bpenetration test|\bpentest|\bred[- ]team|\bprompt injection\b"
                        r"|\bbug bount(y|ies)\b|\bcves?\b",
    "security_practice": r"\bsecure (coding|code|by default|by design|software development|design)\b"
                         r"|\bapplication security\b|\bappsec\b|\bowasp\b|\bsecurity best practices\b"
                         r"|\bleast[- ]privilege\b|\bsecurity reviews?\b|\bsecurity[- ](mindset|first|minded)\b"
                         r"|\b(authentication|authorization) (and|&) (authorization|authentication)\b|\boauth\b",
    "ai_cost":         r"\btokens? (costs?|usage|spend|budgets?|efficiency|economics|optimi[sz]ation)\b"
                       r"|\b(llm|inference|model|ai|gpu) (costs?|spend|unit economics)\b"
                       r"|\bcost[- ](per[- ]token|efficient (inference|models?|llms?))\b|\bprompt caching\b|\bmodel routing\b",
    "cloud_cost":      r"\bfinops\b|\bcloud (costs?|spend)\b|\bcost optimi[sz]ation\b",
    "business_product": r"\bproduct (sense|thinking|mindset|intuition|instincts?|judg(e)?ment)\b|\bproduct[- ]minded\b"
                        r"|\bbusiness (impact|outcomes?|acumen)\b|\bcommercial (awareness|acumen)\b"
                        r"|\b(customer|user) empathy\b|\bown(ing)? (the )?outcomes?\b",
    "trade_offs":      r"\btrade[- ]?offs?\b",
    "customer_facing": r"\bcustomer[- ]facing\b|\bclient[- ]facing\b|\bwork(ing)? directly with (our )?(customers|clients)\b"
                       r"|\bonsite with (customers|clients)\b",
    "travel":          r"\b(willing(ness)?|able|ability) to travel\b|\btravel (up to|required|requirements?|expectation)"
                       r"|\b\d{1,2}%\s*(of the time )?travel\b|\btravel(ing)? to (customer|client)s?\b"
                       r"|\btravel \d{1,2}%",
    "mentoring":       r"\bmentor(s|ing|ship)?\b",
}
SK = {k: re.compile(v) for k, v in SKILLS.items()}
SHOW = [k for k in PATHS if k not in ("mentions_ai", "prompt_engineer")]


def skills_in(text):
    t = clean(text)
    return {k for k, rx in SK.items() if rx.search(t)}


def per_path():
    paths = {k: {"jobs": 0, **{s: 0 for s in SKILLS}} for k in ["all_tech"] + SHOW}
    no_text = 0
    for b in load()[1]:
        for j in b["jobs"]:
            title = title_text(j["title"])
            if not is_tech(title):
                continue
            if not j.get("text"):
                no_text += 1
                continue
            found = skills_in(j["text"])
            for k in ["all_tech"] + [p for p in match(title) if p in paths]:
                paths[k]["jobs"] += 1
                for s in found:
                    paths[k][s] += 1
    return paths, no_text


def trend():
    years = {}
    for f in sorted(HN.glob("20*.json")):
        t = json.loads(f.read_text())
        y = years.setdefault(t["month"][:4], {"posts": 0, **{s: 0 for s in SKILLS}})
        for p in t["posts"]:
            y["posts"] += 1
            for s in skills_in(p["text"]):
                y[s] += 1
    return years


def label(share, base):
    if share >= 40:
        return "MUST"
    if share >= 10 and base and share >= 1.5 * base:
        return "NICE"
    return ""


def main():
    min_jobs = int(sys.argv[sys.argv.index("--min-jobs") + 1]) if "--min-jobs" in sys.argv else 30
    paths, no_text = per_path()
    years = trend()
    base = {s: 100 * paths["all_tech"][s] / paths["all_tech"]["jobs"] for s in SKILLS}
    out = {"per_path": paths, "hn_trend": years, "rule": "MUST >= 40% of the path's jobs; "
           "NICE 10-40% and >= 1.5x all tech jobs", "jobs_without_description": no_text}
    (HERE / "skills.json").write_text(json.dumps(out, indent=1) + "\n")

    print(f"Per path: % of jobs naming each skill (all tech jobs: {paths['all_tech']['jobs']:,}; "
          f"{no_text} jobs had no description)\n")
    for p in ["all_tech"] + SHOW:
        n = paths[p]["jobs"]
        if p != "all_tech" and n < min_jobs:
            print(f"{p}: {n} jobs, too few\n")
            continue
        rows = sorted(SKILLS, key=lambda s: -paths[p][s])
        cells = []
        for s in rows:
            share = 100 * paths[p][s] / n
            if share < 5:
                continue
            tag = "" if p == "all_tech" else label(share, base[s])
            cells.append(f"{s} {share:.0f}%{' ' + tag if tag else ''}")
        print(f"{p} ({n} jobs): " + ", ".join(cells) + "\n")

    ys = sorted(years)
    print("HN trend: % of all posts naming each skill")
    print(f"{'skill':<18}" + "".join(f"{y:>8}" for y in ys))
    for s in sorted(SKILLS, key=lambda s: -years[ys[-1]][s] / years[ys[-1]]["posts"]):
        print(f"{s:<18}" + "".join(f"{100 * years[y][s] / years[y]['posts']:>7.1f}%" for y in ys))


if __name__ == "__main__":
    main()
