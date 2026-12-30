import { categories, featured, hubs } from "./featured.js";
import { link, readSite } from "./http.js";

const hubPaths = new Set(Object.values(hubs));
const utilities = new Set(["fpssettingsoptimizer.php", "aimsensitivityconverter.php"]);

// Only expose canonical GemsMakers app paths. Hub indexes sometimes include
// blog links, query-only previews and duplicate entries from several lists.
function appPath(url) {
  if (typeof url !== "string") return null;
  const match = /^(?:https:\/\/gemsmakers\.com)?\/([a-zA-Z0-9_-]{1,180}(?:\.php|\/))(?:[?#].*)?$/.exec(url);
  if (!match || hubPaths.has(match[1]) || match[1] === "blogs.php") return null;
  return match[1];
}

const clean = (value, limit = 200) => typeof value === "string"
  ? value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"').replace(/\s+/g, " ").trim().slice(0, limit)
  : "";

function entry(path, title, category) {
  const pick = featured.get(path);
  return {
    path, category, title: pick?.title ?? title, url: link(path),
    ...(pick && { try_it: pick.try_it, keywords: pick.keywords + " " + title }),
    ...(category === "games" && { kind: utilities.has(path) ? "utility" : "game" }),
  };
}

// Each public hub publishes its full directory as Schema.org ItemList data.
// Extract JSON only. No page scripts, raw markup or embed code are executed.
function* metadata(html) {
  const blocks = /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi;
  for (const [, json] of html.matchAll(blocks)) {
    let data;
    try { data = JSON.parse(json); } catch { continue; }
    const nodes = Array.isArray(data) ? data : [data];
    for (const node of nodes) {
      const graph = Array.isArray(node?.["@graph"]) ? node["@graph"] : [node];
      yield* graph;
    }
  }
}

export function parseHub(html, category) {
  const found = new Map();
  for (const list of metadata(html)) {
    if (list?.["@type"] !== "ItemList" || !Array.isArray(list.itemListElement)) continue;
    for (const record of list.itemListElement) {
      const item = record?.item ?? record;
      const path = appPath(item?.url ?? record?.url);
      const title = clean(item?.name ?? record?.name);
      if (!path || !title) continue;
      if (!found.has(path)) found.set(path, entry(path, title, category));
      const description = clean(item?.description, 300);
      if (description) found.get(path).description = description;
    }
  }
  if (!found.size) throw new Error("No directory entries");
  return [...found.values()];
}

// The arcade feed covers only a subset of games, so it supplements the hub.
function addControls(items, feed) {
  const games = JSON.parse(feed).games;
  if (!Array.isArray(games)) return;
  const byPath = new Map(items.map(item => [item.path, item]));
  for (const game of games) {
    const item = byPath.get(appPath(game?.url));
    if (item?.kind !== "game") continue;
    for (const key of ["controls", "genre", "description"]) {
      const value = clean(game[key], 300);
      if (value) item[key] = value;
    }
  }
}

export function createCatalog({ read = readSite, now = Date.now, ttl = 15 * 60_000 } = {}) {
  const cache = new Map();
  const pending = new Map();

  async function load(category, previous) {
    try {
      const [html, feed] = await Promise.all([
        read(hubs[category]),
        category === "games" ? read("arcade-feed.json.php").catch(() => null) : null,
      ]);
      const items = parseHub(html, category);
      if (feed) {
        try { addControls(items, feed); } catch { /* optional metadata */ }
      }
      return { items, source: "live", checkedAt: new Date(now()).toISOString() };
    } catch {
      if (previous && previous.source !== "featured") return { ...previous, source: "stale" };
      const items = [...featured.values()].filter(p => p.category === category)
        .map(p => entry(p.path, p.title, category));
      return { items, source: "featured", checkedAt: null };
    }
  }

  function get(category) {
    const current = cache.get(category);
    if (current?.expires > now()) return current;
    if (!pending.has(category)) {
      const request = load(category, current).then(result => {
        const age = result.source === "live" ? ttl : Math.min(ttl, 30_000);
        cache.set(category, { ...result, expires: now() + age });
        return result;
      }).finally(() => pending.delete(category));
      pending.set(category, request);
    }
    return pending.get(category);
  }

  return async function catalog(category) {
    const names = category ? [category] : categories;
    if (!names.every(name => categories.includes(name))) throw new Error("Unknown category");
    const batches = await Promise.all(names.map(get));
    const sources = names.map((name, index) => {
      const { items, source, checkedAt } = batches[index];
      return { category: name, url: link(hubs[name]), count: items.length, source, checked_at: checkedAt };
    });
    return { items: batches.flatMap(batch => batch.items), sources };
  };
}

// Only the exact URL from a catalog record may select a page. The request
// path comes from our vetted record, never from a tool's url parameter.
export async function details(catalog, read, url) {
  const { items } = await catalog();
  const item = items.find(record => record.url === url);
  if (!item) throw new Error("Use an exact GemsMakers URL returned by search_tools.");
  const { path, keywords, ...result } = item;
  let html;
  try {
    html = await read(path);
  } catch {
    return { ...result, page_status: "unavailable" };
  }
  const features = new Set();
  const questions = [];
  for (const node of metadata(html)) {
    const types = [node?.["@type"]].flat();
    if (types.some(type => ["WebApplication", "SoftwareApplication", "VideoGame", "LearningResource", "WebPage"].includes(type))) {
      const text = clean(node.description, 450);
      if (text && !result.description) result.description = text;
      for (const feature of [node.featureList].flat()) {
        const label = clean(feature, 160);
        if (label && features.size < 6) features.add(label);
      }
    }
    if (types.includes("HowTo") && Array.isArray(node.step)) {
      result.how_to = node.step.slice(0, 3).map(step => clean(step?.text, 400)).filter(Boolean);
    }
    if (types.includes("FAQPage") && Array.isArray(node.mainEntity)) {
      for (const q of node.mainEntity.slice(0, 3)) {
        const question = clean(q?.name);
        const answer = clean(q?.acceptedAnswer?.text, 350);
        if (question && answer && questions.length < 3) questions.push({ question, answer });
      }
    }
  }
  if (features.size) result.features = [...features];
  if (questions.length) result.faq = questions;
  return { ...result, page_status: "fetched" };
}
