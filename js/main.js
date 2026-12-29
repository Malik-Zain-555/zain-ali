// Age, and the search behind Ctrl K.
(() => {
  const $ = (id) => document.getElementById(id);
  const make = (tag, props, ...kids) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...kids);
    return el;
  };

  $("age").textContent = Zain.age([2005, 12, 8], new Date());
  $("total").textContent = PROJECTS.length;

  // ---- What the launcher can find ----
  // Repos that already have a place on this page: the launcher goes there, not to GitHub.
  const HERE = {
    "sahi-daam-fair-price-detector": "#sahi-daam", fake_news_style_detector: "#fake-news", "churn-prediction-pipeline": "#churn", "resume-category-classifier": "#resume",
    "EDA-Heart_Disease": "#heart", "EDA-Titanic": "#titanic", "Vgsales-Exploratory-Analysis": "#vgsales", kinoro: "#kinoro", swoop: "#swoop", halka: "#halka", tombolo: "#tombolo", "Chakkar-Game": "#chakkar",
    "Ochi-website-Clone": "#ochi", "WeThinkElastic-Clone": "#wethinkelastic", "Grid-ScrollAnimation-using-Lenis": "#lenis", twogood_website_clone: "#twogood", Zylo: "#zylo",
    "Habit-Tracker": "#habstreak", Everything: "#everything", "GP-Project": "#gp-project", "Unity-Essentials": "#unity-essentials", MUDABBIR: "#mudabbir",
    SecureStego: "#securestego", "Riphah-DDB_ADBMS-Project": "#cluster", Zocker: "#zocker", LMS: "#lms", RestaurantManagementSystem: "#restaurant",
    "InventoryOS_POS-System": "#inventoryos", "Nova-Launcher": "#nova", Hisaab: "#hisaab",
  };
  const AREAS = [
    { name: "AI and machine learning", kind: "Skill", href: "#ai", words: "ml artificial intelligence data science python models eda pandas scikit" },
    { name: "Apps I invented", kind: "Skill", href: "#apps", words: "rust desktop windows tools ideas" },
    { name: "Frontend, backend, full stack", kind: "Skill", href: "#web", words: "web websites react node express mysql gsap css javascript developer" },
    { name: "Mobile apps", kind: "Skill", href: "#mobile", words: "flutter dart android phone play store developer" },
    { name: "Games in Godot and Unity", kind: "Skill", href: "#games", words: "c# c++ game development 2d 3d" },
    { name: "University work", kind: "Skill", href: "#uni", words: "riphah courses semester fyp" },
    { name: "Built with AI", kind: "Skill", href: "#with-ai", words: "vibe coding" },
    { name: "Contact Zain", kind: "Contact", href: "#contact", words: "email linkedin github hire job reach" },
  ];
  const EXTRA = [
    { name: "Peregrine", kind: "Rust", href: "#peregrine", words: "launcher search rust app" },
    { name: "CompHawk", kind: "AI skill", href: "#comphawk", words: "agent skill property homes prices overpriced python agensi" },
    { name: "Blipwire", kind: "Next.js", href: "#blipwire", words: "news gemini ai supabase web" },
    { name: "Plume", kind: "Rust", href: "#plume", words: "notes files rust app" },
  ];
  const ITEMS = [
    ...AREAS,
    ...EXTRA,
    ...PROJECTS.map((p) => ({
      name: p.name.replace(/[-_]+/g, " "),
      kind: p.fork ? "Fork" : p.lang || p.group,
      href: HERE[p.name] || p.url,
      words: `${p.about} ${p.lang} ${p.group} ${p.name === "Habit-Tracker" ? "habstreak" : ""}`,
    })),
  ];

  // ---- The search ----
  const dialog = $("finder");
  const input = dialog.querySelector("input");
  const title = dialog.querySelector(".title");
  const list = dialog.querySelector("ul");
  const none = dialog.querySelector(".none");
  let on = -1;
  list.id = "finder-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Results");
  for (const [k, v] of Object.entries({ role: "combobox", "aria-expanded": "true", "aria-controls": list.id, "aria-autocomplete": "list" })) input.setAttribute(k, v);

  function point(n, scroll) {
    const rows = [...list.children];
    on = rows.length ? (n + rows.length) % rows.length : -1;
    rows.forEach((r, i) => r.setAttribute("aria-selected", String(i === on)));
    if (on < 0) return input.removeAttribute("aria-activedescendant");
    const r = rows[on];
    input.setAttribute("aria-activedescendant", r.id);
    if (!scroll) return;
    if (r.offsetTop < list.scrollTop) list.scrollTop = r.offsetTop;
    else if (r.offsetTop + r.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = r.offsetTop + r.offsetHeight - list.clientHeight;
  }
  function show() {
    const text = input.value.trim();
    const found = text ? Zain.search(ITEMS, text) : ITEMS;
    title.textContent = !text ? "Everything" : found.length === 1 ? "1 result" : `${found.length} results`;
    list.replaceChildren(
      ...found.map((item, i) => {
        // Links to a place on this page are followed by js/motion.js.
        const a = make("a", { href: item.href, tabIndex: -1, onclick: () => dialog.close() }, make("b", { textContent: item.name }), make("span", { textContent: item.kind }));
        const li = make("li", { id: `finder-${i}`, onpointermove: () => on !== i && point(i) }, a);
        li.setAttribute("role", "option");
        return li;
      }),
    );
    list.scrollTop = 0;
    none.textContent = found.length ? "" : "Nothing found. Try a skill, like python, rust or react.";
    point(0);
  }
  input.oninput = show;
  input.onkeydown = (e) => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      point(e.key === "ArrowDown" ? on + 1 : on - 1, true);
    } else if (e.key === "Enter" && on >= 0) {
      e.preventDefault();
      list.children[on].firstChild.click();
    } else if (e.key === "Escape" && input.value) {
      e.preventDefault();
      input.value = "";
      show();
    }
  };
  const open = () => {
    if (dialog.open) return;
    input.value = "";
    show();
    dialog.showModal();
    input.focus();
  };
  for (const b of document.querySelectorAll("[data-open-launcher]")) b.onclick = open;
  dialog.onclick = (e) => e.target === dialog && dialog.close();
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open();
    }
  });

  // ---- Email ----
  // Phones open their mail app. On a computer that often does nothing, so offer every way there.
  const write = $("write");
  const copy = write.querySelector(".copy");
  const status = write.querySelector("[role=status]");
  const address = write.querySelector(".address").textContent;
  for (const a of document.querySelectorAll('a[href^="mailto:"]:not(.app-mail)'))
    a.addEventListener("click", (e) => {
      if (matchMedia("(pointer: coarse)").matches) return;
      e.preventDefault();
      copy.textContent = "Copy address";
      status.textContent = "";
      write.showModal();
    });
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(address);
      copy.textContent = status.textContent = "Copied";
    } catch {
      // Not allowed to copy: select it, so Ctrl C works.
      getSelection().selectAllChildren(write.querySelector(".address"));
      copy.textContent = status.textContent = "Press Ctrl C";
    }
  };
  write.querySelector(".shut").onclick = () => write.close();
  write.onclick = (e) => {
    if (e.target !== write) return;
    const r = write.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) write.close();
  };
})();
