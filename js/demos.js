// The two demos in the AI section: the Sahi Daam price check and the fake news quiz.
(() => {
  const $ = (id) => document.getElementById(id);

  // Sahi Daam: a table of the trained model's own predictions.
  {
    const D = SAHI_DAAM;
    const fill = (el, items, chosen) => el.replaceChildren(...items.map(([value, text]) => new Option(text, value, false, value === chosen)));
    fill($("p-loc"), Object.keys(D.prices).map((l) => [l, l]), "G-13");
    fill($("p-area"), D.areas.map((a, i) => [i, a % 20 ? `${a} marla` : `${a / 20} kanal (${a} marla)`]), D.areas.indexOf(10));
    fill($("p-beds"), D.beds.map((b, i) => [i, b]), D.beds.indexOf(5));

    const fair = () => D.prices[$("p-loc").value][$("p-area").value][$("p-beds").value];

    function draw() {
      const f = fair();
      const ask = Number($("p-ask").value);
      const max = Number($("p-ask").max);
      const { diff, verdict } = Zain.priceCheck(ask, f, D.threshold);
      const at = (v) => `${Math.min(100, (v / max) * 100)}%`;
      $("p-askout").textContent = `${Zain.money(ask)} rupees`;
      $("p-ask").setAttribute("aria-valuetext", `${Zain.money(ask)} rupees`);
      $("p-band").style.left = at(f * (1 - D.error / 100));
      $("p-band").style.width = at((f * 2 * D.error) / 100);
      $("p-fair").style.left = at(f);
      $("p-verdict").textContent = {
        over: `Overpriced by ${Math.round(diff)}%`,
        under: `Cheap by ${Math.round(-diff)}%`,
        fair: "A fair price",
      }[verdict];
      $("p-note").textContent = `The model says ${Zain.money(f)}. With its usual 16% error, that means ${Zain.money(f * 0.84)} to ${Zain.money(f * 1.16)}, the shaded part.`;
    }
    function newHome() {
      $("p-ask").max = Math.ceil((fair() * 2) / 50) * 50;
      $("p-ask").value = fair() * 1.3;
      draw();
    }
    for (const id of ["p-loc", "p-area", "p-beds"]) $(id).onchange = newHome;
    $("p-ask").oninput = draw;
    $("price").onsubmit = (e) => e.preventDefault();
    newHome();
  }

  // Fake news: the three texts from the notebook, and what the model answered there.
  {
    // Only words from the model's ten strongest on each side.
    const REAL = /\b(said|on|washington|in|wednesday|thursday|tuesday|told|republican|minister)\b/gi;
    const FAKE = /\b(via|us|this|read|mr|just|that|gop|com|obama)\b/gi;
    const TEXTS = [
      { text: "WASHINGTON - The International Space Station orbits the Earth about once every 90 minutes, NASA officials said on Wednesday, adding that the crew sees around 16 sunrises and sunsets each day. An agency spokesman told reporters that the station has been continuously occupied since 2000.", said: "real", why: "And it is. True fact, written like a news agency.", words: REAL },
      { text: "READ: You won't BELIEVE this! The International Space Station goes around the Earth every 90 minutes and the crew sees 16 sunrises a day. Just in, via NASA. Image: NASA. Click here to read more and share with your friends.", said: "fake", why: "But it's the same true fact. Only the style changed.", words: FAKE },
      { text: "WASHINGTON - Astronomers said on Wednesday the Moon has moved about 10,000 km closer to the Earth this year, a shift that officials told reporters is causing stronger tides worldwide. A government spokesman said further measurements would be released on Thursday.", said: "real", why: "But I made it up. It only sounds like the news.", words: REAL },
    ];
    const box = $("quiz");
    let i = 0;
    let right = 0;
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text) e.textContent = text;
      return e;
    };
    const button = (text, run) => {
      const b = el("button", "", text);
      b.type = "button";
      b.onclick = run;
      return b;
    };
    const status = el("div");
    status.setAttribute("role", "status");

    function ask(focus) {
      const t = TEXTS[i];
      const pick = el("div", "pick");
      pick.append(button("Real", () => answer("real")), button("Fake", () => answer("fake")));
      status.replaceChildren();
      box.replaceChildren(el("p", "", `Text ${i + 1} of ${TEXTS.length}. What did the model call it?`), el("blockquote", "", t.text), pick, status);
      if (focus) pick.firstChild.focus();
    }
    function answer(guess) {
      const t = TEXTS[i];
      if (guess === t.said) right++;
      const quote = box.querySelector("blockquote");
      quote.replaceChildren();
      let from = 0;
      for (const m of t.text.matchAll(t.words)) {
        quote.append(t.text.slice(from, m.index), el("mark", "", m[0]));
        from = m.index + m[0].length;
      }
      quote.append(t.text.slice(from));
      status.append(el("p", "said", `The model said ${t.said}. ${t.why}`), el("p", "", `Marked: words it links with ${t.said} news.`));
      const pick = box.querySelector(".pick");
      const last = i === TEXTS.length - 1;
      if (last) status.append(el("p", "", `You read the model right ${right} of ${TEXTS.length} times. The model read the truth right 1 of 3.`));
      pick.replaceChildren(
        button(last ? "Start again" : "Next text", () => {
          i = last ? 0 : i + 1;
          if (last) right = 0;
          ask(true);
        }),
      );
      pick.firstChild.focus();
    }
    ask(false);
  }
})();
