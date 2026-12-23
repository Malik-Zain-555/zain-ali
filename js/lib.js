// Pure logic, no page access, so tests/lib.test.mjs can run it in Node.
globalThis.Zain = (() => {
  // birth is [year, month 1-12, day], compared in the visitor's local time.
  function age([y, m, d], now) {
    const before = now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d);
    return now.getFullYear() - y - (before ? 1 : 0);
  }

  function priceCheck(asking, fair, threshold) {
    const diff = Math.round(((asking - fair) / fair) * 1000) / 10;
    return { diff, verdict: diff > threshold ? "over" : diff < -threshold ? "under" : "fair" };
  }

  // 1 crore = 100 lakh = 10 million rupees
  function money(lakh) {
    return lakh < 100 ? `${Math.round(lakh)} lakh` : `${+(lakh / 100).toFixed(2)} crore`;
  }

  // Every typed word must start a word in the item. Matches in the name come first.
  function search(items, text) {
    const typed = text.toLowerCase().split(/[^\p{L}\p{N}#+.]+/u).filter(Boolean);
    if (!typed.length) return [];
    const starts = (hay, word) => hay.split(/[^\p{L}\p{N}#+.]+/u).some((w) => w.startsWith(word));
    return items
      .map((item, i) => {
        const name = item.name.toLowerCase();
        const all = `${name} ${item.words.toLowerCase()}`;
        if (!typed.every((w) => starts(all, w))) return null;
        const inName = typed.every((w) => starts(name, w));
        return { item, i, score: name.startsWith(typed[0]) && inName ? 2 : inName ? 1 : 0 };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map((r) => r.item);
  }

  return { age, priceCheck, money, search };
})();
