// Builds the book pages, the back to school page, the readable book list in index.html and the sitemap.
// Run it after changing the book list in index.html or tools/book-pages.json:   node tools/build-pages.mjs
// Prices and buy links always come from the book list in index.html, so there is one place to change them.
import fs from "node:fs";
const SITE = "https://tansleyexpress.com";
const root = new URL("../", import.meta.url);
const read = f => fs.readFileSync(new URL(f, root), "utf8");
const write = (f, s) => fs.writeFileSync(new URL(f, root), s);
let index = read("index.html");
const listCode = index.match(/const ALL_BOOKS = \[[\s\S]*?\n\];/)[0];
const cardCode = index.match(/function card\(b\)\{[\s\S]*?\n\}/)[0];
const { ALL_BOOKS, card } = new Function(`${listCode}
  const AMAZON_AVAILABLE = new Set(ALL_BOOKS.filter(b => b.amazon).map(b => b.title));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  ${cardCode}
  return { ALL_BOOKS, card };`)();
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const BOOKS = ALL_BOOKS.filter(b => !b.hide);

const PAGES = JSON.parse(read("tools/book-pages.json")).map(p => {
  const b = BOOKS.find(x => x.img === p.img);
  if (!b || !b.buy || !b.price) throw new Error("No buy link or price for " + p.name);
  if (b.page !== "/products/" + p.slug) throw new Error("page: in index.html does not match " + p.slug);
  if (!p.desc.includes(b.price)) throw new Error("Price in the description is out of date for " + p.name);
  return { ...p, key: p.key || p.slug, buy: b.buy, price: b.price, amazon: b.amazon, url: b.page };
});
const byKey = k => PAGES.find(p => p.key === k) || (() => { throw new Error("No page " + k); })();

function shell({ title, desc, path, image, ld, body, school }) {
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" type="image/png" href="/favicon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tansley Express">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/${image}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Lexend:wght@300;400;600&display=swap">
<link rel="stylesheet" href="/book-pages.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header>
  <div class="wrap bar">
    <a class="brand" href="/"><img src="/icon.webp" alt="" width="50" height="50">Tansley Express</a>
    <nav aria-label="Main">
      <ul>
        <li><a href="/#books">Bookshop</a></li>
        <li><a href="/back-to-school"${school ? ' aria-current="page"' : ""}>Back to school</a></li>
        <li><a href="https://tansleytales.com">Free stories</a></li>
        <li><a href="/#about">About</a></li>
        <li><a href="/#contact">Contact</a></li>
      </ul>
    </nav>
  </div>
</header>
<main id="main">
  <div class="wrap">
${body}
  </div>
</main>
<footer>
  <div class="wrap">
    <span>© 2026 Tansley Express. Created by Tania Jacobs.</span>
    <span><a href="https://tansleytales.com">Tansley Tales</a> · <a href="/refunds.html">Refund policy</a> · <a href="/privacy.html">Privacy</a></span>
  </div>
</footer>
</body>
</html>
`;
}
const product = p => ({
  "@type": "Product", name: p.name, description: p.desc, image: `${SITE}/${p.img}.webp`, url: SITE + p.url,
  brand: { "@type": "Brand", name: "Tansley Express" },
  offers: { "@type": "Offer", price: p.price.replace(/\D/g, ""), priceCurrency: "ZAR", availability: "https://schema.org/InStock", url: SITE + p.url }
});
const li = a => a.map(x => `        <li>${esc(x)}</li>`).join("\n");
const sideCard = (p, text) => `      <article class="card side"><a href="${p.url}" tabindex="-1" aria-hidden="true"><img src="/${p.img}.webp" alt="" loading="lazy"></a><div class="in"><h3><a href="${p.url}">${esc(p.name)}</a></h3><p>${esc(text || p.sub)}</p><div class="btns"><a class="btn" href="${esc(p.buy)}">Buy the PDF: ${esc(p.price)}</a></div></div></article>`;

fs.mkdirSync(new URL("products/", root), { recursive: true });
for (const p of PAGES) {
  write(`products/${p.slug}.html`, shell({
    title: `${p.seo} | Tansley Express`, desc: p.desc, path: p.url, image: `${p.img}.webp`,
    ld: { "@context": "https://schema.org", ...product(p) },
    body: `    <p class="crumb"><a href="/back-to-school">Back to school books</a></p>
    <div class="book">
      <img src="/${p.img}.webp" alt="Cover of ${esc(p.name)}">
      <div>
        <h1${p.lang !== "en" ? ` lang="${p.lang}"` : ""}>${esc(p.name)}</h1>
        <p class="sub">${esc(p.sub)}</p>
${p.intro.map(x => `        <p>${esc(x)}</p>`).join("\n")}
        <div class="buy">
          <div class="btns"><a class="btn" href="${esc(p.buy)}">Buy the PDF: ${esc(p.price)}</a>${p.amazon ? `<a class="btn secondary" href="${esc(p.amazon)}">Paperback on Amazon</a>` : ""}</div>
          <p>A ${p.pages}-page PDF to print at home. You buy it through Payhip, in rand. ${p.printNote ? esc(p.printNote) : 'To print on A4, choose "Fit to page".'}${p.amazonNote ? " " + esc(p.amazonNote) : ""}</p>
        </div>
      </div>
    </div>
    <section>
      <h2>What's inside</h2>
      <ul class="list">
${li(p.inside)}
      </ul>
    </section>
    <section>
      <h2>Look inside</h2>
      <div class="samples">
${p.samples.map((s, i) => `        <img src="/products/pictures/${p.img}-${i + 1}.webp" width="480" height="${p.sampleHeight || 621}" loading="lazy" alt="${esc(s[1])}">`).join("\n")}
      </div>
    </section>
    <section>
      <h2>Is this the right book?</h2>
      <div class="note"><p>${esc(p.good)}</p></div>
    </section>
    <section>
      <h2>You may also like</h2>
      <div class="cards">
${p.next.map(k => sideCard(byKey(k))).join("\n")}
      </div>
    </section>`
  }));
}

const tcf = byKey("trace-and-colour-fun"), mft = byKey("my-first-tracing-workbook");
write("back-to-school.html", shell({
  school: true, title: "Back to School Tracing Books for Grade R and Grade 1 | Tansley Express",
  desc: "Printable tracing and handwriting books for children starting Grade R or Grade 1 in South Africa. Pencil control, letters and numbers. PDFs at R99.",
  path: "/back-to-school", image: "trace-and-colour-fun.webp",
  ld: { "@context": "https://schema.org", "@type": "CollectionPage", name: "Back to school tracing and handwriting books", url: SITE + "/back-to-school",
    mainEntity: { "@type": "ItemList", itemListElement: PAGES.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + p.url, name: p.name })) } },
  body: `    <h1>Back to school tracing and handwriting books</h1>
    <p>Is your child starting Grade R or Grade 1? A few minutes with a pencil each day can help writing feel more familiar before the first week of school.</p>
    <p>I'm Tania, a teacher and a mum. I made these books for calm practice at home, one page at a time. They are PDFs, so you print only the pages you need.</p>
    <div class="note"><p>Public schools in South Africa open on Wednesday 13 January 2027.</p></div>
    <section>
      <h2>Which book should we start with?</h2>
      <div class="cards">
${sideCard(tcf, "Start here if your child is still getting used to holding a pencil. Lines, shapes and pictures to trace. No letters yet.")}
${sideCard(mft, "Start here if your child can follow a line and is ready for letters, numbers and writing their own name.")}
      </div>
    </section>
    <section>
      <h2>Ready for more practice?</h2>
      <div class="cards">
${sideCard(byKey("tracing-numbers-workbook"), "Every number from 0 to 100 to trace, count and write.")}
${sideCard(byKey("tracing-letters-workbook"), "Capital and lowercase letters, sight words and first sentences.")}
      </div>
    </section>
    <section>
      <h2>Books in two languages</h2>
      <p>Instructions in Spanish or Italian, with English words too.</p>
      <div class="cards">
${["traza", "empiezo-a-trazar", "traccia", "il-mio-primo-libro-di-pregrafismo"].map(k => sideCard(byKey(k))).join("\n")}
      </div>
    </section>
    <section>
      <h2>Help with homework</h2>
      <div class="cards">
${sideCard(byKey("tracker"), "For children who already have homework. One place for tasks, due dates and projects.")}
      </div>
    </section>
    <section>
      <h2>Small tips for calm practice</h2>
      <ul class="list">
        <li>One page is enough. Stop while it still feels good.</li>
        <li>Lines and shapes come before letters. There is no rush.</li>
        <li>Print a favourite page again if your child wants another go.</li>
        <li>Wobbly lines are fine. That is what practice is for.</li>
      </ul>
    </section>
    <section>
      <h2>More help for the new term</h2>
      <ul class="list">
        <li><a href="/spelling-app.html">Spell Ready</a> reads your child's weekly spelling words aloud. No stars, no scores, no pressure.</li>
        <li><a href="https://tansleytales.com">Tansley Tales</a> has free stories to read together, each with a dyslexia-friendly version.</li>
        <li><a href="/#books">The bookshop</a> has word searches and a reading journal too.</li>
      </ul>
    </section>`
}));

// Put the same book cards in the page itself, so tools that don't run scripts can read them.
const fill = (id, cls, books) => {
  const re = new RegExp(`(<div class="${cls}" id="${id}">)[\\s\\S]*?(</div><!-- end ${id} -->)`);
  if (!re.test(index)) throw new Error("Marker missing for " + id);
  index = index.replace(re, (m, a, z) => a + "\n" + books.map(b => card(b).replace(/\s*\n\s*/g, "")).join("\n") + "\n" + z);
};
fill("start-grid", "start-grid", BOOKS.filter(b => b.school));
fill("grid", "grid", BOOKS);
write("index.html", index);

const urls = ["/", "/back-to-school", ...PAGES.map(p => p.url), "/spelling-app.html", "/phonics-app.html", "/refunds.html", "/privacy.html"];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`Built ${PAGES.length} book pages, the back to school page, ${BOOKS.length} cards and the sitemap.`);
