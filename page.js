// The page works without this file. It moves the shelf with an ordinary mouse wheel and the keyboard, keeps the sentence under the name and the menu in step, and looks after the screens that open.
const $ = q => document.querySelector(q), shelf = $(".shelf"), line = $(".who p"), items = [...shelf.querySelectorAll("article")], calm = matchMedia("(prefers-reduced-motion: reduce)"), open = () => $(".sheet:target");
const place = e => e.offsetLeft - items[0].offsetLeft, menu = [...document.querySelectorAll('nav a[href^="#shelf-"]')], hidden = () => document.documentElement.scrollHeight - innerHeight;
const go = left => shelf.scrollTo({ left, behavior: calm.matches ? "auto" : "smooth" });
addEventListener("wheel", e => {
  if (open() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
  const slanted = Math.abs(e.deltaX) > Math.abs(e.deltaY) * .3; // a sideways swipe that drifts still goes the way it was meant
  if (!slanted && (e.deltaY > 0 ? hidden() - scrollY : scrollY) > 1) return; // a short window still has page to show first
  e.preventDefault(); shelf.scrollLeft += (slanted ? e.deltaX : e.deltaY) * (e.deltaMode ? 32 : 1);
}, { passive: false });
// Where the shelf stands for each thing. The last ones can't reach the left edge, so the end of the way is shared out evenly between them.
const stops = () => {
  const end = shelf.scrollWidth - shelf.clientWidth, at = items.map(place), n = items.length - 1;
  const k = Math.max(0, at.findLastIndex((p, i) => p <= end - (n - i) * 40)); return at.map((p, i) => i <= k ? Math.min(p, end) : at[k] + (end - at[k]) * (i - k) / (n - k));
};
const current = () => { const x = shelf.scrollLeft, d = stops().map(p => Math.abs(p - x)); return d.indexOf(Math.min(...d)); };
const show = item => go(stops()[items.indexOf(item)]);
let saying = line.textContent, turn = 0;
const say = words => { if (words === saying) return; saying = words; clearTimeout(turn); line.classList.add("off"); turn = setTimeout(() => { line.textContent = words; line.classList.remove("off"); }, calm.matches ? 0 : 160); };
const step = () => {
  const at = current(), here = menu.findLast(a => items.indexOf($(a.hash)) <= at);
  say(items[at].dataset.line);
  menu.forEach(a => a === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
};
shelf.addEventListener("scroll", () => requestAnimationFrame(step), { passive: true }); addEventListener("resize", () => { peek(); step(); });
// The next thing is always cut by the window's edge, so it's plain that the row goes on. The gap moves by up to 40% to do that.
const peek = () => {
  const root = document.documentElement.style; root.removeProperty("--gap"); if (innerWidth < 900) return;
  const gap = parseFloat(getComputedStyle(shelf).columnGap), edges = items.map(i => i.getBoundingClientRect()), moved = shelf.scrollLeft;
  const good = k => edges.some((r, i) => { const x = r.left + moved + i * gap * (k - 1); return innerWidth - x >= 60 && x + r.width - innerWidth >= 60; });
  const k = [1, .9, .8, .7, .6, 1.1, 1.2, 1.3, 1.4].find(good); if (k && k !== 1) root.setProperty("--gap", gap * k + "px");
};
peek();
menu.forEach(a => a.addEventListener("click", e => { e.preventDefault(); show($(a.hash)); $(a.hash + " a").focus({ preventScroll: true }); }));
addEventListener("keydown", e => {
  if (e.key === "Escape" && open()) return close();
  if (open() || e.ctrlKey || e.altKey || e.metaKey) return;
  const at = current(), page = shelf.clientWidth * .8, short = hidden() > 1; // when the page itself scrolls, the up and down keys stay with it
  const to = e.key === "ArrowRight" ? stops()[Math.min(items.length - 1, at + 1)] : e.key === "ArrowLeft" ? stops()[Math.max(0, at - 1)]
    : short ? null : e.key === "Home" ? 0 : e.key === "End" ? shelf.scrollWidth : e.key === "PageDown" || e.key === " " && !e.shiftKey ? shelf.scrollLeft + page : e.key === "PageUp" || e.key === " " ? shelf.scrollLeft - page : null;
  if (to !== null) { e.preventDefault(); go(to); }
});
addEventListener("keyup", e => { const i = e.key === "Tab" && document.activeElement.closest("article"); if (i) show(i); });
// Screens: the browser's own Back button closes them too, and the keyboard goes back to where it was.
let from = null, since = 0, closing = false, pressed = null;
document.querySelectorAll("a[href^='#']").forEach(a => { if ($(a.hash)?.matches(".sheet")) a.addEventListener("click", () => { from = a; since = Date.now(); }); });
const close = () => { if (closing) return; if (from) { closing = true; history.back(); } else location.replace(open().querySelector(".back").hash); };
const settle = () => {
  const s = open(); closing = false; [$("header"), shelf].forEach(e => e.inert = !!s);
  if (s) { if (!s.contains(document.activeElement)) s.focus({ preventScroll: true }); }
  else if (from) { from.focus({ preventScroll: true }); from = null; }
  else if (location.hash.startsWith("#shelf-")) { const i = items.find(i => "#" + i.id === location.hash); if (i) shelf.scrollLeft = stops()[items.indexOf(i)]; }
  step();
};
addEventListener("pointerdown", e => { pressed = e.target; });
const outside = e => e.matches?.(".sheet,.in");
document.querySelectorAll(".sheet").forEach(s => s.addEventListener("click", e => {
  if (e.target.closest(".back")) { e.preventDefault(); return close(); }
  if (outside(e.target) && outside(pressed) && getSelection().isCollapsed && Date.now() - since > 400) close(); // selecting words or double-clicking doesn't close it
}));
addEventListener("hashchange", settle); addEventListener("pageshow", settle); settle();
// A picture that fails to arrive is asked for again, up to three times, first as an ordinary JPEG.
document.querySelectorAll("picture img").forEach(i => {
  let tries = 0; const again = () => { if (tries++ < 3) setTimeout(() => { i.parentElement.querySelector("source")?.remove(); const set = i.srcset; i.srcset = ""; i.srcset = set; }, tries * 1500); };
  i.addEventListener("error", again); if (i.complete && i.currentSrc && !i.naturalWidth) again();
});
// Once the first screen is there, the rest of the row is fetched, so it is ready before anyone swipes.
addEventListener("load", () => shelf.querySelectorAll("img").forEach(i => { i.loading = "eager"; }));
// The laptop plays one recorded ShardSwarm run, once, then rests on the result. It loads last, and only on big screens: not for visitors on a slow connection or who ask for less motion or less data.
const run = $("#run"), net = navigator.connection;
if (run && innerWidth >= 900 && !calm.matches && !net?.saveData && !/2g|3g/.test(net?.effectiveType)) addEventListener("load", async () => {
  await Promise.all([...shelf.querySelectorAll("img")].map(i => i.decode().catch(() => {})));
  const film = new Image(); film.src = "img/shardswarm-lab-run-930.webp"; film.decode().then(() => { run.querySelector("source")?.remove(); const i = run.querySelector("img"); i.removeAttribute("srcset"); i.src = film.src; }).catch(() => {});
});
