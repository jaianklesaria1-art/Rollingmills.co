"""Builds the demo Journal (blog): journal.html + one page per article in journal/*.md.
Articles use the same front matter as the live site's journal (title, description, date, image, image_alt, keyword)
plus optional faq lines ("Q: ... | A: ..."). Run: python build-journal.py"""
import re, json, html
from pathlib import Path

ROOT = Path(__file__).parent
SITE = "https://rollingmills.co/"  # live domain, used only for canonical / schema URLs
MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

# planned articles from the SEO plan (06-seo-and-google/2026-12-07-seo-aeo-plan.md), shown as "coming soon", never linked
PLANNED = [
    ("Craft beer in Mumbai: a guide to the city's breweries and taprooms", "Guide"),
    ("Things to do at Fun Republic Mall, Andheri West", "Local"),
    ("Taproom vs microbrewery: what's the difference?", "Beer 101"),
    ("What to eat with every Rolling Mills beer", "Food pairing"),
]

def esc(s): return html.escape(s, quote=True)
def fdate(d): y, m, dd = map(int, d.split("-")); return f"{dd} {MON[m-1]} {y}"

def inline(t):
    t = esc(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\*(.+?)\*", r"<em>\1</em>", t)
    t = re.sub(r"\[(.+?)\]\((.+?)\)", lambda m: f'<a href="{m.group(2)}">{m.group(1)}</a>', t)
    return t

def md(body):
    out, lst = [], False
    for block in re.split(r"\n\s*\n", body.strip()):
        lines = block.strip().split("\n")
        if all(l.startswith("- ") for l in lines):
            out.append("<ul>" + "".join(f"<li>{inline(l[2:])}</li>" for l in lines) + "</ul>"); continue
        b = block.strip()
        m = re.match(r'!\[(.*?)\]\((.*?)(?: "(.*?)")?\)$', b)
        if m:
            cap = f"<figcaption>{esc(m.group(3))}</figcaption>" if m.group(3) else ""
            out.append(f'<figure class="ja-fig"><img src="{m.group(2)}" alt="{esc(m.group(1))}" loading="lazy">{cap}</figure>'); continue
        if b.startswith("## "):
            h = b[3:]; out.append(f'<h2 id="{re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-")}">{inline(h)}</h2>'); continue
        out.append(f"<p>{inline(' '.join(lines))}</p>")
    return "\n".join(out)

def read(f):
    raw = f.read_text(encoding="utf-8")
    _, fm, body = raw.split("---", 2)
    meta, faq = {}, []
    for line in fm.strip().split("\n"):
        k, v = line.split(":", 1)
        if k.strip() == "faq": q, a = v.split("| A:"); faq.append((q.replace("Q:", "").strip(), a.strip()))
        else: meta[k.strip()] = v.strip()
    meta.update(slug=f.stem, body=body, faq=faq, out=f"journal-{f.stem}.html")
    words = len(re.sub(r"<[^>]+>", " ", body).split()); meta["mins"] = max(1, round(words / 200))
    return meta

def shell(title, desc, canonical, body, schema, extra_head=""):
    return f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<script src="js/age-gate.js?v=1"></script>
<script src="js/analytics.js?v=2" defer></script>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}{canonical}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}{canonical}">
<meta property="og:site_name" content="Rolling Mills Taphouse">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
{extra_head or '<meta property="og:type" content="website">\n<meta property="og:image" content="' + SITE + 'img/og-rolling-mills.jpg">\n'}<link rel="icon" href="img/logo-red.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Titan+One&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Sedgwick+Ave+Display&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css?v=J">
<link rel="stylesheet" href="css/liked-dark.css?v=J">
<link rel="stylesheet" href="css/journal.css?v=J">
<link rel="stylesheet" href="css/tear-footer.css?v=J">
<link rel="stylesheet" href="css/nav.css?v=J">
<link rel="stylesheet" href="css/mobile.css?v=18J">
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>
</head>
<body class="dk jr">
<div class="ticker" aria-hidden="true"><div class="ticker-track" id="tick"></div></div>
<div class="wrap">
  <header class="nx nx-page">
    <a class="nx-logo" href="index.html" aria-label="Rolling Mills, home"><img src="img/logo-white.png" alt="Rolling Mills"></a>
    <span class="nx-status"><i aria-hidden="true"></i><b>Open daily</b><span>12 PM – 1:30 AM</span></span>
    <nav class="nx-links" aria-label="Main">
      <a href="index.html#about"><span class="nx-roll" data-alt="About"><span>About</span></span></a>
      <a href="menu.html"><span class="nx-roll" data-alt="Menu"><span>Menu</span></span></a>
      <a href="journal.html" aria-current="page"><span class="nx-roll" data-alt="Journal"><span>Journal</span></span></a>
    </nav>
    <a class="nx-book" href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener"><span class="nx-roll" data-alt="Book a table"><span>Book a table</span></span><i aria-hidden="true">→</i></a>
  </header>
{body}
</div>
<footer class="tpf" data-tpf aria-label="Site footer"></footer>
<div class="mbar">
  <a href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener" style="background:var(--lime)">Book a table</a>
  <a href="index.html#loud" style="background:var(--ink);color:var(--paper)">Events</a>
  <a href="menu.html" style="background:var(--red);color:#fff">Menu</a>
</div>
<script src="js/menu-data.js?v=J"></script>
<script src="js/tear-footer.js?v=live2"></script>
<script src="js/common.js?v=live1"></script>
<script src="js/nav.js?v=J"></script>
</body>
</html>
"""

def card(m):
    return f"""<a class="jc" href="{m['out']}">
      <span class="jc-img"><img src="{m['image']}" alt="{esc(m['image_alt'])}" loading="lazy"></span>
      <span class="jc-meta"><span class="jc-tag">Story</span><span>{fdate(m['date'])} · {m['mins']} min read</span></span>
      <span class="jc-t">{esc(m['title'])}</span>
      <span class="jc-d">{esc(m['description'])}</span>
      <span class="jc-go">Read the story →</span>
    </a>"""

def soon(t, tag):
    return f"""<div class="jc jc-soon" aria-label="Coming soon: {esc(t)}">
      <span class="jc-meta"><span class="jc-tag">{esc(tag)}</span><span>Coming soon</span></span>
      <span class="jc-t">{esc(t)}</span>
    </div>"""

posts = sorted((read(f) for f in (ROOT / "journal").glob("*.md")), key=lambda m: m["date"], reverse=True)

for m in posts:
    faq_html = ""
    if m["faq"]:
        faq_html = '<section class="ja-faq"><h2>Quick answers</h2>' + "".join(
            f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q, a in m["faq"]) + "</section>"
    toc = "".join(f'<li><a href="#{re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-")}">{esc(h)}</a></li>' for h in re.findall(r"^## (.+)$", m["body"], re.M))
    body = f"""
  <nav class="jr-crumb" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="journal.html">Journal</a> / <span>Story</span></nav>
  <article class="ja">
    <header class="ja-head">
      <p class="jc-meta"><span class="jc-tag">Story</span><span>{fdate(m['date'])} · {m['mins']} min read</span></p>
      <h1>{esc(m['title'])}</h1>
      <p class="ja-lead">{esc(m['description'])}</p>
    </header>
    <figure class="ja-hero"><img src="{m['image']}" alt="{esc(m['image_alt'])}"></figure>
    <div class="ja-grid">
      <aside class="ja-toc"><p>In this story</p><ol>{toc}</ol></aside>
      <div class="ja-body">
{md(m['body'])}
{faq_html}
        <div class="ja-cta"><b>Taste the result</b><p>Every beer from that copper mill is poured fresh at the taphouse on Level 3, Fun Republic.</p>
          <div><a class="pill p-lime" href="https://www.district.in/dining/mumbai/rolling-mills-taphouse-veera-desai-area" target="_blank" rel="noopener">Book a table</a><a class="pill p-pink" href="menu.html">See the menu</a></div></div>
      </div>
    </div>
  </article>"""
    schema = {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": m["title"], "description": m["description"], "datePublished": m["date"], "image": SITE + m["image"],
         "author": {"@type": "Organization", "name": "Rolling Mills Brewery"}, "publisher": {"@type": "Organization", "name": "Rolling Mills Brewery"},
         "mainEntityOfPage": SITE + m["out"], "keywords": m.get("keyword", "")},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
            {"@type": "ListItem", "position": 2, "name": "Journal", "item": SITE + "journal.html"},
            {"@type": "ListItem", "position": 3, "name": m["title"], "item": SITE + m["out"]}]}]}
    if m["faq"]:
        schema["@graph"].append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in m["faq"]]})
    (ROOT / m["out"]).write_text(shell(f"{m['title']} | Rolling Mills Journal", m["description"], m["out"], body, schema,
        '<meta property="og:type" content="article">\n<meta property="og:image" content="' + SITE + m["image"] + '">\n'), encoding="utf-8")

JDESC = "Stories from Rolling Mills Brewery and Taphouse in Mumbai: how the beer is made, the copper mill it is brewed in, and what's happening at Fun Republic."
idx = f"""
  <section class="jr-top">
    <div class="stk">
      <div class="row"><b class="r1 pop" style="background:var(--pink);color:var(--deep)">The</b></div>
      <div class="row" style="margin-left:46px"><b class="r2 pop" style="background:var(--lime);color:var(--deep)">Journal</b></div>
    </div>
    <p class="bk-lead">Stories from the brewery and the taphouse: how our beer is made, where it comes from, and what's on in Andheri West.</p>
  </section>
  <h1 class="sr">Rolling Mills Journal</h1>
  <div class="jr-grid">
    {''.join(card(m) for m in posts)}
    {''.join(soon(t, tag) for t, tag in PLANNED)}
  </div>"""
schema = {"@context": "https://schema.org", "@type": "Blog", "name": "Rolling Mills Journal", "url": SITE + "journal.html", "description": JDESC,
          "blogPost": [{"@type": "BlogPosting", "headline": m["title"], "url": SITE + m["out"], "datePublished": m["date"]} for m in posts]}
(ROOT / "journal.html").write_text(shell("Journal: Stories from the Brewery | Rolling Mills", JDESC, "journal.html", idx, schema), encoding="utf-8")

# home page section snippet (between the markers in index.html)
home = f"""<!--JOURNAL-->
  <section id="journal" class="hj">
    <div class="hj-head"><h2 class="fnd-h rise">From the journal</h2><a class="hj-all" href="journal.html">All stories →</a></div>
    <div class="jr-grid hj-grid">
      {''.join(card(m) for m in posts[:1])}
      {''.join(soon(t, tag) for t, tag in PLANNED[:2])}
    </div>
  </section>
  <!--/JOURNAL-->"""
p = ROOT / "index.html"; s = p.read_text(encoding="utf-8")
s = re.sub(r"<!--JOURNAL-->.*?<!--/JOURNAL-->", lambda _: home, s, flags=re.S)
p.write_text(s, encoding="utf-8")
print("built", len(posts), "posts + journal.html; home section", "updated" if "<!--JOURNAL-->" in s else "MARKER MISSING")
