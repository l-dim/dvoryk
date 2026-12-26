"use strict";
/* ============================================================
   ЛАД У ГОСПОДАРСТВІ 🧹 — лікування збережень, загублені генератори, сповіщення, поворот екрана.
   1. HEAL.start() — на старті гри:
      • «биті» предмети (до v164 купівля енергії ставила подарунок без рівня: клітинка здавалась
        порожньою, а була зайнята) прибираємо; незнайомі грі предмети не губимо — кладемо в S.parked
        і повертаємо в 📥, щойно гра їх знову знає;
      • предмети в зарослих клітинках (їх не видно) переносимо в 📥;
      • кожен генератор із S.gens має десь бути: немає ніде — повертаємо, лежить у сховку — пропонуємо дістати.
   2. NOTE — крапка горить, доки не подивишся: переглянуте не блимає знову, нове — блимає.
   3. Телефон боком — заставка «поверни рівно»; після повороту вирівнюємо сторінку (iPhone зсуває зони дотику).
   Стан: S.parked, S.genLv { генератор: найвищий рівень }, S.genNote { генератор: 1 }, S.seenN { де: [що бачили] }
   ============================================================ */
window.NOTE = {
  /* ids — що зараз варте уваги; true, якщо серед них є ще не переглянуте */
  fresh(area, ids) {
    const all = S.seenN || (S.seenN = {}), seen = (all[area] || []).filter(x => ids.includes(x));   // зникло — забуваємо, з'явиться знову — блимне
    all[area] = seen;
    return ids.some(x => !seen.includes(x));
  },
  mark(area, ids) { (S.seenN || (S.seenN = {}))[area] = ids.slice(); }
};

window.HEAL = (() => {
  const busy = () => ["modal", "dialog", "start"].some(id => $(id).classList.contains("show"));
  /* ok — справний; drop — зіпсований (рівня немає взагалі); park — гра його зараз не знає */
  function check(it) {
    if (!it) return "ok";
    if (typeof it !== "object") return "drop";
    if (it.lock) { if (it.hide && check(it.hide) !== "ok") delete it.hide; return "ok"; }
    if (it.st) return "ok";
    if (it.g) return GENS[it.g] ? "ok" : "park";
    if (!it.c || !Number.isInteger(it.l)) return "drop";
    return CHAINS[it.c] && CHAINS[it.c].items[it.l] ? "ok" : "park";
  }
  const store = () => (S.store && S.store.items) || [];
  const mainB = () => (S.sideOn ? S.main : S.board) || [];
  let freedN = 0;                                                // скільки клітинок звільнили з початку запуску
  function clean() {
    const parked = S.parked || [];
    let freed = 0;
    const bad = it => { const r = check(it); if (r === "park") parked.push(it); return r !== "ok"; };
    [S.board, S.main, S.side && S.side.board, S.wood && S.wood.board].forEach((b, k) => {
      if (Array.isArray(b)) b.forEach((it, i) => { if (bad(it)) { b[i] = null; if (k < 2) freed++; } });
    });
    S.inbox = (S.inbox || []).filter(it => it && !bad(it));
    if (S.store && S.store.items) S.store.items = S.store.items.filter(it => it && !bad(it));
    Object.keys(S.collection || {}).forEach(k => { if (/:(NaN|null|undefined)$/.test(k)) delete S.collection[k]; });
    // знову знайомі грі — назад гравчині
    S.parked = parked.filter(it => { if (check(it) === "ok") { S.inbox.push(it); return false; } return true; });
    if (!S.parked.length) delete S.parked;
    freedN += freed;
    return freed;
  }
  function unhide() {                                            // предмет під бур'яном не видно й не взяти
    let n = 0;
    if (S.sideOn || typeof cellOpen !== "function") return n;
    S.board.forEach((it, i) => { if (it && !cellOpen(i)) { S.board[i] = null; if (!it.lock) { S.inbox.push(it); n++; } } });
    return n;
  }

  /* ---------- генератори ---------- */
  const where = g => mainB().some(x => x && x.g === g) ? "board" : store().some(x => x.g === g) ? "store" : (S.inbox || []).some(x => x && x.g === g) ? "inbox" : "";
  const lvOf = it => it.gl || 1;
  function gens() {
    const lv = S.genLv || (S.genLv = {}), note = S.genNote || (S.genNote = {}), lost = [], stored = [];
    [...mainB(), ...store(), ...(S.inbox || [])].forEach(x => { if (x && x.g) lv[x.g] = Math.max(lv[x.g] || 1, lvOf(x)); });
    const known = (S.gens || []).filter(g => GENS[g]), have = known.filter(g => where(g));
    const low = have.length ? Math.min(...have.map(g => lv[g] || 1)) : 1;
    known.forEach(g => {
      const w = where(g);
      if (w === "board") { delete note[g]; return; }
      if (w === "store") { if (!note[g]) stored.push(g); return; }
      if (!w) { const gl = lv[g] || low; S.inbox.push({ g, gl }); lost.push(g); }
    });
    return { lost, stored };
  }
  function unstash(list) {
    list.forEach(g => { const k = store().findIndex(x => x.g === g); if (k >= 0) placeItem(store().splice(k, 1)[0]); });
    sfx.open(); renderAll(); save();
  }
  const names = list => list.map(g => `${GENS[g].icon} <b>«${GENS[g].name}»</b>`).join(", ");

  function start() {
    clean();                                                     // перше прибирання — на самому початку startGame, до малювання дошки
    const freed = freedN, hidden = unhide(), { lost, stored } = gens();
    freedN = 0;
    save();
    if (!freed && !hidden && !lost.length && !stored.length) return;
    const parts = [];
    if (freed) parts.push(tt`<p>🧹 Прибрали з городу невидимі предмети — звільнилось клітинок: <b>${freed}</b>.</p>`);
    if (hidden) parts.push(tt`<p>📥 Дещо загубилося в бур'янах — тепер воно чекає у 📥 біля дошки.</p>`);
    if (lost.length) parts.push(tt`<p>📥 Знайшлося те, що пропало: ${names(lost)}. Забери у 📥 біля дошки.</p>`);
    if (stored.length) parts.push(tt`<p>🗄️ У сховку лежить: ${names(stored)}. Повернути на город?</p>`);
    const show = () => {
      if (busy()) { setTimeout(show, 1500); return; }
      stored.forEach(g => S.genNote[g] = 1); save();             // питаємо один раз — далі це вибір гравчині
      modal({ title: tt`Навели лад 🧹`, html: parts.join(""),
        buttons: stored.length ? [{ label: tt`Повернути на город`, onClick: () => unstash(stored) }, { label: tt`Хай лежить`, cls: "ghost" }] : [{ label: tt`Дякую! 💛` }] });
    };
    setTimeout(show, 1800);
  }
  /* останній генератор такого виду ховаємо лише після запитання */
  function lastGen(i) { const it = S.board[i]; return !!(it && it.g && (S.gens || []).includes(it.g) && S.board.filter(x => x && x.g === it.g).length === 1); }
  function askStash(i, go) {
    const g = S.board[i].g;
    modal({ title: tt`Сховати генератор?`, html: tt`<div class="big-emoji">${GENS[g].icon}</div><p><b>«${GENS[g].name}»</b> у тебе один. Поки він у сховку, нових предметів із нього не буде.</p><p class="hint-s">Дістати назад: тапни порожню клітинку, тоді 🗄️ під дошкою.</p>`,
      buttons: [{ label: tt`Лишити на городі` }, { label: tt`Сховати`, cls: "ghost", onClick: () => { (S.genNote || (S.genNote = {}))[g] = 1; go(); } }] });
  }

  /* ---------- поворот екрана ---------- */
  const phone = () => !window.NATIVE && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;
  /* саме положення телефона, а не форма вікна: клавіатура на Android робить вікно «широким» */
  const sideways = () => screen.orientation && screen.orientation.type ? screen.orientation.type.startsWith("landscape") : Math.abs(window.orientation || 0) === 90;
  let veil = null, wasSide = false;
  function settle() {
    window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    const app = $("app"); if (!app) return;
    app.style.bottom = "1px"; void app.offsetHeight; app.style.bottom = "";      // iPhone перераховує, де що лежить
  }
  function turn() {
    const on = phone() && sideways();
    if (on && !veil) {
      veil = document.createElement("div"); veil.className = "turn-veil";
      veil.innerHTML = tt`<span class="tv-ic">📱</span><b>Поверни телефон рівно</b><small>Дворик зручніше доглядати, коли екран стоїть вертикально 💛</small>`;
      document.body.appendChild(veil);
    }
    if (veil) veil.hidden = !on;
    if (on && typeof drag !== "undefined" && drag) onUp({ type: "pointercancel", pointerId: drag.pid });   // предмет вертається на місце
    if (wasSide && !on) [0, 120, 400, 900].forEach(ms => setTimeout(settle, ms));
    wasSide = on;
  }
  if (screen.orientation && screen.orientation.lock) try { screen.orientation.lock("portrait").catch(() => {}); } catch (_) {}
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", turn);
  window.addEventListener("orientationchange", turn);
  window.addEventListener("resize", turn);
  document.addEventListener("DOMContentLoaded", turn);
  /* сторінка гри ніколи не має бути прокрученою: на iPhone з іконки після повороту лишається зсув
     на висоту рядка стану (62 pt ≈ одна клітинка), і дотик влучає в сусідню. Поле вводу не чіпаємо — там клавіатура */
  const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };
  window.addEventListener("scroll", () => { if (window.scrollY && !typing()) settle(); }, { passive: true });

  return { start, check, clean, gens, where, lastGen, askStash, turn, settle };
})();
