# -*- coding: utf-8 -*-
# Склейка модульного Tensoria в один самодостаточный HTML (для Lovable/импорта).
# База — русская версия (ru/index.html): в бандле и лендинг, и приложение.
# Порядок файлов выводится из статических import'ов (зависимости раньше зависимых), а не
# хранится списком — новые файлы контента попадают в бандл автоматически.
import re, pathlib, sys

ROOT = pathlib.Path(r"D:\tensoria")
SRC = ROOT / "src"
CSS_ORDER = ["tokens.css", "base.css", "components.css", "views.css", "labs.css", "animations.css"]

files = sorted(p.relative_to(SRC).as_posix() for p in SRC.rglob("*.js"))
IMP = re.compile(r'^\s*import\s+[^;]*?\sfrom\s+["\'](\.{1,2}/[^"\']+)', re.M)

def resolve(f, spec):
    return (SRC / f).parent.joinpath(spec.split("?")[0]).resolve().relative_to(SRC.resolve()).as_posix()

deps = {f: sorted({resolve(f, s) for s in IMP.findall((SRC / f).read_text(encoding="utf-8"))}) for f in files}
for f, ds in deps.items():
    for d in ds:
        if d not in deps:
            sys.exit(f"unresolved import {d} in {f}")

order, seen, stack = [], set(), []
def visit(f):
    if f in seen or f in stack: return          # цикл импортов: порядок внутри цикла как в sorted(files)
    stack.append(f)
    for d in deps[f]: visit(d)
    stack.pop(); seen.add(f); order.append(f)
for f in files: visit(f)
assert len(order) == len(files)

def strip_js(src: str) -> str:
    out = []
    for line in src.splitlines():
        if re.match(r"^\s*import\s+[^;]*?\sfrom\s+[\"']", line):
            continue
        if re.match(r"^export\s*\{", line.strip()):
            continue
        line = re.sub(r"^export\s+(let|const|var|function|async\s+function|class)\b", r"\1", line)
        if re.match(r"^export\b", line):
            sys.exit("unsupported export form: " + line[:60])
        out.append(line)
    return "\n".join(out)

parts = ["// ==== " + p + " ====\n" + strip_js((SRC / p).read_text(encoding="utf-8")) for p in order]

# в одном классическом <script> все верхнеуровневые имена обязаны быть уникальными
names = {}
for p, text in zip(order, parts):
    for m in re.finditer(r"^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)", text, re.M):
        if m.group(1) in names:
            sys.exit(f"duplicate top-level name {m.group(1)}: {names[m.group(1)]} and {p}")
        names[m.group(1)] = p

css = [(SRC / "styles" / p).read_text(encoding="utf-8") for p in CSS_ORDER]

html = (ROOT / "ru" / "index.html").read_text(encoding="utf-8")
style_block = "<style>\n" + "\n".join(css) + "\n</style>"
script_block = "<script>\n\"use strict\";\nwindow.TENSORIA_LANG = \"ru\";\n" + "\n".join(parts) + "\n</script>"
html = re.sub(r"<link rel=\"stylesheet\"[^>]*>\s*(?=\n)", "", html)
html = html.replace("</head>", style_block + "\n</head>")
html, n = re.subn(r"<script type=\"module\" src=\"[^\"]*main\.js[^\"]*\"></script>", lambda m: script_block, html)
if n != 1:
    sys.exit("main.js script tag not found in ru/index.html")

out = ROOT / "tensoria-bundle.html"
out.write_text(html, encoding="utf-8")
print("OK:", out, out.stat().st_size, "bytes,", len(order), "js files")
print("order:", " > ".join(order))
