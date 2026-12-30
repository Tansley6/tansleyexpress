// Forwards old Shopify addresses that Google still shows to the page that replaced them.
// Add a line to MOVED and run: node tools/build-old-addresses.mjs
// Only forward to a page about the same thing. Leave the rest to 404.html.
import fs from "node:fs";
import path from "node:path";
const SITE = "https://tansleyexpress.com";
const MOVED = {
  "/products/the-sounds-of-autumn-a-story-for-early-readers": "https://tansleytales.com/the-sounds-of-autumn",
  "/products/english-italian-bilingual-handwriting-workbook": "/products/il-mio-primo-libro-di-pregrafismo",
  "/collections/": "/#books",
  "/collections/all": "/#books",
  "/collections/featured": "/#books",
  "/pages/meet-tania": "/#about",
  "/pages/contact": "/#contact",
  "/pages/cookie-policy": "/privacy.html",
  "/policies/refund-policy": "/refunds.html",
};
for (const [from, to] of Object.entries(MOVED)) {
  const url = to.startsWith("/") ? SITE + to : to;
  const file = from.slice(1) + (from.endsWith("/") ? "index.html" : ".html");
  if (to.startsWith("/") && !to.startsWith("/#") && !fs.existsSync(to.slice(1)) && !fs.existsSync(to.slice(1) + ".html")) throw new Error("No page at " + to);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>This page has moved | Tansley Express</title>
<meta http-equiv="refresh" content="0; url=${url}">
<link rel="canonical" href="${url.split("#")[0]}">
</head>
<body><p>This page has moved. <a href="${url}">Go to the new page</a>.</p></body>
</html>
`);
}
console.log(`Built ${Object.keys(MOVED).length} forwarding pages.`);
