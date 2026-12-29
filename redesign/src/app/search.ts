// ─── Library search ──────────────────────────────────────────────────────────
// Every word of the query must match somewhere in a quest (title, game, place
// or summary), in any order. Accents, apostrophes and case are ignored, game
// abbreviations work ("bg3", "ac odyssey"), and a word that appears nowhere in
// the data is treated as a typo of the closest word that does.

import { GAMES, QUESTS, type Quest } from "../generated/data";

// "Ragnarök" → "ragnarok", "Assassin's" → "assassins", "Metaphor: Re…" → "metaphor re…"
const fold = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f'’‘]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// What players type for a game besides its name and its abbreviation in GAMES.
const ALIASES: Record<string, string[]> = {
  "Final Fantasy VII Rebirth": ["ff7", "ffvii"],
  "Final Fantasy VII Remake": ["ff7", "ffvii"],
  "Cyberpunk 2077: Ultimate Edition": ["cp2077"],
  "The Witcher 3: Wild Hunt": ["w3"],
  "God of War Ragnarök": ["gowr"],
  "Persona 5 Royal": ["p5"],
  "Pillars of Eternity II: Deadfire": ["poe"],
  "Assassin's Creed Valhalla": ["ac"],
  "Assassin's Creed Odyssey": ["ac"],
};
// Sequel numbers typed as digits where the title uses Roman numerals.
const DIGITS: Record<string, string> = {
  "Final Fantasy VII Rebirth": "7",
  "Final Fantasy VII Remake": "7",
  "The Elder Scrolls V: Skyrim": "5",
  "Pillars of Eternity II: Deadfire": "2",
};
const aliasGames = new Map<string, Set<string>>(); // alias → games it names
for (const [name, g] of Object.entries(GAMES))
  for (const a of [g.abbr.toLowerCase(), ...(ALIASES[name] ?? [])])
    aliasGames.set(a, (aliasGames.get(a) ?? new Set()).add(name));

// Words that don't narrow a search; ignored unless they're all there is.
const FILLER = new Set("a an and for guide how in of on quest quests the to walkthrough".split(" "));

// Text is stored as " word word " so ` ${w}` finds words starting with w.
interface Entry { quest: Quest; title: string; game: string; place: string; summary: string }
let index: { entries: Entry[]; text: string; vocab: string[] } | null = null;
const getIndex = () => {
  if (index) return index;
  const pad = (s: string) => ` ${fold(s)} `;
  const entries = QUESTS.map((quest) => ({
    quest,
    title: pad(quest.title),
    game: pad(`${quest.game} ${DIGITS[quest.game] ?? ""}`),
    place: pad(`${quest.region ?? ""} ${quest.location ?? ""}`),
    summary: pad(quest.summary),
  }));
  const vocab = [...new Set(entries.flatMap((e) => (e.title + e.game + e.place + e.summary).split(" ")))].filter(Boolean);
  return (index = { entries, vocab, text: ` ${vocab.join(" ")} ` });
};

// Edit distance counting a swap of neighbouring letters as one mistake.
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}

// The closest known words to a word that matches nothing (none if it's not close).
function corrections(w: string, vocab: string[]): string[] {
  if (w.length < 4) return [];
  let best = w.length >= 7 ? 2 : 1;
  let found: string[] = [];
  for (const v of vocab) {
    if (v[0] !== w[0] || Math.abs(v.length - w.length) > best) continue;
    const n = distance(w, v);
    if (n < best) { best = n; found = [v]; }
    else if (n === best) found.push(v);
  }
  return found;
}

/** Quests matching the query → relevance score, or null for a blank query. */
export function searchQuests(query: string): Map<number, number> | null {
  const phrase = fold(query);
  if (!phrase) return null;
  const { entries, text, vocab } = getIndex();
  const all = phrase.split(" ");
  const kept = all.filter((w) => !FILLER.has(w));
  const words = (kept.length ? kept : all).map((w) => ({
    w,
    games: aliasGames.get(w),
    // Digits match whole words only, so "3" doesn't find "30".
    forms: (aliasGames.has(w) || /^\d+$/.test(w) ? [`${w} `] : text.includes(w) ? [w] : corrections(w, vocab)).map((f) => ` ${f}`),
  }));

  const hits = new Map<number, number>();
  for (const e of entries) {
    let score = 0;
    const matched = words.every(({ w, games, forms }) => {
      const has = (field: string) => forms.some((f) => field.includes(f));
      const pts =
        has(e.title) ? 10
        : games?.has(e.quest.game) || has(e.game) ? 6
        : games ? 0 // an abbreviation names a game, so don't look for it in prose
        : has(e.place) ? 4
        : w.length >= 4 && e.title.includes(w) ? 3 // inside a word: "lord" → "Scorpionlord"
        : has(e.summary) ? 1
        : 0;
      score += pts;
      return pts > 0;
    });
    if (!matched) continue;
    if (e.title === ` ${phrase} `) score += 100;
    else if (e.title.includes(` ${phrase}`)) score += 50;
    else if (e.game.includes(` ${phrase}`)) score += 30;
    hits.set(e.quest.id, score);
  }
  return hits;
}
