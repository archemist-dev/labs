"""Career-path patterns shared by every source in this lab.

A text names a path when its pattern matches the lower-cased text with HTML
tags removed. Patterns are narrow on purpose: a job title or a clear phrase,
not a buzzword. Change a pattern here and every source recounts the same way.
"""

import html
import re

# One pattern per path, matched on lower-case text with tags removed.
# Kept narrow on purpose: a role title or a clear phrase, not a buzzword.
# Titles end on a word boundary, so "data engineering team" is not a data engineer post.
# Each path takes the ways its title is written (checked with title_variants.py, 2026-12-18):
# "AI native architect", "AI platform architect", "agentic AI software engineer", "staff data
# engineer", "director of engineering"; and with the title spellings found on AI-lab, AWS and Microsoft
# boards ("AI/ML Cloud Solution Architect", "Agent Deployment Engineer", "Deployed Architect"). Job-board titles also arrive reordered by
# ats_count.title_text ("Solutions Architect, AI/ML" also reads "ai solutions architect").
ENG = r"(software |backend |full[- ]?stack )?(engineers?|developers?)\b"
AIW = r"(ai|ml|ai/ml|gen ?ai|generative ai|llm|applied ai|ai[- ]native|agentic( ai)?|ai agents?|agents?)"
SW = r"(software|platform|data|infrastructure|product|ai|ml|machine learning|backend|frontend|mobile|security|forward deployed|cloud) "
# "systems" may follow only a seniority or stack word, not a domain word ("marketing systems software engineer").
SYS_PRE = (r"(?:(?<![a-z&] )|(?<=\bsenior )|(?<=\bsr\. )|(?<=\blead )|(?<=\bstaff )|(?<=\bprincipal )|(?<=\bjunior )"
           r"|(?<=\blinux )|(?<=\bcore )|(?<=\bc\+\+ )|(?<=\brust ))")
# Stack titles (added 2026-12-21, Javlon): a back-end language or framework before the role counts as backend
# ("Python Developer", "Java Engineer", ".NET Developer"); a front-end one counts as frontend ("React Developer").
# TypeScript and Kotlin are left out: they are written on both sides (Node back ends, Android apps).
STACK_BE = (r"(?<![\w.+#/-])(python|java|golang|go|asp\.net|\.net|c#|php|ruby on rails|ruby|rails|node(?:\.| )?js|node"
            r"|scala|elixir|django|spring boot|spring|laravel|symfony|rust)")  # Rust (2026-12-21, Javlon): also systems
STACK_FE = r"(?<![\w.+#/-])(?<!node )(react(?:\.?js)?|angular(?:js)?|vue(?:\.?js)?|svelte|javascript|js|next\.?js)"
MOBILE_PLATFORM = r"\b(mobile|android|ios|iphone|ipados|react native|flutter|swift|swiftui|xamarin|ionic)"
MOBILE_ROLE = (r"( (app|apps|application|platform|platforms|sdk|team|product|client|consumer|frontend|front-end|staff|senior"
               r"|software|mobile|sw|ios|android)){0,3} (engineers?|developers?|programmers?)\b")
PATHS = {
    "backend":        r"\bback[- ]?end (software |web )?(engineers?\b|developers?\b)|\bserver[- ]side " + ENG
                      + r"|" + STACK_BE + r"(?:/[\w.#+]+)? (back[- ]?end |software |web |api )?(engineers?|developers?|programmers?)\b",
    "frontend":       r"\bfront[- ]?end (software |web |ui )?(engineers?\b|developers?\b)|\bui " + ENG
                      + r"|\bweb (ui |front[- ]?end )?(engineers?|developers?)\b"  # "web developer" (added 2026-12-21, Javlon)
                      + r"|" + STACK_FE + r" (front[- ]?end |web |ui )?(engineers?|developers?)\b",
    # Mobile (added 2026-12-21, Javlon): Android, iOS and cross-platform app titles; up to three qualifier words between
    # the platform and the role ("iOS Platform Engineer", "Mobile Team Software Engineer", "macOS/iOS SW Engineer").
    "mobile":         MOBILE_PLATFORM + MOBILE_ROLE,
    "mobile_ios":     r"\b(ios|iphone|ipados|swift|swiftui)" + MOBILE_ROLE,          # context: iOS titles
    "mobile_android": r"\b(android|kotlin multiplatform)" + MOBILE_ROLE,             # context: Android titles
    # Data science (added 2026-12-21, Javlon, next to ML engineer): data, applied, ML and decision scientists.
    "data_science":   r"\bdata scien(tists?|ce engineers?)\b|\b(applied|machine learning|ml|decision) scientists?\b",
    "agent_engineer": r"\b(ai |multi-)?agents? (frameworks? |platform |infrastructure |systems? )?" + ENG
                      + r"|\bagentic (\w+ )?" + ENG + r"|\bagentops\b",
    "prompt_engineer": r"\bprompt engineers?\b",
    "ai_architect":   r"\b" + AIW + r" ((solutions?|software|platform|systems?|technical|enterprise|cloud|specialist"
                      r"|deployment|value|integration|ecosystem|security|data|applied) ){0,2}architects?\b",
    "ai_engineer":    r"\b(ai|llm|gen ?ai|generative ai|applied ai|ai/ml|ml/ai)( (product|applied|applications?"
                      r"|automation|enablement|solutions|full[- ]?stack))? " + ENG,
    "ml_engineer":    r"\b(machine learning|ml|nlp|computer vision) " + ENG,
    "fde":            r"\bforward[- ]deployed(?! (finance|investment|legal) engineer)|\bdeployed (software |infrastructure )?engineers?\b"
                      r"|\bdeployed architects?\b|\b(ai|agent|early access) deployment engineers?\b",
    "ai_security":    r"\b(ai|llm|ml|model|agents?|gen ?ai|generative ai) (security|red[- ]team)|\bai safety engineers?\b",
    "security":       r"\b(security|cyber ?security|appsec|application security|product security) engineers?\b",
    "ai_infra":       r"\b(ml|ai|machine learning) (platform|infrastructure|infra|systems) " + ENG
                      + r"|(?<!causal )\binference (\w+ )?" + ENG + r"|\bmlops\b|\bgpu (infrastructure|platform)",
    "architect":      r"\b(solutions?|software|cloud|enterprise|ai|data|platform|security|technical|integration"
                      r"|application|infrastructure|deployment|forward deployed|delivery|partner|systems?|it|web|database|devops"
                      r"|network) architects?\b",
    # Context (2026-12-21, Javlon): the two largest kinds inside "architect", counted on their own as well.
    "solutions_architect": r"\bsolutions? architects?\b",
    "software_architect": r"\b(software|applications?|systems?|technical|platform) architects?\b",
    "product_engineer": r"(?<!mobile )\bproduct (software )?engineers?\b",  # the title pitched as replacing frontend / full-stack; "mobile product engineer" is mobile
    "fullstack":      r"\bfull[- ]?stack (software |web )?(engineers?|developers?)\b",
    # General software engineer (added 2026-12-21, Javlon): full-stack titles, plus plain "Software Engineer /
    # Developer / SDE / SWE" titles that name no specialty. match() keeps the plain ones only when no specialty
    # path matched the same text (a job title; on HN, a post that names no specialty role).
    "swe":            r"\bfull[- ]?stack (software |web )?(engineers?|developers?)\b"
                      r"|\bsoftware (development )?(engineers?|developers?)\b(?! in test)|\bsde\b|\bswe\b",
    "context_engineer": r"\bcontext engineers?\b",            # named successor of prompt engineer
    "research_eng":   r"\bresearch engineers?\b",
    "staff":          r"\b(staff|principal|distinguished) ([\w.+/-]+ ){0,3}?(engineers?|developers?)\b",
    "eng_manager":    r"\bengineering manager|\bmanager,? (of )?(" + SW + r")?engineering\b"
                      r"|\b(software|application|systems?) (engineering|development) (manager|director)\b"
                      r"|\bhead of (" + SW + r")?engineering\b|\b(director|vp|vice president),? (of )?(" + SW + r")?engineering\b",
    "data_engineer":  r"\bdata (software |platform |pipeline )?engineers?\b|\bdata warehous\w* (engineers?|developers?)\b|\banalytics engineers?\b|\betl (developers?|engineers?)\b",
    "sre_platform":   r"\bsite reliability|\bsre\b|\bplatform (software )?engineers?\b|\bdevops engineers?\b"
                      r"|\binfrastructure (software )?engineers?\b|\bcloud (infrastructure |platform )?engineers?\b"
                      r"|\bdatabase reliability|\bdevops (developers?|architects?)\b",
    # Systems programming (added 2026-12-18): kernels, compilers, runtimes, database and storage engines,
    # low-level, low-latency and performance work, C++ / Rust / Zig roles. Not bare "systems engineer" (mostly IT,
    # GTM and aerospace), not "X systems software engineer" after a domain word ("marketing systems"), not
    # distributed systems (backend), not embedded / firmware (a hardware path). Checked on samples 2026-12-18.
    "systems":        SYS_PRE + r"\bsystems? (software |level )?(programmers?|developers?|software engineers?)\b"
                      r"|\b(linux |os |operating systems? )?kernel (software )?(engineers?|developers?|programmers?)\b"
                      r"|\b(compilers?|toolchain|runtime|virtual machine|jvm|javascript engine|browser engine|webassembly|wasm)"
                      r" (software )?(engineers?|developers?)\b"
                      r"|\b(low[- ]level|low[- ]latency|bare[- ]metal|hft) (\w+ )?(engineers?|developers?|programmers?)\b"
                      r"|\b(software|systems?|cloud|database|gpu|ml|model|kernel|runtime|compiler|training|inference|quant"
                      r"|javascript|browser|linux|storage|network) performance (software )?engineers?\b"
                      r"|" + SYS_PRE + r"performance (software )?engineers?\b"
                      r"|\b(database|storage|query|execution) (engine )?(internals|engine|kernel) (software )?(engineers?|developers?)\b"
                      r"|\bdatabase internals\b|\bstorage engine (engineers?|developers?|team)\b"
                      r"|\b(hypervisor|virtuali[sz]ation|networking|network stack|data ?plane|datapath) (engineering |software )?"
                      r"(engineers?|developers?)\b"
                      r"|\b(gpu|cuda) (kernels? |software |performance )?(engineers?|developers?)\b"
                      r"|(?<![\w+])(c\+\+|rust|zig) (software |systems? |core )?(engineers?|developers?|programmers?)\b",
    "solutions_eng":  r"\bsolutions? (systems )?engineers?\b|\bsales engineers?\b|\bcustomer engineers?\b|\bpre-?sales engineers?\b",
    # Context, not a path: does the post mention AI at all?
    "mentions_ai":    r"\b(llms?|gen ?ai|generative ai|ai agents?|agentic|rag)\b|\bai\b",
}
# Context, not a path: does a post name frontend OR product engineer? Shows how much of the frontend
# fall is the title moving to "product engineer" rather than the work going away.
PATHS["frontend_or_product"] = PATHS["frontend"] + "|" + PATHS["product_engineer"]
# Context (2026-12-21): product engineer jobs read like full-stack jobs with product ownership (skills.py: Python 45%,
# React 47%, product thinking 41%), so the frontend fall is compared with "full-stack or product engineer" too.
PATHS["fullstack_or_product"] = PATHS["fullstack"] + "|" + PATHS["product_engineer"]
COMPILED = {k: re.compile(v) for k, v in PATHS.items()}
TAG = re.compile(r"<[^>]+>")

def clean(text):
    return TAG.sub(" ", html.unescape(text)).lower()


# Paths that are a specialty: a plain "Software Engineer" next to one of them is that specialty, not general SWE.
# Seniority and management (staff, eng_manager) and context keys are not specialties.
NOT_SPECIALTY = {"staff", "eng_manager", "mentions_ai", "frontend_or_product", "fullstack_or_product", "fullstack", "swe",
                 "mobile_ios", "mobile_android", "solutions_architect", "software_architect"}
SPECIALTY = [k for k in PATHS if k not in NOT_SPECIALTY]


def match_clean(t):
    """The set of paths a cleaned (lower-case, tag-free) text names."""
    found = {k for k, rx in COMPILED.items() if rx.search(t)}
    if "swe" in found and "fullstack" not in found and any(k in found for k in SPECIALTY):
        found.discard("swe")
    return found


def match(text):
    """The set of paths a text names (text is raw: HTML or plain)."""
    return match_clean(clean(text))

