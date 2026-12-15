/*
  Brine & Bubbles: illustration kit.
  Draws jars, bottles, microbes, and jar-top views as inline SVG strings,
  so the site needs no image files. Everything is seeded, so each recipe's
  jar looks the same on every visit and in print.
*/
(function () {
  'use strict';

  let uid = 0;
  const GROUND = 246; // y of the surface jars stand on
  const CX = 105;     // jar center line

  function rng(seed) {
    let h = 2166136261 >>> 0;
    const s = String(seed);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const r1 = (v) => Math.round(v * 10) / 10;
  const pick = (R, arr) => arr[Math.floor(R() * arr.length)];

  /* Vessel shapes, drawn in a 240 × 280 box (viewBox y from -24). */
  const VESSELS = {
    mason: { d: 'M66,64H144V74C144,84 165,86 165,104V224Q165,246 143,246H67Q45,246 45,224V104C45,86 66,84 66,74Z', x0: 45, x1: 165, neck: 74, shoulder: 104, cap: 'lid', capY: 40, cx0: 60, cx1: 150 },
    tall: { d: 'M70,46H140V56C140,64 158,66 158,82V224Q158,246 136,246H74Q52,246 52,224V82C52,66 70,64 70,56Z', x0: 52, x1: 158, neck: 56, shoulder: 82, cap: 'lid', capY: 22, cx0: 64, cx1: 146 },
    wide: { d: 'M60,114H150V122C150,130 172,132 172,146V228Q172,246 154,246H56Q38,246 38,228V146C38,132 60,130 60,122Z', x0: 38, x1: 172, neck: 122, shoulder: 146, cap: 'lid', capY: 90, cx0: 54, cx1: 156 },
    crock: { d: 'M54,64H156V72C156,80 178,82 178,98V226Q178,246 158,246H52Q32,246 32,226V98C32,82 54,80 54,72Z', x0: 32, x1: 178, neck: 72, shoulder: 98, cap: 'cloth' },
    swing: { d: 'M95,54H115V76C115,96 140,104 140,128V228Q140,246 122,246H88Q70,246 70,228V128C70,104 95,96 95,76Z', x0: 70, x1: 140, neck: 76, shoulder: 128, cap: 'swing' },
    woozy: { d: 'M98,58H112V94C112,106 132,110 132,124V230Q132,246 116,246H94Q78,246 78,230V124C78,110 98,106 98,94Z', x0: 78, x1: 132, neck: 94, shoulder: 124, cap: 'screw' },
  };

  const LIDS = {
    silver: ['#C6CFCA', '#98A59E', '#DCE3DF'],
    gold: ['#D9B65E', '#B08C38', '#E9CD7C'],
    white: ['#F1EFE8', '#CDC8BA', '#FBFAF6'],
  };

  function bumpyTop(R, xa, xb, y, ybot) {
    let d = `M${xa},${ybot}V${r1(y)}`;
    for (let x = xa; x < xb; x += 12) d += `Q${r1(x + 6)},${r1(y - 4 + R() * 5)} ${r1(x + 12)},${r1(y + (R() - 0.5) * 4)}`;
    return d + `V${ybot}Z`;
  }

  function lemonSlice(cx, cy, r, rot) {
    let segs = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rot;
      segs += `M${r1(cx)},${r1(cy)}L${r1(cx + Math.cos(a) * (r - 4))},${r1(cy + Math.sin(a) * (r - 4))}`;
    }
    return `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" fill="#EDBB28"/>` +
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r - 2.5)}" fill="#FBF1C9"/>` +
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r - 4)}" fill="#F8DE7E"/>` +
      `<path d="${segs}" stroke="#FBF1C9" stroke-width="1.5"/>` +
      `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="2.2" fill="#FBF1C9"/>`;
  }

  /* What goes inside the jar. b = { x0, x1, y0 (liquid top), y1 (floor) } */
  const CONTENTS = {
    shred(R, b, c) {
      const top = b.y0 + (c.gap ?? 14);
      let s = `<path d="${bumpyTop(R, b.x0 - 6, b.x1 + 6, top, b.y1 + 6)}" fill="${c.colors[0]}"/>`;
      const n = Math.round(((b.x1 - b.x0) * (b.y1 - top)) / (c.density || 48));
      for (let i = 0; i < n; i++) {
        const x = b.x0 - 6 + R() * (b.x1 - b.x0 + 12);
        const y = top + 4 + R() * (b.y1 - top);
        const len = 10 + R() * 16, a = (R() - 0.5) * 1.5;
        const dx = Math.cos(a) * len * (R() < 0.5 ? -1 : 1), dy = Math.sin(a) * len;
        const bend = (R() - 0.5) * 9;
        const col = c.colors[1 + Math.floor(R() * (c.colors.length - 1))];
        s += `<path d="M${r1(x)},${r1(y)}q${r1(dx / 2)},${r1(dy / 2 + bend)} ${r1(dx)},${r1(dy)}" stroke="${col}" stroke-width="${r1(2.2 + R() * 1.8)}" fill="none" stroke-linecap="round"/>`;
      }
      return s;
    },
    chunks(R, b, c) {
      const [a, z] = c.size || [12, 20];
      const top = c.upto ? b.y1 - c.upto * (b.y1 - b.y0) : b.y0 + (c.gap ?? 10);
      const step = ((a + z) / 2) * 0.78;
      let s = '';
      for (let y = b.y1 - step * 0.3; y > top + step * 0.3; y -= step) {
        for (let x = b.x0 + step * 0.4; x < b.x1; x += step) {
          if (R() < 0.08) continue;
          const w = a + R() * (z - a), h = a + R() * (z - a) * 0.75;
          const cx = x + (R() - 0.5) * step * 0.5, cy = y + (R() - 0.5) * step * 0.4;
          s += `<rect x="${r1(cx - w / 2)}" y="${r1(cy - h / 2)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(Math.min(w, h) * 0.32)}" fill="${pick(R, c.colors)}" transform="rotate(${r1(R() * 80 - 40)} ${r1(cx)} ${r1(cy)})"/>`;
        }
      }
      return s;
    },
    sticks(R, b, c) {
      const top = b.y0 + (c.gap ?? 10), w = c.w || 11;
      let s = '';
      for (let x = b.x0 + 1; x < b.x1 - 3; x += w + 2) {
        const t = top + R() * 16, ww = w - R() * 2.5;
        s += `<rect x="${r1(x)}" y="${r1(t)}" width="${r1(ww)}" height="${r1(b.y1 - t + 8)}" rx="${r1(ww / 2)}" fill="${R() < 0.5 ? c.color : c.color2}"/>`;
        for (let k = 0; k < 4; k++) {
          const yy = t + 14 + R() * (b.y1 - t - 20);
          s += `<path d="M${r1(x + 2)},${r1(yy)}h${r1(ww * 0.45)}" stroke="#000" stroke-opacity=".12" stroke-width="1.2" stroke-linecap="round"/>`;
        }
        s += `<path d="M${r1(x + ww * 0.3)},${r1(t + 7)}V${r1(b.y1 - 6)}" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>`;
      }
      return s;
    },
    cukes(R, b) {
      const top = b.y0 + 8, w = 23;
      let s = '';
      for (let x = b.x0 + 1; x < b.x1 - 6; x += w + 1.5) {
        let y = b.y1 + 4;
        while (y - 36 > top) {
          const h = 58 + R() * 34, yt = Math.max(top, y - h);
          s += `<rect x="${r1(x)}" y="${r1(yt)}" width="${w}" height="${r1(y - yt)}" rx="11" fill="${R() < 0.5 ? '#4D7C2E' : '#5A8A35'}"/>`;
          s += `<path d="M${r1(x + 7)},${r1(yt + 8)}V${r1(y - 8)}M${r1(x + 15)},${r1(yt + 10)}V${r1(y - 10)}" stroke="#9DBF6A" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`;
          for (let k = 0; k < 5; k++) s += `<circle cx="${r1(x + 3 + R() * (w - 6))}" cy="${r1(yt + 6 + R() * (y - yt - 12))}" r="1.3" fill="#2F5419"/>`;
          y = yt - 2;
        }
      }
      return s;
    },
    dill(R, b) {
      let s = '';
      for (let k = 0; k < 3; k++) {
        const x = b.x0 + 14 + R() * (b.x1 - b.x0 - 28), top = b.y0 + 14 + R() * 30;
        const lean = (R() - 0.5) * 18;
        s += `<path d="M${r1(x)},${b.y1}Q${r1(x + lean)},${r1((b.y1 + top) / 2)} ${r1(x + lean / 2)},${r1(top)}" stroke="#3E6B26" stroke-width="1.8" fill="none"/>`;
        for (let y = top + 6; y < b.y1 - 24; y += 9) {
          const f = (y - top) / (b.y1 - top);
          const px = x + lean / 2 + (lean / 2) * f;
          for (const d of [-1, 1]) s += `<path d="M${r1(px)},${r1(y)}l${r1(d * (6 + R() * 6))},${r1(-4 - R() * 5)}" stroke="#5E9238" stroke-width="1.2" stroke-linecap="round"/>`;
        }
      }
      return s;
    },
    cloves(R, b, c) {
      let s = '';
      const top = b.y0 + (c.gap ?? 14);
      const st = c.stroke || '#CDBB8C';
      for (let i = 0; i < (c.n || 4); i++) {
        const x = b.x0 + 12 + R() * (b.x1 - b.x0 - 24), y = top + 6 + R() * (b.y1 - top - 14);
        const sc = 0.9 + R() * 0.5, rot = R() * 360;
        s += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)}) scale(${r1(sc)})"><path d="M0,-11C7,-5 8,6 0,11C-6,7 -7,-4 0,-11Z" fill="${c.color || '#F3EAD0'}" stroke="${st}" stroke-width="1.2"/><path d="M0,-8C3,-3 3,4 0,8" stroke="${st}" stroke-width="1" fill="none"/></g>`;
      }
      return s;
    },
    seeds(R, b, c) {
      let s = '';
      const top = b.y0 + (c.gap ?? 16);
      for (let i = 0; i < (c.n || 10); i++) {
        s += `<ellipse cx="${r1(b.x0 + 6 + R() * (b.x1 - b.x0 - 12))}" cy="${r1(top + R() * (b.y1 - top - 4))}" rx="${r1(1.4 + R())}" ry="${r1(1 + R() * 0.6)}" fill="${c.color}"/>`;
      }
      return s;
    },
    flecks(R, b, c) {
      let s = '';
      const top = b.y0 + (c.gap ?? 12);
      for (let i = 0; i < (c.n || 10); i++) {
        const x = b.x0 + 6 + R() * (b.x1 - b.x0 - 16), y = top + R() * (b.y1 - top - 6), w = 5 + R() * 5;
        s += `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="3" rx="1.5" fill="${pick(R, c.colors)}" transform="rotate(${r1(R() * 180)} ${r1(x + w / 2)} ${r1(y + 1.5)})"/>`;
      }
      return s;
    },
    lemons(R, b) {
      let s = '';
      const top = b.y0 + 12;
      for (let y = b.y1 - 14; y > top + 8; y -= 30) {
        for (let x = b.x0 + 18; x < b.x1 - 6; x += 34) {
          s += lemonSlice(x + (R() - 0.5) * 10, y + (R() - 0.5) * 8, 16 + R() * 5, R() * 0.8);
        }
      }
      return s;
    },
    coins(R, b, c) {
      let s = '';
      for (let i = 0; i < (c.n || 4); i++) {
        const x = b.x0 + 14 + R() * (b.x1 - b.x0 - 28), y = b.y0 + 30 + R() * (b.y1 - b.y0 - 50);
        s += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(8 + R() * 3)}" ry="${r1(6 + R() * 2)}" fill="#F2DFA4" stroke="#CFAE6A" stroke-width="1.2"/><circle cx="${r1(x - 2)}" cy="${r1(y - 1)}" r="1" fill="#CFAE6A"/><circle cx="${r1(x + 3)}" cy="${r1(y + 1)}" r="1" fill="#CFAE6A"/>`;
      }
      return s;
    },
    grains(R, b, c) {
      let s = '';
      const atTop = c.at === 'top';
      for (let k = 0; k < (c.clusters || 7); k++) {
        const cx = b.x0 + 14 + R() * (b.x1 - b.x0 - 28);
        const cy = atTop ? b.y0 + 5 + R() * 9 : b.y1 - 8 - R() * 14;
        for (let i = 0; i < 6; i++) {
          s += `<circle cx="${r1(cx + (R() - 0.5) * 16)}" cy="${r1(cy + (R() - 0.5) * 10)}" r="${r1(3 + R() * 3.5)}" fill="${c.color}" fill-opacity="${c.opacity ?? 0.88}" stroke="${c.stroke || 'none'}" stroke-width="1"/>`;
        }
      }
      return s;
    },
    floaters(R, b, c) {
      let s = '';
      for (let i = 0; i < (c.n || 2); i++) {
        const x = b.x0 + 26 + R() * (b.x1 - b.x0 - 52);
        s += `<g transform="translate(${r1(x)} ${r1(b.y0 + 9)}) scale(1 .55)">${lemonSlice(0, 0, 14, R())}</g>`;
      }
      return s;
    },
    scoby(R, b) {
      const y = b.y0 - 1;
      let d = `M${b.x0 - 8},${y}H${b.x1 + 8}V${y + 12}`;
      for (let x = b.x1 + 8; x > b.x0 - 8; x -= 10) d += `Q${r1(x - 5)},${r1(y + 14 + R() * 5)} ${r1(x - 10)},${r1(y + 11 + R() * 3)}`;
      let s = `<path d="${d}Z" fill="#E8D6A6" stroke="#C8AE73" stroke-width="1.2"/>`;
      s += `<path d="M${b.x0 - 8},${y + 4}H${b.x1 + 8}" stroke="#F4E8C6" stroke-width="2"/>`;
      for (let i = 0; i < 7; i++) {
        const x = b.x0 + 10 + R() * (b.x1 - b.x0 - 20), l = 10 + R() * 26;
        s += `<path d="M${r1(x)},${r1(y + 13)}q${r1((R() - 0.5) * 8)},${r1(l / 2)} ${r1((R() - 0.5) * 6)},${r1(l)}" stroke="#6E4518" stroke-opacity=".5" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      }
      return s;
    },
    starter(R, b) {
      const y = b.y0, mid = (b.x0 + b.x1) / 2;
      let s = `<path d="M${b.x0 - 6},${b.y1 + 6}V${y + 12}Q${mid},${y - 14} ${b.x1 + 6},${y + 12}V${b.y1 + 6}Z" fill="#E9D7AE"/>`;
      for (let i = 0; i < 64; i++) {
        const x = b.x0 + 4 + R() * (b.x1 - b.x0 - 8), yy = y + 16 + R() * (b.y1 - y - 18), r = 1.2 + R() * 3.6;
        s += `<circle cx="${r1(x)}" cy="${r1(yy)}" r="${r1(r)}" fill="#CBB07C"/><circle cx="${r1(x - r * 0.3)}" cy="${r1(yy - r * 0.3)}" r="${r1(r * 0.35)}" fill="#F6EBCF" fill-opacity=".8"/>`;
      }
      return s;
    },
    whey(R, b) {
      let s = `<rect x="${b.x0 - 6}" y="${b.y0}" width="${b.x1 - b.x0 + 12}" height="5" fill="#EEE6BE"/>`;
      for (let i = 0; i < 6; i++) {
        const x = b.x0 + 14 + R() * (b.x1 - b.x0 - 40), y = b.y0 + 20 + R() * (b.y1 - b.y0 - 34);
        s += `<path d="M${r1(x)},${r1(y)}q12,-4 24,0" stroke="#E8E3D2" stroke-width="2" fill="none" stroke-linecap="round"/>`;
      }
      return s;
    },
    cinnamon(R, b) {
      const x = b.x0 + 34, y = b.y0 + 44;
      return `<g transform="rotate(-24 ${x} ${y})"><rect x="${x}" y="${y}" width="58" height="9" rx="3" fill="#8A4B23"/><path d="M${x + 4},${y + 4.5}H${x + 54}" stroke="#B56A36" stroke-width="2"/></g>`;
    },
    foam(R, b, c) {
      let s = '';
      for (let x = b.x0; x < b.x1; x += 5) s += `<circle cx="${r1(x + R() * 4)}" cy="${r1(b.y0 + 1 + R() * 3)}" r="${r1(1.8 + R() * 2.4)}" fill="${c.color || '#FBF1DA'}" fill-opacity=".9"/>`;
      return s;
    },
    weight(R, b) {
      return `<rect x="${b.x0 + 9}" y="${r1(b.y0 + 11)}" width="${b.x1 - b.x0 - 18}" height="13" rx="5" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-opacity=".85" stroke-width="1.5"/>`;
    },
  };

  function bubbles(R, b, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const cx = b.x0 + 8 + R() * (b.x1 - b.x0 - 16);
      const cy = b.y0 + 10 + R() * (b.y1 - b.y0 - 18);
      const r = 1.6 + R() * 2.8;
      s += `<circle class="bub" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" style="--from:${r1(b.y1 - 6 - cy)}px;--to:${r1(b.y0 + 2 - cy)}px;--dur:${r1(2.6 + R() * 3.5)}s;--delay:-${r1(R() * 6)}s"/>`;
    }
    return s;
  }

  function highlights(v) {
    const narrow = v.x1 - v.x0 < 80;
    const xL = v.x0 + (narrow ? 8 : 11), top = v.shoulder + 6;
    return `<g stroke="#fff" stroke-linecap="round" fill="none">` +
      `<path d="M${xL},${top}V${GROUND - 24}" stroke-opacity=".55" stroke-width="${narrow ? 4 : 6}"/>` +
      `<path d="M${xL + (narrow ? 8 : 12)},${top}V${top + 22}" stroke-opacity=".45" stroke-width="${narrow ? 2.5 : 3}"/>` +
      `<path d="M${v.x1 - (narrow ? 7 : 10)},${top + 12}V${top + 60}" stroke-opacity=".3" stroke-width="3"/></g>`;
  }

  function airlock(y) {
    return `<rect x="101.5" y="${y - 22}" width="7" height="26" rx="2" fill="#E6F1ED" class="j-thin"/>` +
      `<rect x="88" y="${y - 46}" width="34" height="26" rx="6" fill="#fff" fill-opacity=".55" class="j-thin"/>` +
      `<rect x="90.5" y="${y - 32}" width="29" height="10" rx="3" fill="#A8D7CC"/>` +
      `<rect x="99" y="${y - 42}" width="12" height="17" rx="2" fill="none" class="j-thin"/>` +
      `<rect x="85" y="${y - 52}" width="40" height="8" rx="3" fill="#D3DCD7" class="j-thin"/>`;
  }

  const CAPS = {
    lid(v, spec) {
      const [band, line, top] = LIDS[spec.lid || 'silver'];
      const y = v.capY, x0 = v.cx0, w = v.cx1 - v.cx0;
      let s = spec.airlock ? airlock(y) : '';
      s += `<rect x="${x0}" y="${y + 4}" width="${w}" height="22" rx="4" fill="${band}" class="j-thin"/>`;
      for (let i = 0; i < 4; i++) s += `<path d="M${x0 + 3},${y + 10 + i * 4}H${x0 + w - 3}" stroke="${line}" stroke-width="1.3"/>`;
      s += `<rect x="${x0 + 5}" y="${y}" width="${w - 10}" height="7" rx="3" fill="${top}" class="j-thin"/>`;
      return { svg: s };
    },
    cloth(v, spec, id) {
      const col = spec.cloth || '#C2523F';
      const defs = `<pattern id="${id}g" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#FBF8F0"/><rect width="5" height="10" fill="${col}" fill-opacity=".5"/><rect width="10" height="5" fill="${col}" fill-opacity=".5"/></pattern>`;
      const svg = `<path d="M46,78Q42,50 105,48Q168,50 164,78L172,100Q163,93 157,99L155,80H55L53,99Q47,93 38,100Z" fill="url(#${id}g)" class="j-thin" stroke-linejoin="round"/>` +
        `<rect x="51" y="70" width="108" height="6" rx="3" fill="#B8463A"/>`;
      return { svg, defs };
    },
    swing() {
      return { svg: `<path d="M90,44L84,66L96,72M120,44L126,66L114,72" stroke="#8C9893" stroke-width="2" fill="none" stroke-linejoin="round"/>` +
        `<rect x="91" y="32" width="28" height="16" rx="4" fill="#F4F1E9" class="j-thin"/>` +
        `<rect x="93" y="47" width="24" height="5" rx="1.5" fill="#C2523F"/>` };
    },
    screw(v, spec) {
      let s = `<rect x="95" y="34" width="20" height="26" rx="3" fill="${spec.cap || '#C2523F'}" class="j-thin"/>`;
      for (let x = 98; x < 114; x += 3.2) s += `<path d="M${r1(x)},37V57" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>`;
      return { svg: s };
    },
  };

  function tapeLabel(v, text) {
    const narrow = v.x1 - v.x0 < 80;
    const w = narrow ? 48 : Math.min(96, v.x1 - v.x0 - 24), h = narrow ? 18 : 22;
    const cy = v.shoulder + (GROUND - v.shoulder) * 0.42;
    const x = CX - w / 2, y = r1(cy - h / 2);
    const d = `M${x},${y}H${x + w}L${x + w - 2},${r1(y + h * 0.25)}L${x + w},${r1(y + h * 0.5)}L${x + w - 2},${r1(y + h * 0.75)}L${x + w},${r1(y + h)}H${x}L${x + 2},${r1(y + h * 0.75)}L${x},${r1(y + h * 0.5)}L${x + 2},${r1(y + h * 0.25)}Z`;
    const fs = Math.min(narrow ? 9.5 : 12.5, (w - 10) / (text.length * 0.56));
    const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<g transform="rotate(-4 ${CX} ${r1(cy)})"><path d="${d}" fill="#EFE5C2"/><text x="${CX}" y="${r1(cy + fs * 0.36)}" text-anchor="middle" font-family="Caprasimo, 'Cooper Black', Georgia, serif" font-size="${r1(fs)}" fill="#2D3A33">${safe}</text></g>`;
  }

  /* Ingredients that sit beside the jar. Drawn around (0,0) = the ground. */
  const SIDES = {
    cabbage: () => `<circle cx="0" cy="-31" r="31" fill="#7DA545"/><circle cx="0" cy="-31" r="27" fill="#EEF3D2"/>` +
      `<g fill="none" stroke="#B9D07C" stroke-width="2.2" stroke-linecap="round"><path d="M-21,-18C-27,-36 -14,-52 2,-50C18,-48 24,-36 20,-24"/><path d="M-14,-16C-20,-32 -8,-44 4,-42C14,-40 18,-30 14,-20"/><path d="M-22,-30C-18,-44 -2,-50 12,-44"/><path d="M-6,-14C-10,-26 -2,-34 6,-32C12,-30 12,-22 8,-16"/></g>` +
      `<path d="M-4,-6L0,-30L4,-6Z" fill="#D5E3A2"/>`,
    chili: () => `<path d="M16,-20C2,-30 -26,-26 -40,-6C-38,-3 -33,-4 -29,-8C-16,-16 0,-12 16,-8Z" fill="#D63A25"/>` +
      `<path d="M8,-22C-6,-25 -20,-21 -30,-13" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
      `<path d="M14,-21C21,-22 24,-13 15,-8Z" fill="#4E7F2C"/><path d="M19,-16C25,-17 29,-24 31,-32" stroke="#4E7F2C" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    lemon: () => {
      let segs = '';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; segs += `M0,-22L${r1(Math.cos(a) * 17)},${r1(-22 + Math.sin(a) * 15)}`; }
      return `<ellipse cx="0" cy="-22" rx="24" ry="22" fill="#EDBA27"/><ellipse cx="0" cy="-22" rx="20.5" ry="18.5" fill="#FBF1C8"/><ellipse cx="0" cy="-22" rx="18" ry="16" fill="#F8DD7A"/><path d="${segs}" stroke="#FBF1C8" stroke-width="1.6"/><circle cx="0" cy="-22" r="2.5" fill="#FBF1C8"/>`;
    },
    garlic: () => `<path d="M0,-46L0,-56" stroke="#CFC3A3" stroke-width="3.5" stroke-linecap="round"/>` +
      `<path d="M0,-46C4,-40 6,-38 10,-34C24,-28 28,-12 18,-4C10,2 -10,2 -18,-4C-28,-12 -24,-28 -10,-34C-6,-38 -4,-40 0,-46Z" fill="#F4EEDF" stroke="#D3C7A8" stroke-width="1.5"/>` +
      `<g fill="none" stroke="#D3C7A8" stroke-width="1.3"><path d="M0,-40C-6,-28 -8,-12 -4,-1"/><path d="M0,-40C6,-28 8,-12 4,-1"/><path d="M-2,-37C-14,-28 -18,-14 -12,-3"/><path d="M2,-37C14,-28 18,-14 12,-3"/></g>` +
      `<path d="M-6,1l-2,3M0,2v3M6,1l2,3" stroke="#BFB394" stroke-width="1.2" stroke-linecap="round"/>`,
    ginger: () => `<path d="M-34,-8C-36,-16 -28,-22 -18,-20C-14,-30 -4,-32 2,-24C8,-34 22,-34 24,-24C32,-24 36,-16 32,-10C30,-2 18,0 10,-4C2,0 -8,-2 -12,-4C-20,0 -32,0 -34,-8Z" fill="#D8AE76" stroke="#AE8248" stroke-width="1.4"/>` +
      `<path d="M-18,-20C-16,-14 -16,-8 -18,-4M2,-24C4,-16 4,-10 2,-4M22,-24C20,-18 20,-12 22,-8" stroke="#B88A50" stroke-width="1.2" fill="none"/>` +
      `<ellipse cx="-33" cy="-9" rx="3" ry="6" fill="#F1DB95"/>`,
    beet: () => `<path d="M-1,-42L-14,-72M1,-42L18,-70" stroke="#9E2357" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M-14,-70C-22,-78 -30,-84 -34,-92C-20,-94 -12,-84 -12,-72Z" fill="#4C7F38"/><path d="M18,-68C22,-78 30,-86 38,-88C38,-76 30,-68 20,-66Z" fill="#5A8F40"/>` +
      `<path d="M0,-46C16,-46 24,-34 22,-22C20,-10 10,-4 2,-2L0,4L-2,-2C-10,-4 -20,-10 -22,-22C-24,-34 -16,-46 0,-46Z" fill="#8E1E4E"/>` +
      `<path d="M-12,-34C-14,-28 -14,-22 -12,-18" stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    carrot: () => `<path d="M20,-40L28,-62M22,-40L36,-56M24,-38L40,-46" stroke="#4E8A2E" stroke-width="3.5" stroke-linecap="round"/>` +
      `<path d="M14,-44C22,-46 30,-40 28,-32L-34,-2C-37,-2 -37,-6 -35,-8Z" fill="#EE8A2B"/>` +
      `<path d="M8,-36L12,-32M-4,-28L0,-24M-16,-20L-13,-17" stroke="#C8661A" stroke-width="1.5" stroke-linecap="round"/>`,
    cucumber: () => `<g transform="rotate(-10)"><rect x="-38" y="-20" width="70" height="20" rx="10" fill="#4D7C2E"/><path d="M-30,-14H24" stroke="#8DB35C" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round"/>` +
      `<circle cx="-20" cy="-8" r="1.3" fill="#2F5419"/><circle cx="-4" cy="-6" r="1.3" fill="#2F5419"/><circle cx="12" cy="-9" r="1.3" fill="#2F5419"/><circle cx="20" cy="-5" r="1.3" fill="#2F5419"/>` +
      `<path d="M32,-11l7,-2" stroke="#4E6B2A" stroke-width="3" stroke-linecap="round"/></g>`,
    pineapple: () => {
      let marks = '';
      for (let y = -50, row = 0; y <= -6; y += 8, row++) {
        for (let x = -14 + (row % 2) * 4.5; x <= 14; x += 9) {
          if ((x / 17) ** 2 + ((y + 28) / 26) ** 2 < 0.92) marks += `M${r1(x - 3)},${y}l3,3l3,-3`;
        }
      }
      return `<g fill="#4E8A3E"><path d="M0,-52L-4,-84L4,-58Z"/><path d="M-2,-52L-18,-78L-6,-55Z"/><path d="M2,-52L18,-80L6,-54Z"/><path d="M-3,-50L-24,-64L-6,-48Z"/><path d="M3,-50L24,-66L6,-48Z"/></g>` +
        `<ellipse cx="0" cy="-28" rx="19" ry="28" fill="#E2A62F"/><path d="${marks}" stroke="#B57A1D" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    wheat: () => {
      let s = '';
      const stalk = (dx, lean, h) => {
        let g = `<path d="M${dx},0C${dx + lean * 0.2},-30 ${dx + lean * 0.5},-60 ${dx + lean},-${h}" stroke="#C49A48" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
        for (let i = 0; i < 6; i++) {
          const t = 0.62 + i * 0.065, x = dx + lean * t, y = -h * t - 2;
          g += `<ellipse cx="${r1(x - 3.5)}" cy="${r1(y)}" rx="3" ry="6" fill="#DDB65E" stroke="#B48D3B" transform="rotate(-28 ${r1(x - 3.5)} ${r1(y)})"/>`;
          g += `<ellipse cx="${r1(x + 3.5)}" cy="${r1(y)}" rx="3" ry="6" fill="#DDB65E" stroke="#B48D3B" transform="rotate(28 ${r1(x + 3.5)} ${r1(y)})"/>`;
        }
        return g + `<ellipse cx="${dx + lean}" cy="-${h + 4}" rx="2.8" ry="6" fill="#DDB65E" stroke="#B48D3B"/>`;
      };
      s += stalk(-8, -4, 92) + stalk(6, 10, 80);
      return s;
    },
    glass: (spec) => {
      const col = spec.glass || spec.liquid || '#E3C27A';
      return `<path d="M-17,-52L17,-52L14,-2Q14,0 12,0L-12,0Q-14,0 -14,-2Z" fill="#fff" fill-opacity=".35"/>` +
        `<path d="M-15.8,-36L15.8,-36L14,-2Q14,0 12,0L-12,0Q-14,0 -14,-2Z" fill="${col}" fill-opacity=".92"/>` +
        `<path d="M-15.8,-36H15.8" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>` +
        `<g fill="#fff" fill-opacity=".5"><circle cx="-4" cy="-14" r="1.6"/><circle cx="5" cy="-24" r="1.3"/><circle cx="2" cy="-8" r="1.2"/><circle cx="-6" cy="-29" r="1.1"/></g>` +
        `<path d="M-17,-52L17,-52L14,-2Q14,0 12,0L-12,0Q-14,0 -14,-2Z" fill="none" class="j-line" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<path d="M-11,-46L-9.6,-8" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>`;
    },
    spoon: () => `<g transform="rotate(-14)"><rect x="-46" y="-9" width="50" height="6" rx="3" fill="#C99A62"/><ellipse cx="16" cy="-7" rx="16" ry="10" fill="#D7AA70"/><ellipse cx="16" cy="-9" rx="11" ry="6" fill="#FBF9F3"/></g>`,
  };

  /*
    jar(spec, opts)
      spec: the recipe's `art` object
      opts.seed   – string to seed the random layout (use the recipe id)
      opts.crop   – trim the viewBox to the vessel (no room for side items)
      opts.side   – false to leave out the ingredient beside the jar
      opts.tape   – false to leave off the masking-tape label
      opts.title  – accessible name; omit for decorative use
  */
  function jar(spec, opts = {}) {
    const id = 'bb' + (++uid);
    const v = VESSELS[spec.vessel] || VESSELS.mason;
    const R = rng(opts.seed || spec.tag || 'jar');
    const fill = spec.fill ?? 0.85;
    const y0 = r1(GROUND - fill * (GROUND - v.neck));
    const b = { x0: v.x0 + 2, x1: v.x1 - 2, y0, y1: GROUND - 2 };
    const opacity = spec.opacity ?? 0.88;

    let inner = `<rect x="0" y="-30" width="240" height="290" fill="#fff" fill-opacity=".3"/>`;
    if (spec.liquid) inner += `<rect x="0" y="${y0}" width="240" height="${r1(GROUND - y0 + 4)}" fill="${spec.liquid}" fill-opacity="${opacity}"/>`;
    for (const c of spec.contents || []) if (CONTENTS[c.t]) inner += CONTENTS[c.t](R, b, c, spec);
    if (spec.liquid && opacity < 1) inner += `<rect x="0" y="${y0}" width="240" height="7" fill="#fff" fill-opacity=".16"/>`;
    if (spec.liquid) inner += `<path d="M0,${y0}H240" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`;
    if (spec.bubbles) inner += bubbles(R, b, spec.bubbles);

    const cap = CAPS[v.cap](v, spec, id);
    const band = spec.band ? `<rect x="${v.x0 - 1}" y="${r1(y0 + 40)}" width="${v.x1 - v.x0 + 2}" height="5" rx="2" fill="#C2523F"/>` : '';
    const tape = spec.tag && opts.tape !== false ? tapeLabel(v, opts.label || spec.tag) : '';
    const sideFn = opts.side !== false && !opts.crop && spec.side && SIDES[spec.side];
    const side = sideFn ? `<g transform="translate(190 ${GROUND})">${sideFn(spec)}</g>` : '';
    const vb = opts.crop ? `${v.x0 - 10} -24 ${v.x1 - v.x0 + 20} 280` : '0 -24 240 280';
    const a11y = opts.title ? `role="img" aria-label="${opts.title.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';

    return `<svg class="jar-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" ${a11y} focusable="false">` +
      `<defs><clipPath id="${id}c"><path d="${v.d}"/></clipPath>${cap.defs || ''}</defs>` +
      `<ellipse class="j-shadow" cx="${CX}" cy="${GROUND + 2}" rx="${(v.x1 - v.x0) / 2 + 10}" ry="5"/>` +
      `<g clip-path="url(#${id}c)">${inner}</g>` +
      highlights(v) +
      `<path d="${v.d}" class="j-line" fill="none" stroke-width="3.5" stroke-linejoin="round"/>` +
      band + cap.svg + tape + side + `</svg>`;
  }

  /* Microscope views of the three main microbe groups. */
  const MICROBE_COLORS = { lab: ['#A9C86A', '#557D22'], yeast: ['#F2C871', '#A97416'], aab: ['#D89AB6', '#86325C'] };
  function microbe(kind) {
    const id = 'mc' + (++uid), R = rng(kind + 'scope');
    const [fillC, lineC] = MICROBE_COLORS[kind] || MICROBE_COLORS.lab;
    const placed = [];
    const spot = (minD) => {
      for (let tries = 0; tries < 60; tries++) {
        const x = 14 + R() * 92, y = 14 + R() * 92;
        if (placed.every(([px, py]) => (px - x) ** 2 + (py - y) ** 2 > minD * minD)) { placed.push([x, y]); return [x, y]; }
      }
      const x = 14 + R() * 92, y = 14 + R() * 92; placed.push([x, y]); return [x, y];
    };
    let cells = '';
    if (kind === 'lab') {
      for (let k = 0; k < 7; k++) {
        let [x, y] = spot(26);
        const a = R() * Math.PI, len = 1 + Math.floor(R() * 3);
        for (let i = 0; i < len; i++) {
          cells += `<rect x="${r1(x - 13)}" y="${r1(y - 4.5)}" width="26" height="9" rx="4.5" fill="${fillC}" stroke="${lineC}" stroke-width="1.5" transform="rotate(${r1((a * 180) / Math.PI)} ${r1(x)} ${r1(y)})"/>`;
          x += Math.cos(a) * 28; y += Math.sin(a) * 28;
        }
      }
    } else if (kind === 'yeast') {
      for (let k = 0; k < 8; k++) {
        const [x, y] = spot(26), a = R() * 180;
        const bud = R() < 0.55 ? `<ellipse cx="14" cy="0" rx="5.5" ry="4.5" fill="${fillC}" stroke="${lineC}" stroke-width="1.5"/>` : '';
        cells += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">${bud}<ellipse rx="12" ry="9.5" fill="${fillC}" stroke="${lineC}" stroke-width="1.5"/><circle cx="-3" cy="-1" r="3.2" fill="#fff" fill-opacity=".5"/></g>`;
      }
    } else {
      for (let k = 0; k < 16; k++) {
        const [x, y] = spot(16), a = R() * 180;
        const tail = R() < 0.4 ? `<path d="M7,0q4,-3 8,0t8,0" stroke="${lineC}" stroke-width="1" fill="none"/>` : '';
        cells += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">${tail}<rect x="-7" y="-3.2" width="14" height="6.4" rx="3.2" fill="${fillC}" stroke="${lineC}" stroke-width="1.3"/></g>`;
      }
    }
    let grid = '';
    for (let i = 20; i < 120; i += 20) grid += `M${i},0V120M0,${i}H120`;
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs><clipPath id="${id}"><circle cx="60" cy="60" r="55"/></clipPath></defs>` +
      `<circle cx="60" cy="60" r="55" fill="#FBFDFC"/><g clip-path="url(#${id})"><path d="${grid}" stroke="#DCE8E3" stroke-width=".8"/>${cells}</g>` +
      `<circle cx="60" cy="60" r="55" fill="none" class="m-ring" stroke-width="5"/></svg>`;
  }

  /* Looking down into a jar: kahm yeast vs mold. */
  function surface(kind) {
    const R = rng(kind + 'top');
    let s = '';
    for (let i = 0; i < 18; i++) {
      const x = 22 + R() * 76, y = 22 + R() * 76, a = R() * Math.PI;
      s += `<path d="M${r1(x)},${r1(y)}l${r1(Math.cos(a) * 12)},${r1(Math.sin(a) * 12)}" stroke="#C3CB78" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    if (kind === 'kahm') {
      s += `<path d="M24,58C21,38 38,24 60,25C84,23 99,40 97,60C99,82 80,97 58,96C37,97 23,80 24,58Z" fill="#F6F3E6" fill-opacity=".96"/>`;
      s += `<path d="M30,44C34,40 34,48 40,44M46,34C52,30 50,40 58,36M66,32C70,36 74,30 80,36M32,62C38,58 36,68 44,64M52,52C58,46 60,58 66,52M74,50C80,46 82,56 88,52M36,80C42,76 44,84 50,80M58,72C62,66 66,76 72,70M62,88C68,84 70,92 76,86M82,70C86,66 88,74 92,70" stroke="#D9D2B8" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    } else {
      const colonies = [[44, 46, 13, '#5E8E86'], [76, 70, 11, '#F4F4EF'], [72, 38, 7, '#36443A'], [42, 80, 7, '#C98AA0']];
      for (const [x, y, r, col] of colonies) {
        let fuzz = '';
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * Math.PI * 2 + R() * 0.2, r0 = r * 0.5, r2 = r * (1.15 + R() * 0.3);
          fuzz += `M${r1(x + Math.cos(a) * r0)},${r1(y + Math.sin(a) * r0)}L${r1(x + Math.cos(a) * r2)},${r1(y + Math.sin(a) * r2)}`;
        }
        s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><path d="${fuzz}" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r1(r * 0.45)}" fill="#000" fill-opacity=".12"/>`;
      }
    }
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
      `<circle cx="60" cy="60" r="57" fill="#E6EEEA"/><circle cx="60" cy="60" r="48" fill="#D9DE97"/>${s}` +
      `<circle cx="60" cy="60" r="51.5" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5"/>` +
      `<circle cx="60" cy="60" r="57" fill="none" class="m-ring" stroke-width="2.5"/></svg>`;
  }

  window.Art = { jar, microbe, surface };
})();
