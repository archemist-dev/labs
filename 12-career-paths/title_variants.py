"""Check each path's pattern against the other ways a title can be written.

For every path a wide net (any title that could be that role: "AI native architect",
"Solution Architect, GenAI", "Deployment Strategist") is cast over every job title in
the job-board snapshot, in the view the article uses (boards not linked from HN).
Titles the net catches but the roles.py pattern misses are listed with their counts,
so each one can be judged by eye: a real variant goes into roles.py, the rest stay out.

    python3 title_variants.py            # missed titles per path, top 30
    python3 title_variants.py fde 100    # one path, top 100
"""

import re
import sys
from collections import Counter

from ats_count import is_tech, VIEWS, load, title_text
from roles import COMPILED

AI = r"(\bai\b|\bml\b|llm|gen ?ai|generative|machine learning|agentic|\bagents?\b|ai[- ]native|ai[- ]first|intelligence)"
NETS = {
    "ai_architect":    AI + r".*architect|architect.*" + AI,
    "architect":       r"architect",
    "fde":             r"forward|deployed|deployment (engineer|strategist|lead)|field (ai )?engineer"
                       r"|implementation engineer|embedded engineer",
    "agent_engineer":  r"\bagents?\b|agentic",
    "prompt_engineer": r"prompt",
    "ai_engineer":     AI + r".*(engineer|developer)|(engineer|developer).*" + AI,
    "ai_security":     r"(security|red[- ]team|safety|trust).*" + AI + "|" + AI + r".*(security|red[- ]team|safety)",
    "frontend":        r"front|\bui\b|web (developer|engineer)|react|javascript|typescript|angular|vue",
    "backend":         r"back|server|\bapi\b|java\b|golang|\bgo\b|python|node|\.net|ruby|php|scala|elixir|rust",
    "staff":           r"staff|principal|distinguished|fellow",
    "eng_manager":     r"manager|head of|director|\bvp\b|vice president",
    "data_engineer":   r"\bdata\b|analytics",
    "sre_platform":    r"reliability|\bsre\b|platform|devops|dev ops|infrastructure|\bcloud\b",
    "solutions_eng":   r"solution|sales|customer|pre-?sales|technical account",
    "ml_engineer":     r"machine learning|\bml\b|deep learning",
    "ai_infra":        r"inference|mlops|ml ?ops|gpu|training|serving|" + AI + r".*(platform|infra)",
    "research_eng":    r"research",
}
NET_RX = {k: re.compile(v) for k, v in NETS.items()}


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    top = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    _, boards = load()
    boards = [b for b in boards if VIEWS["no_hn"](b) and b["jobs"]]
    for path, net in NET_RX.items():
        if only and path != only:
            continue
        hit, missed, miss_cos = 0, Counter(), {}
        for b in boards:
            for j in b["jobs"]:
                text = title_text(j["title"])
                if not net.search(text):
                    continue
                if is_tech(text) and COMPILED[path].search(text):
                    hit += 1
                    continue
                key = re.sub(r"\s+", " ", j["title"].strip().lower())
                key = re.sub(r"\s*[-–—(|,]\s*(remote|hybrid|us|usa|uk|emea|apac|[a-z ]+, [a-z]{2})\)?$", "", key)
                tag = "" if is_tech(text) else " [not tech]"
                missed[key + tag] += 1
                miss_cos.setdefault(key + tag, set()).add(b["slug"])
        print(f"\n## {path}: pattern matches {hit:,} postings; net finds {sum(missed.values()):,} more "
              f"in {len(missed):,} distinct titles")
        for t, n in missed.most_common(top):
            print(f"{n:>5} {len(miss_cos[t]):>4} cos  {t}")


if __name__ == "__main__":
    main()
