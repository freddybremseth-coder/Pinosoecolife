import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("property catalogue preserves crawlable pagination, filter SEO and buying journey", () => {
  const page = readFileSync(new URL("../src/app/eiendommer/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const PAGE_SIZE = 12/);
  assert.match(page, /sorted\.slice\(offset, offset \+ PAGE_SIZE\)/);
  assert.match(page, /visible\.map\(\(property, index\)/);
  assert.match(page, /canonical = filtered \? "\/eiendommer" : canonicalPath\(page\)/);
  assert.match(page, /robots: \{ index: false, follow: true \}/);
  assert.match(page, /name="minPlot"/);
  assert.match(page, /listingHref\(raw,page\+1\)/);
  assert.match(page, /page > totalPages && !unavailable\) notFound\(\)/);
  assert.match(page, /<Link href="\/">Forside<\/Link>/);
  for (const type of ["CollectionPage", "BreadcrumbList", "ItemList"]) assert.ok(page.includes('"@type": "' + type + '"'));
  assert.match(page, /page === 1 && !isFiltered &&/);
  assert.match(page, /inventory\.filter\(property => !fallbackIds\.has\(property\.id\)\)/);
  for (const href of ["/kjopsprosessen#kontakt", "/kjopsprosessen", "/kjopsprosessen/kjope-hus-i-spania", "/kjopsprosessen/bygge-hus-i-spania", "/tomter", "/omrader", "/livet-i-innlandet", "/selvforsynt-liv", "/om-oss"]) {
    assert.ok(page.includes('href="' + href + '"'), "missing catalogue journey link " + href);
  }
  assert.doesNotMatch(page, /"@type": "FAQPage"/);
});
