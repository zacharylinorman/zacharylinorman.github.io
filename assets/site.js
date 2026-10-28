// Builds the jungle map from the project lists: every <li data-camp="x,y"> becomes a camp,
// and the route visits them in page order (Jungle Kingdom first, then the rest).
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const map = document.getElementById("map");
  const campsG = document.getElementById("camps");
  const route = document.getElementById("route");
  const tip = document.getElementById("tip");
  if (!map || !campsG || !route || !tip) return;

  const items = [...document.querySelectorAll("[data-camp]")].map((li) => {
    const [x, y] = li.dataset.camp.split(",").map(Number);
    return { li, x, y, id: li.id, name: li.querySelector("h3").textContent.trim(), jk: !!li.closest(".products") };
  });

  // Catmull-Rom through the camps, as cubic Beziers.
  const pts = items.map(({ x, y }) => [x, y]);
  const seg = (i) => {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `C${c1.map((n) => n.toFixed(2))} ${c2.map((n) => n.toFixed(2))} ${p2}`;
  };
  let d = `M${pts[0]}`;
  const cum = [0];
  const probe = document.createElementNS(NS, "path");
  route.parentNode.appendChild(probe);
  for (let i = 0; i < pts.length - 1; i++) {
    d += " " + seg(i);
    probe.setAttribute("d", d);
    cum.push(probe.getTotalLength());
  }
  probe.remove();
  route.setAttribute("d", d);
  const total = cum[cum.length - 1] || 1;
  map.style.setProperty("--len", total.toFixed(2));

  const DRAW = 2.4, START = 0.2;
  const rows = new Map();
  items.forEach((it, i) => {
    const a = document.createElementNS(NS, "a");
    a.setAttribute("href", "#" + it.id);
    a.setAttribute("class", "camp " + (it.jk ? "jk" : "side"));
    a.setAttribute("aria-label", it.name);
    a.style.setProperty("--d", (START + (DRAW * cum[i]) / total).toFixed(2) + "s");
    a.innerHTML =
      `<circle class="hit" cx="${it.x}" cy="${it.y}" r="4.5"/>` +
      `<circle class="ring" cx="${it.x}" cy="${it.y}" r="4.2"/>` +
      `<circle class="dot" cx="${it.x}" cy="${it.y}" r="2.1"/>`;
    campsG.appendChild(a);
    it.camp = a;
    rows.set(it.li, it);
  });

  const label = tip.querySelector("text");
  const box = tip.querySelector("rect");
  let current = null;
  const show = (it) => {
    if (current && current !== it) hide(current);
    current = it;
    it.camp.classList.add("on");
    it.li.classList.add("on");
    label.textContent = it.name;
    label.setAttribute("x", 0);
    label.setAttribute("y", 0);
    const b = label.getBBox();
    const pad = 1.3;
    let x = it.x + 5.2;
    if (x + b.width + pad > 98) x = it.x - 5.2 - b.width;
    const y = it.y + b.height / 2 - 0.9;
    label.setAttribute("x", x.toFixed(2));
    label.setAttribute("y", y.toFixed(2));
    const nb = label.getBBox();
    box.setAttribute("x", (nb.x - pad).toFixed(2));
    box.setAttribute("y", (nb.y - pad * 0.7).toFixed(2));
    box.setAttribute("width", (nb.width + pad * 2).toFixed(2));
    box.setAttribute("height", (nb.height + pad * 1.4).toFixed(2));
    tip.classList.add("on");
  };
  const hide = (it) => {
    it.camp.classList.remove("on");
    it.li.classList.remove("on");
    if (current === it) { tip.classList.remove("on"); current = null; }
  };

  items.forEach((it) => {
    it.camp.addEventListener("pointerenter", () => show(it));
    it.camp.addEventListener("pointerleave", () => hide(it));
    it.camp.addEventListener("focus", () => show(it));
    it.camp.addEventListener("blur", () => hide(it));
    it.li.addEventListener("pointerenter", () => show(it));
    it.li.addEventListener("pointerleave", () => hide(it));
    it.li.addEventListener("focusin", () => show(it));
    it.li.addEventListener("focusout", () => hide(it));
  });

  // Play the route once, then settle into the dashed trail.
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    map.classList.add("play");
    route.addEventListener("animationend", () => { map.classList.remove("play"); map.classList.add("done"); }, { once: true });
  }
})();
