import test from "node:test";
import assert from "node:assert/strict";
import { categories, featured } from "../src/featured.js";
import { createCatalog, parseHub, details } from "../src/catalog.js";
import { search, findActivities } from "../src/discover.js";
import { readSite, link } from "../src/http.js";

const script = value => '<script type="application/ld+json">' + JSON.stringify(value) + '</script>';
const hub = (...items) => script({ "@graph": [{ "@type": "ItemList", itemListElement: items }] });
const oud = { name: "Play an Oud Online Free in 3D", url: link("virtual-oud.php") };
const offline = async () => { throw new Error("offline"); };
const fallback = createCatalog({ read: offline });

test("mixed lists, malformed JSON, duplicate links and unsafe URLs", () => {
  const html = '<script type="application/ld+json">broken</script>' + hub(
    { item: oud }, { ...oud, url: oud.url + "?og_preview=1" },
    { ...oud, url: "/music.php" }, { ...oud, url: "/blogs.php?slug=test" },
    { ...oud, url: "https://example.org/other.php" }, { ...oud, url: "https://gemsmakers.com.example.org/x.php" },
    { ...oud, url: "//example.org/foo.php" }, { ...oud, url: "/../anything.php" },
    { ...oud, url: "/api/v1/calculate.php" }, { ...oud, url: "/%2e%2e/other.php" },
    { name: "A &amp; B", url: "/a-and-b/" },
  ) + script([{ "@type": "ItemList", itemListElement: [{ item: { ...oud, description: "Pluck it" } }] }]);
  const results = parseHub(html, "music");
  assert.deepEqual(results.map(r => r.url), [oud.url, link("a-and-b/")]);
  assert.equal(results[0].description, "Pluck it");
  assert.equal(results[1].title, "A & B");
});

test("requests reject redirects, non-OK responses and excess decoded bytes", async () => {
  const fetchImpl = async (url, config) => {
    assert.equal(url.origin, "https://gemsmakers.com");
    assert.equal(config.redirect, "error");
    assert.ok(config.signal instanceof AbortSignal);
    return new Response("12345");
  };
  assert.equal(await readSite("music.php", { fetchImpl }), "12345");
  await assert.rejects(readSite("music.php", { fetchImpl, maxBytes: 4 }), /too large/);
  await assert.rejects(readSite("music.php", { fetchImpl: async () => new Response(null, { status: 503 }) }), /503/);
});

test("parallel requests share a single refresh, stale data survives an outage and recovers", async () => {
  let time = 0, reads = 0;
  const catalog = createCatalog({ now: () => time, ttl: 100, read: async () => {
    reads++;
    if (reads === 2) throw new Error("network unavailable");
    return hub({ name: "Test", url: "/edition-" + reads + ".php" });
  } });
  const [a, b] = await Promise.all([catalog("music"), catalog("music")]);
  assert.deepEqual(a, b);
  await catalog("music");
  assert.equal(reads, 1);
  time += 101;
  const stale = await catalog("music");
  assert.equal(stale.sources[0].source, "stale");
  assert.equal(stale.sources[0].checked_at, a.sources[0].checked_at);
  assert.deepEqual(stale.items, a.items);
  time += 101;
  assert.equal((await catalog("music")).items[0].path, "edition-3.php");
});

test("failed hubs fall back independently to labeled in-package picks", async () => {
  const partial = createCatalog({ read: async path => path === "music.php" ? hub(oud) : "" });
  const { sources } = await partial();
  assert.equal(sources[0].source, "live");
  assert.equal(sources.filter(s => s.source === "featured").length, 5);
  assert.ok(sources.every(s => s.count > 0));
  await assert.rejects(partial("not-a-hub"), /Unknown category/);
});

test("arcade data enriches real games without injecting links, HTML or utilities", async () => {
  const games = [
    { url: link("game.php"), controls: "Touch", embedCode: "<iframe>" },
    { url: link("unexpected.php"), controls: "Mouse" },
  ];
  const catalog = createCatalog({ read: async path => path.startsWith("arcade")
    ? JSON.stringify({ games }) : hub({ name: "Sky", url: "/game.php" }, { name: "Settings", url: "/fpssettingsoptimizer.php" }) });
  const data = await catalog("games");
  const { results } = search(data, {});
  assert.equal(results.length, 1);
  assert.equal(results[0].controls, "Touch");
  assert.equal(results[0].embedCode, undefined);
  assert.equal(search(data, { include_utilities: true }).results[1].kind, "utility");
  const broken = createCatalog({ read: async p => p.startsWith("arcade") ? "no JSON" : hub({ name: "Sky", url: "/game.php" }) });
  assert.equal((await broken("games")).sources[0].source, "live");
});

test("whole words and coverage keep oud separate from clouds and other 3D pages", async () => {
  const catalog = createCatalog({ read: async () => hub(oud, { name: "3D cloud", url: "/cloud.php" }) });
  const data = await catalog("music");
  for (const query of ["oud", "play a 3D oud", "OUD!"]) {
    assert.deepEqual(search(data, { query }).results.map(x => x.url), [oud.url]);
  }
  for (const query of ["unicorn", "3D saxophone", "???"]) assert.equal(search(data, { query }).total, 0);
});

test("browse interleaves all six hubs, paginates consistently and deduplicates", async () => {
  const data = await fallback();
  const first = search(data, {});
  assert.deepEqual(first.results.map(item => item.category), categories);
  const second = search(data, { offset: first.next_offset, limit: 20 });
  const last = search(data, { offset: second.next_offset });
  assert.equal(last.next_offset, null);
  assert.equal(new Set([...first.results, ...second.results, ...last.results].map(x => x.url)).size, featured.size);
  assert.equal(search({ ...data, items: [...data.items, ...data.items] }, {}).total, featured.size);
});

test("six categories and cross-category requests have useful first hits", async () => {
  const data = await fallback();
  for (const [query, path] of [
    ["play me an ancient instrument", "jiahu-9000yr-crane-bone-flute-lab.php"],
    ["an Arabic lute", "virtual-oud.php"],
    ["a space game", "ringrush.php"],
    ["play a dolphin game", "oceanjourney.php"],
    ["how do black holes work", "how-black-holes-work/"],
    ["a handbag to fit my things", "handbag-size-fit-3d/"],
    ["can i hear a pulsar", "pulsarstarsounds.php"],
    ["how do ships float", "how-do-ships-float/"],
    ["can I hear a spinning star", "pulsarstarsounds.php"],
    ["Viking navigation lab", "viking-uunartoq-calcite-sunstone-compass-lab.php"],
  ]) assert.equal(search(data, { query }).results[0]?.url, link(path), query);
});

test("each curated pairing connects two distinct hubs with direct links and a question", () => {
  const { results } = findActivities();
  assert.deepEqual(new Set(results.flatMap(a => a.steps.map(s => s.category))), new Set(categories));
  assert.equal(new Set(results.map(r => r.lesson_url)).size, 15);
  const worksheets = results.filter(r => r.worksheet_url);
  assert.equal(worksheets.length, 1);
  assert.equal(worksheets[0].lesson_url, link("classroom/#music-space"));
  for (const { steps, question } of results) {
    assert.notEqual(steps[0].category, steps[1].category);
    assert.ok(steps.every(s => s.try_it && s.url.startsWith("https://gemsmakers.com/")));
    assert.ok(question.endsWith("?"));
  }
  for (const category of categories) {
    for (const other of categories.filter(c => c !== category)) {
      assert.equal(findActivities({ category, with_category: other }).results.length, 1, category + " + " + other);
    }
  }
});

test("details only read known paths and bound remote metadata", async () => {
  const calls = [];
  const read = async p => {
    calls.push(p);
    return script({ "@graph": [
      { "@type": "WebApplication", description: "Play", featureList: Array.from({ length: 15 }, (_, i) => "Choice " + i) },
      { "@type": "HowTo", step: [{ text: "Tap" }] },
      { "@type": "FAQPage", mainEntity: [{ name: "Mobile?", acceptedAnswer: { text: "Yes" } }] },
    ] });
  };
  for (const url of [oud.url + "?embed=1", link("unlisted.php"), "https://example.org/test.php"]) {
    await assert.rejects(details(fallback, read, url), /exact GemsMakers URL/);
  }
  assert.equal(calls.length, 0);
  const result = await details(fallback, read, oud.url);
  assert.deepEqual(calls, ["virtual-oud.php"]);
  assert.equal(result.features.length, 6);
  assert.equal(result.faq[0].answer, "Yes");
  assert.deepEqual(result.how_to, ["Tap"]);
  assert.equal((await details(fallback, offline, oud.url)).page_status, "unavailable");
});
