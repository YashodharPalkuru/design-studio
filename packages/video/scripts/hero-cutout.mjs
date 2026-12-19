// Hero cut-outs for the style scenes (`hero` / `images` props).
// Key a generated picture on a white background to a cut-out: flood-fill from the border through near-white pixels,
// make them transparent (soft edge), crop to the figure with a small margin. Inside whites (paper, shirt) stay.
// usage: node packages/video/scripts/hero-cutout.mjs in.png out.png [threshold=236] [sx,sy,fy]
// With sx,sy,fy (the front shoulder pin and the feet line, in source pixels) it frames a puppet the History Comic way:
// a 2:3 canvas, feet on the bottom edge, the shoulder pin at 45% across and 30% down.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const [inp, out, th = '236', pup] = process.argv.slice(2);
const exe = process.env.CHROME_PATH; // optional: a Chrome/Chromium binary; otherwise Playwright's own
const b = await chromium.launch(exe ? { executablePath: exe } : {});
const pg = await b.newPage();
const src = 'data:image/png;base64,' + readFileSync(inp).toString('base64');
const res = await pg.evaluate(async ([src, T, P]) => {
  const img = new Image(); img.src = src; await img.decode();
  const w = img.width, h = img.height, c = new OffscreenCanvas(w, h), x = c.getContext('2d');
  x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, w, h), p = d.data;
  const bg = new Uint8Array(w * h), lum = (i) => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
  const q = []; for (let i = 0; i < w; i++) q.push(i, (h - 1) * w + i); for (let j = 0; j < h; j++) q.push(j * w, j * w + w - 1);
  while (q.length) { const i = q.pop(); if (bg[i] || lum(i) < T) continue; bg[i] = 1; const X = i % w, Y = (i / w) | 0;
    if (X > 0) q.push(i - 1); if (X < w - 1) q.push(i + 1); if (Y > 0) q.push(i - w); if (Y < h - 1) q.push(i + w); }
  // soft edge: a figure pixel touching the background fades by how white it is
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < w * h; i++) {
    const X = i % w, Y = (i / w) | 0;
    if (bg[i]) { p[i * 4 + 3] = 0; continue; }
    const edge = (X > 0 && bg[i - 1]) || (X < w - 1 && bg[i + 1]) || (Y > 0 && bg[i - w]) || (Y < h - 1 && bg[i + w]);
    if (edge) p[i * 4 + 3] = Math.round(255 * Math.min(1, (255 - lum(i)) / (255 - T + 40)));
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  x.putImageData(d, 0, 0);
  if (P) { const [sx, sy, fy] = P, Hc = (fy - sy) / 0.7, Wc = Hc * 2 / 3; x0 = Math.round(sx - 0.45 * Wc); y0 = Math.round(sy - 0.3 * Hc); x1 = x0 + Math.round(Wc) - 1; y1 = y0 + Math.round(Hc) - 1; }
  else { const m = 8; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m); }
  const o = new OffscreenCanvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0);
  const blob = await o.convertToBlob({ type: 'image/png' }); const buf = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { b64: btoa(s), w: o.width, h: o.height, box: [x0, y0, x1, y1] };
}, [src, Number(th), pup ? pup.split(',').map(Number) : null]);
writeFileSync(out, Buffer.from(res.b64, 'base64'));
console.log(out, res.w + 'x' + res.h, 'box', res.box.join(','));
await b.close();
