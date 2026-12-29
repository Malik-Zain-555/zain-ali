// Smooth scrolling (Lenis), the 3D blocks, and everything that moves with the scroll (GSAP).
// Without WebGL or with reduced motion the page stays complete, only calmer.
(async () => {
  const { gsap, ScrollTrigger, SplitText, Lenis } = V;
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];
  const still = Blocks.still;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  // The first measurements need the real letters.
  await Promise.race([Promise.all([document.fonts.load("800 100px Anybody"), document.fonts.load("400 18px Archivo")]), new Promise((r) => setTimeout(r, 1500))]);

  const lenis = still ? null : new Lenis({ autoRaf: false, lerp: 0.085 });
  const blocks = Blocks.start($(".stage canvas"), $(".stage"));
  document.documentElement.classList.add(blocks ? "three" : "flat");
  lenis?.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => {
    lenis?.raf(t * 1000);
    if (!blocks) return;
    blocks.speed(lenis ? lenis.velocity : 0);
    blocks.frame(t * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // ---- The name: letters widen under the pointer, and the others make room ----
  const letters = $$("h1 i");
  const wide = letters.map(() => ({ w: 60 }));
  const paint = () => letters.forEach((l, i) => (l.style.fontStretch = `${wide[i].w}%`));
  const stretch = (x) => {
    const pull = letters.map((l) => {
      if (x == null) return 1;
      const r = l.getBoundingClientRect();
      return 0.62 + 1.9 * Math.exp(-(((x - (r.left + r.width / 2)) / (innerWidth * 0.13)) ** 2));
    });
    const sum = pull.reduce((a, b) => a + b);
    pull.forEach((p, i) => gsap.to(wide[i], { w: gsap.utils.clamp(50, 150, (p / sum) * letters.length * 100), duration: 0.7, ease: "power3.out", overwrite: true }));
  };
  // Letter shapes are only redrawn while they change.
  const settle = () => {
    let last = "";
    return () => {
      const now = wide.map((w) => w.w.toFixed(1)).join();
      if (now !== last) (last = now), paint();
    };
  };
  gsap.ticker.add(settle());

  // ---- Opening ----
  if (still) wide.forEach((w) => (w.w = 100));
  else {
    if (blocks) gsap.to(blocks.intro, { t: 1, duration: 2.6, ease: "power2.out", delay: 0.1 });
    gsap.from("h1 i", { yPercent: 115, duration: 1.2, ease: "expo.out", stagger: 0.06, delay: 0.5 });
    gsap.delayedCall(0.9, () => stretch(null));
    gsap.from(".hero .lead, .can li", { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", stagger: 0.07, delay: 1.2 });
    const hero = $(".hero");
    if (matchMedia("(hover: hover)").matches) {
      hero.addEventListener("pointermove", (e) => gsap.ticker.time > 2 && stretch(e.clientX));
      hero.addEventListener("pointerleave", () => stretch(null));
    }
  }

  // ---- Going to a place on the page ----
  let rail = null;
  function goTo(id, now) {
    const el = document.getElementById(id);
    if (!el) return;
    let to;
    if (id === "main") to = 0;
    else if (rail && el.matches(".app")) to = rail.start + (Math.min(el.offsetLeft, rail.far()) / rail.far()) * (rail.end - rail.start);
    else {
      to = el.getBoundingClientRect().top + scrollY;
      if (!el.matches(".scene, .anchor, .about, .fresh, .game")) to -= 110;
    }
    if (lenis) lenis.scrollTo(to, now ? { immediate: true, force: true } : { duration: gsap.utils.clamp(1, 2.4, Math.abs(to - scrollY) / 5000), force: true });
    else scrollTo(0, to);
    if (!el.matches("a, button, input")) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, "", a.hash);
    goTo(a.hash.slice(1));
  });
  addEventListener("popstate", () => goTo(location.hash.slice(1) || "main"));

  // ---- The part of the page you are in colours the menu, the browser tab and the phone's address bar ----
  const parts = $$("[data-color]").map((el) => ({ el, color: el.dataset.color, link: $(`.nav nav a[href="#${el.id}"]`) }));
  const menu = $(".nav nav");
  menu.append(document.createElement("i"));
  const tabIcon = $('link[type="image/svg+xml"]');
  const letter = $(".brand path").getAttribute("d");
  let here = null;
  function place() {
    if (!here?.link) return;
    menu.style.setProperty("--x", `${here.link.offsetLeft}px`);
    menu.style.setProperty("--w", `${here.link.offsetWidth}px`);
  }
  function locate() {
    const now = parts.filter((p) => p.el.getBoundingClientRect().top < innerHeight / 2).pop() || parts[0];
    if (now === here) return;
    here?.link?.removeAttribute("aria-current");
    here = now;
    // The black parts wear the default orange.
    const black = now.color === "#000000";
    const color = black ? "#ff3b1d" : now.color;
    const ink = !black && now.el.matches(".light") ? "#ffffff" : "#0d0b0c";
    document.documentElement.style.setProperty("--here", color);
    document.documentElement.style.setProperty("--here-ink", ink);
    $('meta[name="theme-color"]').content = now.color;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="${color}"/><path d="${letter}" fill="${ink}"/></svg>`;
    tabIcon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    now.link?.setAttribute("aria-current", "true");
    menu.classList.toggle("on", !!now.link);
    place();
  }
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: locate, onRefresh: () => { locate(); place(); } });
  locate();

  // ---- The block that says what a picture opens ----
  if (!still && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const tag = Object.assign(document.createElement("div"), { className: "tag" });
    tag.setAttribute("aria-hidden", "true");
    document.body.append(tag);
    gsap.set(tag, { xPercent: -50, yPercent: -50, scale: 0 });
    const x = gsap.quickTo(tag, "x", { duration: 0.45, ease: "power3" });
    const y = gsap.quickTo(tag, "y", { duration: 0.45, ease: "power3" });
    const lean = gsap.quickTo(tag, "rotation", { duration: 0.5, ease: "power3" });
    let over = null;
    const show = (a) => {
      if (a === over) return;
      over = a;
      if (a) tag.textContent = a.getAttribute("aria-label");
      gsap.to(tag, { scale: a ? 1 : 0, duration: a ? 0.6 : 0.25, ease: a ? "back.out(2)" : "power2.in", overwrite: "auto" });
    };
    addEventListener("pointermove", (e) => {
      x(e.clientX);
      y(e.clientY);
      lean(gsap.utils.clamp(-14, 14, e.movementX * 0.8));
    });
    document.addEventListener("pointerover", (e) => show(e.target.closest("a.shot[aria-label]")));
    document.documentElement.addEventListener("pointerleave", () => show(null));
  }

  // ---- The frog ----
  $(".hop").onclick = () => {
    if (!blocks || still) return;
    gsap.timeline({ overwrite: true })
      .to(blocks.hop, { s: 0.72, duration: 0.16, ease: "power2.out", overwrite: true })
      .to(blocks.hop, { y: 0.85, s: 1.12, duration: 0.34, ease: "power2.out" })
      .to(blocks.hop, { y: 0, s: 1.05, duration: 0.3, ease: "power2.in" })
      .to(blocks.hop, { s: 0.78, duration: 0.09 })
      .to(blocks.hop, { s: 1, duration: 0.7, ease: "elastic.out(1.1, 0.35)" });
  };

  // ---- Movement tied to the scroll ----
  if (!still) {
    const big = "(min-width: 901px)";
    gsap.matchMedia().add(big, () => {
      // My apps slide sideways, and each window turns to face you as it passes.
      const track = $(".track");
      const far = () => track.scrollWidth - innerWidth;
      const slide = gsap.to(track, {
        x: () => -far(),
        ease: "none",
        scrollTrigger: { trigger: ".rail", pin: true, start: "top top", end: () => `+=${far()}`, scrub: true, invalidateOnRefresh: true },
      });
      const st = slide.scrollTrigger;
      rail = { far, get start() { return st.start; }, get end() { return st.end; } };
      for (const app of $$(".app")) {
        const win = app.querySelector(".win");
        gsap.fromTo(win, { x: 0, rotationY: 42, rotationX: 6, z: -260, xPercent: -38 }, { x: 0, rotationY: -42, rotationX: -6, z: -260, xPercent: -62, ease: "none", scrollTrigger: { trigger: app, containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
        gsap.fromTo(app.querySelector("h3"), { xPercent: 22 }, { xPercent: -22, ease: "none", scrollTrigger: { trigger: app, containerAnimation: slide, start: "left right", end: "right left", scrub: true } });
        const second = app.querySelector(".second");
        if (second) gsap.fromTo(second, { x: 160, z: 0 }, { x: -40, z: 160, ease: "none", scrollTrigger: { trigger: app, containerAnimation: slide, start: "left 60%", end: "right left", scrub: true } });
      }
      // Websites pile up, each one sinking back as the next lands on it.
      const cards = $$(".card");
      cards.slice(0, -1).forEach((c, i) =>
        gsap.to(c.querySelector(".in"), { scale: 0.86, rotationX: -8, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: "top top", scrub: true } }));
      return () => (rail = null);
    });

    for (const t of $$(".tilt")) gsap.fromTo(t, { rotationX: 34, scale: 0.86, transformPerspective: 1400 }, { rotationX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: t, start: "top bottom", end: "top 35%", scrub: true } });
    const phones = $$(".phone");
    gsap.fromTo(phones[0], { rotationY: 50, rotationZ: -14, yPercent: 40 }, { rotationY: 22, rotationZ: -7, yPercent: 0, ease: "none", scrollTrigger: { trigger: ".phones", start: "top bottom", end: "bottom bottom", scrub: true } });
    gsap.fromTo(phones[1], { rotationY: -50, rotationZ: 12, yPercent: 55 }, { rotationY: -14, rotationZ: 4, yPercent: 0, ease: "none", scrollTrigger: { trigger: ".phones", start: "top bottom", end: "bottom bottom", scrub: true } });
    for (const b of $$("#resume .bars > div")) gsap.fromTo(b, { "--v": "0%" }, { "--v": b.querySelector("b").textContent, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: b, start: "top 85%" } });

    // Headings rise line by line.
    for (const h of $$(".scene h2, .withai h2")) SplitText.create(h, { type: "lines", mask: "lines", autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: h, start: "top 88%" } }) });
    // The introduction lights up as you read it.
    SplitText.create(".big", { type: "words", onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ".about", start: "top 45%", end: "top -35%", scrub: true } }) });
    // WeThinkElastic really is elastic.
    gsap.fromTo(".elastic span", { fontStretch: "50%" }, { fontStretch: "106%", ease: "none", scrollTrigger: { trigger: ".elastic", start: "top bottom", end: "top 25%", scrub: 0.4 } });
  }

  addEventListener("load", () => ScrollTrigger.refresh());
  ScrollTrigger.refresh();
  if (location.hash) goTo(location.hash.slice(1), true);
})();
