import { activities, categories, featured } from "./featured.js";
import { link } from "./http.js";

const synonyms = new Map([
  ["archeology", "archaeology"], ["archeological", "archaeology"], ["archaeological", "archaeology"],
  ["gaming", "games"], ["game", "games"], ["astronomy", "space"], ["scientific", "science"],
  ["musical", "music"], ["colour", "color"], ["colours", "color"], ["colors", "color"],
  ["instruments", "instrument"], ["violins", "violin"], ["stars", "star"], ["planets", "planet"],
  ["holes", "hole"], ["sounds", "sound"], ["labs", "lab"], ["puzzles", "puzzle"],
  ["shoes", "shoe"], ["bags", "bag"], ["handbags", "handbag"], ["sizes", "size"],
  ["ships", "ship"], ["recording", "record"], ["races", "racing"], ["race", "racing"],
  ["pulsars", "pulsar"], ["dolphins", "dolphin"], ["flutes", "flute"], ["orbits", "orbit"], ["hear", "listen"], ["floats", "float"], ["spinning", "spin"],
]);
const filler = new Set(("a about an and are at be browser can could do does explore find for free from " +
  "give how i in interactive is it learn let like me my of on online or play please show some " +
  "something tell that the this to tool tools try want what where which why with would you").split(" "));

function tokens(value) {
  return (value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .map(word => synonyms.get(word) ?? word);
}

const modifiers = new Set(["lab", "3d", "2d", "studio", "virtual", "simulator", "simulation", "experience"]);

function rank(item, terms, topics) {
  const name = tokens(item.title);
  const title = new Set(name);
  const tags = new Set(tokens([item.genre, item.keywords, item.path.replace(/\.php$/, "")].join(" ")));
  const extra = new Set(tokens([item.description, item.try_it].join(" ")));
  let points = 0;
  const matches = [];
  for (const word of terms) {
    let weight = 0;
    if (title.has(word)) weight = 10;
    else if (word === item.category) weight = 9;
    else if (tags.has(word)) weight = 6;
    else if (extra.has(word) && !categories.includes(word)) weight = 3;
    if (weight) {
      matches.push(word);
      points += weight;
    }
  }
  // A match on "3D" alone should never answer "play a 3D oud".
  const covered = topics.filter(t => matches.includes(t)).length;
  // Prefer one more specific word to any number of generic modifiers.
  const coverage = covered ? covered * (terms.length + 1) + matches.length : 0;
  if (terms.length && !coverage) return null;
  if (terms.length && name.join(" ") === terms.join(" ")) points += 50;
  if (matches.length === terms.length) points += 8;
  if (item.try_it) points += 1;
  return { item, points, matches, coverage };
}

// Interleave equally good hits so the largest two hubs don't dominate browsing.
function balanced(hits) {
  const counts = new Map();
  for (const row of hits) {
    const key = row.item.category + "/" + row.points;
    row.position = counts.get(key) ?? 0;
    counts.set(key, row.position + 1);
  }
  return hits.sort((a, b) => b.points - a.points || a.position - b.position);
}

export function search({ items, sources }, { query = "", limit = 6, offset = 0, include_utilities = false }) {
  const terms = [...new Set(tokens(query).filter(t => !filler.has(t)))];
  if (query && !terms.length) return { total: 0, results: [], next_offset: null, sources };
  const specific = terms.filter(t => !categories.includes(t) && !modifiers.has(t));
  const topics = specific.length ? specific : terms;
  const hits = [];
  let best = 0;
  for (const item of items) {
    if (!include_utilities && item.kind === "utility") continue;
    const hit = rank(item, terms, topics);
    if (!hit || hit.coverage < best) continue;
    if (hit.coverage > best) {
      hits.length = 0;
      best = hit.coverage;
    }
    hits.push(hit);
  }
  const byUrl = new Map();
  for (const { item, matches } of balanced(hits)) {
    if (byUrl.has(item.url)) continue;
    const { path, keywords, ...result } = item;
    if (matches.length) result.matched = matches;
    byUrl.set(item.url, result);
  }
  const results = [...byUrl.values()].slice(offset, offset + limit);
  return {
    total: byUrl.size, results,
    next_offset: offset + limit < byUrl.size ? offset + limit : null,
    sources,
  };
}

export function findActivities({ category, with_category } = {}) {
  const results = [];
  for (const { title, paths, question } of activities) {
    const steps = paths.map(path => {
      const pick = featured.get(path);
      return { title: pick.title, url: link(path), category: pick.category, try_it: pick.try_it };
    });
    if ([category, with_category].every(c => !c || steps.some(s => s.category === c))) {
      const lesson_url = link("classroom/#" + steps.map(s => s.category).join("-"));
      const extra = paths[0] === "pulsarstarsounds.php"
        ? { worksheet_url: link("classroom/GemsMakers-Pulsar-Lab.pdf") }
        : {};
      results.push({ title, steps, question, lesson_url, ...extra });
    }
  }
  return { source: "curated", results };
}
