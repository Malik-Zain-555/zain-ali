// Draws the Z of blocks. Writes assets/favicon.svg, and two pages to photograph for the PNG files:
//   node tools/icons.mjs <folder>          -> icon.html (512x512) and card.html (1200x630) in <folder>
//   node tools/icons.mjs <folder> --ico    -> favicon.ico from i16.png, i32.png and i48.png in <folder>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const dir = process.argv[2];
// Where the blocks sit on a 5 by 5 grid; the middle pair is laid like a brick.
const cells = [[0, 1, 2, 3, 4], [3, 4], [1.5, 2.5], [0, 1], [0, 1, 2, 3, 4]].flatMap((r, y) => r.map((x) => [x, y]));

if (process.argv[3] === "--ico") {
  const pngs = [16, 32, 48].map((s) => [s, readFileSync(`${dir}/i${s}.png`)]);
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let at = head.length;
  pngs.forEach(([s, b], i) => {
    const o = 6 + 16 * i;
    head[o] = head[o + 1] = s;
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(b.length, o + 8);
    head.writeUInt32LE(at, o + 12);
    at += b.length;
  });
  writeFileSync("favicon.ico", Buffer.concat([head, ...pngs.map((p) => p[1])]));
} else {
  // Every edge sits on a whole pixel at 16px, so the letter stays sharp in a browser tab.
  const d = "M3 3h10v4H9V5H3zM6 7h4v2H6zM3 9h4v2h6v2H3z";
  writeFileSync("assets/favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#ff3b1d"/><path d="${d}" fill="#0d0b0c"/></svg>\n`);
  // The large icon has room for real blocks: a lit top edge and a side.
  const block = ([x, y], s, o) => {
    const [X, Y, g, h] = [o + x * s, o + y * s, s * 0.05, s * 0.16];
    const w = s - g;
    return `<path d="M${X} ${Y + w}l${h} ${h}h${w}v${-w}l${-h} ${-h}z" fill="#7c1204"/><rect x="${X}" y="${Y}" width="${w}" height="${w}" rx="${s * 0.07}" fill="#0d0b0c"/><rect x="${X}" y="${Y}" width="${w}" height="${s * 0.07}" rx="${s * 0.035}" fill="#45383a"/>`;
  };
  const z = (s, o) => [...cells].reverse().map((c) => block(c, s, o)).join("");
  writeFileSync(`${dir}/icon.html`, `<body style="margin:0;background:#ff3b1d"><svg width="512" height="512" style="display:block">${z(64, 92)}</svg>`);
  const font = (n) => pathToFileURL(`assets/fonts/${n}.woff2`);
  writeFileSync(`${dir}/card.html`, `<style>@font-face{font-family:A;src:url(${font("anybody")});font-weight:100 900;font-stretch:50% 150%}@font-face{font-family:B;src:url(${font("archivo")});font-weight:100 900}
body{margin:0;width:1200px;height:630px;background:#ff3b1d;color:#0d0b0c;position:relative;overflow:hidden;font:500 34px/1.3 B}svg{position:absolute;right:56px;top:52px}h1{position:absolute;left:44px;bottom:40px;margin:0;font:800 304px/.8 A;letter-spacing:-.045em;white-space:nowrap}p{position:absolute;left:60px;top:52px;margin:0;width:560px}</style>
<p>Full stack and mobile developer moving into AI engineering</p><svg width="250" height="250">${z(47, 2)}</svg><h1>Zain Ali</h1>`);
}
