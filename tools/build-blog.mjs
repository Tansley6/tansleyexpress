// Builds the parents' blog from tools/blog/posts.json and one text file per post.
// Run after build-pages.mjs:   node tools/build-pages.mjs && node tools/build-blog.mjs
// "signup" in posts.json stays false until Tania says yes to email sign-up. The box is a drawing only: it isn't connected to anything.
import fs from "node:fs";
const root = new URL("../", import.meta.url), SITE = "https://tansleyexpress.com", BASE = "/blogs/tansley-express-blogs/";
const read = f => fs.readFileSync(new URL(f, root), "utf8"), write = (f, s) => fs.writeFileSync(new URL(f, root), s);
const D = JSON.parse(read("tools/blog/posts.json"));
const signup = D.signup || process.argv.includes("--show-signup");
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const code = read("index.html").match(/const ALL_BOOKS = \[[\s\S]*?\n\];/)[0];
const BOOKS = new Function(code + "return ALL_BOOKS")();
const topic = id => D.topics.find(t => t.id === id);
const nice = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const posts = [...D.posts].sort((a, b) => b.date.localeCompare(a.date));
// Header and footer come from the back to school page, so the menus always match.
const base = read("back-to-school.html");
const header = base.match(/<header>[\s\S]*?<\/header>/)[0].replace(' aria-current="page"', "").replace(`<a href="${BASE}"`, `<a href="${BASE}" aria-current="page"`);
const footer = base.match(/<footer>[\s\S]*?<\/footer>/)[0];
if (!header.includes(BASE)) throw new Error("Menu link missing: run build-pages.mjs first");

const page = ({ title, desc, path, image, type, ld, body }) => `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" type="image/png" href="/favicon.png">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Tansley Express">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${image}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Lexend:wght@300;400;600&display=swap">
<link rel="stylesheet" href="/book-pages.css">
<link rel="stylesheet" href="/blog.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
${header}
<main id="main">
  <div class="wrap">
${body}
  </div>
</main>
${footer}
</body>
</html>
`;
const bookBox = b => {
  const k = BOOKS.find(x => x.img === b.img && !x.hide);
  if (!k || !(k.buy || k.amazon)) throw new Error("Featured book isn't on sale: " + b.img);
  const name = k.title.replace(/ \([^)]*\)$/, ""), more = k.page || k.buy || k.amazon;
  return `    <section class="week">
      <img src="/${k.img}.webp" alt="Cover of ${esc(name)}" loading="lazy">
      <div>
        <p class="tag">Book of the week</p>
        <h2>${esc(name)}</h2>
        <p>${esc(b.line)}</p>
        <a class="btn" href="${esc(more)}">See the book</a>
      </div>
    </section>`;
};
// "holdFree": true hides the free pages box until Tania has passed the pages.
// One free pack at a time: the newest one whose "from" date has come. Never promise more (Tania, 1 Jan 2027).
// To look ahead: node tools/build-blog.mjs --date=2027-02-07
const today = (process.argv.find(a => a.startsWith("--date=")) || "--date=" + new Date().toISOString().slice(0, 10)).slice(7);
const pack = D.packs.filter(k => k.from <= today).sort((a, b) => b.from.localeCompare(a.from))[0];
const bytes = fs.statSync(new URL(BASE.slice(1) + pack.file, root)).size, size = bytes < 1e6 ? Math.round(bytes / 1e3) + " KB" : Math.round(bytes / 1e6) + " MB";
const free = D.holdFree ? "" : signup ? `    <section class="free">
      <img src="${BASE}pictures/free-tracing-pages.webp" alt="Five tracing pages: lines, curves, bunnies, stars and a house." loading="lazy">
      <div>
        <h2>Five free tracing pages</h2>
        <p>Join my Sunday email and I'll send you five calm pages to print, one for each school day.</p>
        <form onsubmit="return false">
          <label for="em">Your email address</label>
          <input id="em" type="email" autocomplete="email">
          <label class="tick"><input type="checkbox"> Yes, Tania may email me parent tips and news about her books. I can stop at any time.</label>
          <button class="btn" type="submit">Send me the pages</button>
        </form>
        <p class="small">I will never share your address. <a href="/privacy.html">Privacy</a></p>
      </div>
    </section>` : `    <section class="free">
      <img src="${BASE}pictures/${pack.pic}" alt="${esc(pack.alt)}" loading="lazy">
      <div>
        <h2>${esc(pack.title)}</h2>
        <p>${esc(pack.text)}</p>
        <a class="btn" href="${BASE}${pack.file}">Open the free pages</a>
        <p class="small">A PDF for A4 paper, ${size}. No sign-up needed.</p>
      </div>
    </section>`;

for (const p of posts) {
  const url = BASE + p.slug;
  write(url.slice(1) + ".html", page({
    title: `${p.seo} | Tansley Express`, desc: p.desc, path: url, image: `${BASE}pictures/${p.pic}`, type: "article",
    ld: { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.desc, datePublished: p.date, image: `${SITE}${BASE}pictures/${p.pic}`, inLanguage: "en-GB",
      author: { "@type": "Person", name: "Tania Jacobs", jobTitle: "Teacher and author", url: SITE + "/#about" }, publisher: { "@type": "Organization", name: "Tansley Express", url: SITE }, mainEntityOfPage: SITE + url },
    body: `    <p class="crumb"><a href="${BASE}">For parents</a></p>
    <article class="post">
      <p class="tag">${esc(topic(p.topic).name)}</p>
      <h1>${esc(p.title)}</h1>
      <div class="by"><img src="/tania-jacobs-profile.webp" alt="" width="56" height="56"><p>By Tania Jacobs, teacher and mum<br>${nice(p.date)} · ${p.minutes} minute read</p></div>
      <figure><img src="${BASE}pictures/${p.pic}" width="1200" height="900" alt="${esc(p.alt)}"><figcaption>Picture made with AI.</figcaption></figure>
      <div class="note"><p><strong>The short version.</strong> ${esc(p.summary)}</p></div>
${read(`tools/blog/${p.slug}.html`).trim()}
      <div class="try"><h2>Try this today</h2><ol>${p.try.map(t => `<li>${esc(t)}</li>`).join("")}</ol></div>
      <p class="small">This is our story, not medical advice. If you are worried about your child, speak to their teacher or your doctor.</p>
    </article>
${bookBox(p.book)}
${free}`
  }));
}
const [first, ...rest] = posts;
write(BASE.slice(1) + "index.html", page({
  title: "For Parents: Calm Help With Writing, Homework and Reading | Tansley Express",
  desc: "Honest tips from a teacher and mum: handwriting, homework, reading, dyslexia and big feelings. One new post a week.",
  path: BASE, image: `${BASE}pictures/${first.pic}`, type: "website",
  ld: { "@context": "https://schema.org", "@type": "Blog", name: "Tansley Express: for parents", url: SITE + BASE, inLanguage: "en-GB", blogPost: posts.map(p => ({ "@type": "BlogPosting", headline: p.title, url: SITE + BASE + p.slug, datePublished: p.date })) },
  body: `    <h1>For parents</h1>
    <p class="lead">I'm Tania, a teacher and a mum to a child who learns differently. Every Sunday I share one thing that has helped, at home or in my classroom.</p>
    <article class="latest">
      <a href="${BASE}${first.slug}" tabindex="-1" aria-hidden="true"><img src="${BASE}pictures/${first.pic}" width="1200" height="900" alt=""></a>
      <div>
        <p class="tag">New this week · ${esc(topic(first.topic).name)}</p>
        <h2><a href="${BASE}${first.slug}">${esc(first.title)}</a></h2>
        <p>${esc(first.summary)}</p>
        <a class="btn" href="${BASE}${first.slug}">Read the post</a>
      </div>
    </article>
${bookBox(first.book)}
${free}
    <section>
      <h2>What would help today?</h2>
      <div class="topics">
${D.topics.map(t => {
  const live = posts.filter(p => p.topic === t.id), soon = D.coming.filter(p => p.topic === t.id);
  if (!live.length && !soon.length) return ""; // a topic shows once it has something in it
  return `        <div class="topic ${t.id}"><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p><ul>${live.map(p => `<li><a href="${BASE}${p.slug}">${esc(p.title)}</a></li>`).join("")}${soon.map(p => `<li>Coming soon: ${esc(p.title)}</li>`).join("")}</ul></div>`;
}).filter(Boolean).join("\n")}
      </div>
    </section>`
}));
let map = read("sitemap.xml").split("\n").filter(l => !l.includes("/blogs/")).join("\n");
write("sitemap.xml", map.replace("</urlset>", [BASE, ...posts.map(p => BASE + p.slug)].map(u => `  <url><loc>${SITE}${u}</loc></url>\n`).join("") + "</urlset>"));
console.log(`Built ${posts.length} post(s). Email sign-up ${signup ? "SHOWN (preview only, don't commit)" : "off"}.`);
