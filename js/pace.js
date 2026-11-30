"use strict";
/* ============================================================
   ТЕМП ГРИ 🐢 — нові механіки, генератори й сюжет відкриваються повільніше.
   До 11-го рівня — по одному-два нововведення на рівень; з 12-го — по одному на рівень
   аж до 37-го (раніше на 12-му відкривалося вісім речей одразу).
   Уже відкрите в старих збереженнях лишається відкритим.
   ============================================================ */
const PACE_UNLOCK = {
  daily: 2, discover: 3, mail: 4, rest: 4, deals: 5, webs: 5, urgent: 6, side: 7, decor: 7,
  store: 8, cat: 8, outing: 9, medals: 9, soil: 9, week: 10, map: 10, guests: 10, wear: 11, selllimit: 11,
  path: 12, weather: 13, dog: 14, patience: 15, post: 16, trips: 17, spoil: 18, herb: 19, barn: 20,
  rebuild: 21, rare: 22, prices: 23, folk: 24, album: 25, flash: 26, ech: 27, paidtasks: 28, seasonal: 29,
  fashion: 30, boost: 31, bigflash: 33, contest: 34, toloka: 35, look: 37
};
const PACE_GENS = { forest: 12, poultry: 17, pottery: 26 };
const PACE_BARN = { cow: 20, goat: 25, sheep: 30 };
const PACE_STORY = 1.3;          // сюжетні завдання дорожчі (зірочки), крім першого розділу

if (typeof UNLOCKS !== "undefined") {
  UNLOCKS.forEach(u => { if (PACE_UNLOCK[u.id]) u.lvl = PACE_UNLOCK[u.id]; });
  UNLOCKS.sort((a, b) => a.lvl - b.lvl);          // по черзі, як у «Шляху господині»
}
if (typeof NEW_GENS !== "undefined") NEW_GENS.forEach(g => { if (PACE_GENS[g.id]) g.lvl = PACE_GENS[g.id]; });
if (typeof BARN !== "undefined") BARN.forEach(a => { if (PACE_BARN[a.id]) a.lvl = PACE_BARN[a.id]; });
if (typeof STORY !== "undefined") STORY.forEach((ch, i) => { if (i > 0 && !ch.generated) ch.tasks.forEach(t => { t.cost = Math.round(t.cost * PACE_STORY); }); });
window.PACE = { lvl: id => PACE_UNLOCK[id] || (typeof UNLOCKS !== "undefined" && (UNLOCKS.find(u => u.id === id) || {}).lvl) || 1, story: PACE_STORY };
