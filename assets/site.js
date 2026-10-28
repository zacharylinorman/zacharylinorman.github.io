// The hero constellation is built from the page itself: every element with data-star="x,y"
// becomes a star, and stars in the same data-group are joined in page order.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sky = document.getElementById("sky");
  const svg = sky && sky.querySelector("svg");

  if (svg) {
    const el = (name, attrs, parent) => {
      const n = document.createElementNS(NS, name);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    };

    const defs = el("defs", {}, null);
    svg.insertBefore(defs, svg.firstChild);
    const glow = el("radialGradient", { id: "glow" }, defs);
    el("stop", { offset: "0", "stop-color": "#c9a15e", "stop-opacity": ".55" }, glow);
    el("stop", { offset: "1", "stop-color": "#c9a15e", "stop-opacity": "0" }, glow);

    // Background dust: fixed pseudo-random positions so the sky looks the same on every visit.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const dust = document.getElementById("dust");
    for (let i = 0; i < 80; i++) {
      const c = el("circle", { cx: (rand() * 100).toFixed(2), cy: (rand() * 100).toFixed(2), r: (0.12 + rand() * 0.28).toFixed(2), opacity: (0.12 + rand() * 0.4).toFixed(2) }, dust);
      if (i % 4 === 0) { c.setAttribute("class", "tw"); c.style.setProperty("--t", (rand() * 4).toFixed(2) + "s"); }
    }

    const items = [...document.querySelectorAll("[data-star]")].map((node) => {
      const [x, y] = node.dataset.star.split(",").map(Number);
      const h = node.querySelector("h2, h3");
      return { node, x, y, group: node.dataset.group, name: h ? h.textContent.trim() : node.id };
    });

    const groups = {};
    items.forEach((it) => (groups[it.group] = groups[it.group] || []).push(it));
    const closed = { labs: true };
    const start = { jk: 0.25, labs: 0.75, me: 1.05 };
    const lines = document.getElementById("lines");
    const starsG = document.getElementById("stars");

    for (const g in groups) {
      const pts = groups[g];
      const d = pts.map((p, i) => (i ? "L" : "M") + p.x + "," + p.y).join(" ") + (closed[g] ? " Z" : "");
      const path = el("path", { d, class: "cline" }, lines);
      const len = path.getTotalLength();
      path.style.setProperty("--len", len.toFixed(2));
      path.style.strokeDasharray = len.toFixed(2);
      path.style.setProperty("--d", (start[g] || 0) + "s");
      // Each star appears when its line reaches it.
      let run = 0;
      pts.forEach((p, i) => {
        if (i) run += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
        p.delay = (start[g] || 0) + 1.4 * (run / (len || 1));
      });
    }

    const tip = document.getElementById("tip");
    const label = tip.querySelector("text");
    const box = tip.querySelector("rect");
    svg.appendChild(tip);
    let current = null;

    const hide = (it) => {
      it.star.classList.remove("on");
      it.node.classList.remove("on");
      if (current === it) { tip.classList.remove("on"); current = null; }
    };
    const show = (it) => {
      if (current && current !== it) hide(current);
      current = it;
      it.star.classList.add("on");
      it.node.classList.add("on");
      label.textContent = it.name;
      label.setAttribute("x", 0);
      label.setAttribute("y", 0);
      const b = label.getBBox();
      let x = it.x + 3.6;
      if (x + b.width + 1.2 > 99) x = it.x - 3.6 - b.width;
      label.setAttribute("x", x.toFixed(2));
      label.setAttribute("y", (it.y + 0.95).toFixed(2));
      const nb = label.getBBox();
      box.setAttribute("x", (nb.x - 1.1).toFixed(2));
      box.setAttribute("y", (nb.y - 0.7).toFixed(2));
      box.setAttribute("width", (nb.width + 2.2).toFixed(2));
      box.setAttribute("height", (nb.height + 1.4).toFixed(2));
      tip.classList.add("on");
    };

    items.forEach((it) => {
      const a = el("a", { href: "#" + it.node.id, class: "star", "aria-label": it.name }, starsG);
      a.style.setProperty("--d", it.delay.toFixed(2) + "s");
      el("circle", { class: "hit", cx: it.x, cy: it.y, r: 3.4 }, a);
      el("circle", { class: "halo", cx: it.x, cy: it.y, r: 3.2 }, a);
      el("circle", { class: "core", cx: it.x, cy: it.y, r: 0.95 }, a);
      it.star = a;
      a.addEventListener("pointerenter", () => show(it));
      a.addEventListener("pointerleave", () => hide(it));
      a.addEventListener("focus", () => show(it));
      a.addEventListener("blur", () => hide(it));
      it.node.addEventListener("pointerenter", () => show(it));
      it.node.addEventListener("pointerleave", () => hide(it));
      it.node.addEventListener("focusin", () => show(it));
      it.node.addEventListener("focusout", () => hide(it));
    });

    if (!reduce) sky.classList.add("play");
  }

  // Scroll reveals. List items stagger slightly.
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  reveals.forEach((n) => {
    const list = n.parentElement;
    if (list && (list.matches(".products") || list.matches(".index"))) {
      const i = [...list.children].indexOf(n);
      n.style.setProperty("--i", ((i % 3) * 0.08).toFixed(2) + "s");
    }
  });
  // Browsers with scroll timelines reveal in CSS; the observer is only the fallback.
  if (window.CSS && CSS.supports("animation-timeline: view()")) return;
  if (!("IntersectionObserver" in window)) { reveals.forEach((n) => n.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
  reveals.forEach((n) => io.observe(n));
})();
