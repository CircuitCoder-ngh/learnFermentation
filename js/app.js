/* Brine & Bubbles: page behavior, charts, and the printable booklet. */
(function () {
  'use strict';

  const RECIPES = window.RECIPES || [];
  const CATS = window.CATEGORIES || [];
  const byId = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
  const LEVEL = { 1: 'Easy', 2: 'Moderate' };
  const BASE_TITLE = document.title;

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const WARN = '<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 19 18H1Z" fill="currentColor"/><path d="M10 8v4.5M10 14.6v.6" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';

  /* ───────── Recipe markup (shared by the dialog and the booklet) ───────── */

  function media(r, opts = {}) {
    if (r.photo) return `<img src="${esc(r.photo)}" alt="${esc(r.photoAlt || r.title)}" loading="lazy">`;
    return Art.jar(r.art, { seed: r.id, ...opts });
  }

  function ingredientList(items) {
    const li = (it) => `<li>${it[0] ? `<b>${it[0]}</b> ` : ''}${it[1]}</li>`;
    if (items.length && items[0].group) {
      return items.map((g) => `<h4 class="ing-group">${g.group}</h4><ul class="ingredients">${g.items.map(li).join('')}</ul>`).join('');
    }
    return `<ul class="ingredients">${items.map(li).join('')}</ul>`;
  }

  function recipeHTML(r, o = {}) {
    const hid = o.headingId ? ` id="${o.headingId}"` : '';
    const nIng = r.ingredients.reduce((n, it) => n + (it.group ? it.items.length + 1 : 1), 0);
    return `<article class="recipe${nIng > 7 ? ' ing-long' : ''}" data-id="${r.id}" style="--tint:${r.tint}">
      <header class="recipe-head">
        <div class="recipe-art">${media(r)}</div>
        <div class="recipe-intro">
          ${o.num ? `<span class="tape-no">No. ${o.num}</span>` : ''}
          <h2 class="recipe-name"${hid}>${r.title}</h2>
          <p class="recipe-blurb">${r.blurb}</p>
          <dl class="facts">
            <div><dt>Hands-on</dt><dd>${r.active}</dd></div>
            <div><dt>Ferment</dt><dd>${r.time}</dd></div>
            <div><dt>Makes</dt><dd>${r.yield}</dd></div>
            <div><dt>Level</dt><dd>${LEVEL[r.level] || ''}</dd></div>
          </dl>
        </div>
      </header>
      <div class="recipe-body">
        <div class="recipe-side">
          <h3>Ingredients</h3>
          ${ingredientList(r.ingredients)}
          ${r.equipment ? `<h3>Equipment</h3><ul class="equipment">${r.equipment.map((e) => `<li>${e}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="recipe-main">
          <h3>Method</h3>
          <ol class="steps">${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        </div>
      </div>
      <div class="notes">
        <section class="note note-working"><h4>It’s working when</h4><ul>${r.working.map((x) => `<li>${x}</li>`).join('')}</ul></section>
        <section class="note note-safety"><h4>${WARN}Safety</h4><p>${r.safety}</p></section>
        <section class="note note-trouble"><h4>If something seems off</h4><dl>${r.trouble.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl></section>
        ${r.variations ? `<section class="note note-try"><h4>Try next</h4><ul>${r.variations.map((x) => `<li>${x}</li>`).join('')}</ul></section>` : ''}
      </div>
    </article>`;
  }

  /* ───────── Hero shelf ───────── */

  function renderShelf() {
    const el = $('#shelf-jars');
    if (!el) return;
    const ids = ['sauerkraut', 'kombucha', 'kimchi', 'gingerbeer', 'kvass', 'pickles', 'hotsauce', 'lemons', 'waterkefir'];
    el.innerHTML = ids.filter((id) => byId[id]).map((id) => {
      const r = byId[id];
      return `<a class="shelf-jar" href="#recipe/${id}" aria-label="${esc(r.title)} recipe" title="${esc(r.title)}">${Art.jar(r.art, { seed: id, crop: true })}</a>`;
    }).join('');
  }

  /* ───────── Recipe grid and filters ───────── */

  function renderCards() {
    const grid = $('#recipe-grid');
    if (!grid) return;
    grid.innerHTML = RECIPES.map((r) => `
      <a class="card" href="#recipe/${r.id}" data-cat="${r.cat}" style="--tint:${r.tint}">
        <div class="card-art">${media(r)}</div>
        <h3>${r.title}</h3>
        <p>${r.short}</p>
        <p class="card-meta"><span class="lvl lvl-${r.level}">${LEVEL[r.level]}</span><span>${r.time.split(',')[0]}</span></p>
      </a>`).join('');

    const filters = $('#filters');
    const count = (id) => RECIPES.filter((r) => r.cat === id).length;
    filters.innerHTML =
      `<button type="button" class="chip" aria-pressed="true" data-cat="all">All <span class="count">${RECIPES.length}</span></button>` +
      CATS.map((c) => `<button type="button" class="chip" aria-pressed="false" data-cat="${c.id}">${c.name} <span class="count">${count(c.id)}</span></button>`).join('');
    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      $$('.chip', filters).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const cat = btn.dataset.cat;
      $$('.card', grid).forEach((card) => { card.hidden = cat !== 'all' && card.dataset.cat !== cat; });
    });
  }

  /* ───────── Recipe dialog, with #recipe/id links ───────── */

  const dlg = $('#sheet');
  let currentId = null;

  function openRecipe(id) {
    const r = byId[id];
    if (!r || !dlg) return;
    currentId = id;
    const i = RECIPES.indexOf(r), prev = RECIPES[i - 1], next = RECIPES[i + 1];
    $('#sheet-content').innerHTML = recipeHTML(r, { headingId: 'sheet-title' }) +
      `<nav class="sheet-nav" aria-label="More recipes">
        ${prev ? `<a href="#recipe/${prev.id}" class="sheet-prev"><span>Previous</span>${prev.title}</a>` : '<span></span>'}
        ${next ? `<a href="#recipe/${next.id}" class="sheet-next"><span>Next</span>${next.title}</a>` : ''}
      </nav>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    $('#sheet-content').focus({ preventScroll: true });
    document.title = `${r.title.replace(/&amp;/g, '&')} | Brine & Bubbles`;
  }

  function route() {
    const m = location.hash.match(/^#recipe\/([\w-]+)/);
    if (m && byId[m[1]]) openRecipe(m[1]);
    else if (dlg && dlg.open) dlg.close();
  }

  function initDialog() {
    if (!dlg) return;
    dlg.addEventListener('close', () => {
      document.title = BASE_TITLE;
      if (location.hash.startsWith('#recipe/')) history.replaceState(null, '', location.pathname + location.search + '#recipes');
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $('#sheet-close').addEventListener('click', () => dlg.close());
    $('#sheet-print').addEventListener('click', () => {
      const metric = ['a4', 'a5'].includes(readOptions().size);
      printNow({ ids: [currentId], single: true, size: metric ? 'a4' : 'letter' });
    });
    window.addEventListener('hashchange', route);
    route();
  }

  /* ───────── Salt calculator ───────── */

  function teaspoons(grams) {
    const t = Math.round((grams / 6) * 4) / 4; // fine sea salt ≈ 6 g per tsp
    const frac = (n) => {
      const whole = Math.floor(n), rem = n - whole;
      const f = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[rem] || '';
      return (whole ? String(whole) : '') + f || '0';
    };
    if (t <= 0) return '';
    if (t < 3) return `${frac(t)} tsp`;
    const tb = Math.floor(t / 3), rest = Math.round((t - tb * 3) * 4) / 4;
    return `${tb} Tbsp` + (rest ? ` + ${frac(rest)} tsp` : '');
  }

  function initCalc() {
    const form = $('#calc');
    if (!form) return;
    const w = $('#calc-w'), unit = $('#calc-unit'), pct = $('#calc-pct');
    const pctOut = $('#calc-pct-out'), out = $('#calc-result'), hint = $('#calc-hint'), label = $('#calc-w-label');
    const UNITS = {
      dry: [['g', 'grams', 1], ['kg', 'kilograms', 1000], ['lb', 'pounds', 453.6], ['oz', 'ounces', 28.35]],
      brine: [['ml', 'ml', 1], ['l', 'liters', 1000], ['cup', 'cups', 236.6], ['qt', 'quarts', 946.4]],
    };
    const RANGE = { dry: { min: 1.5, max: 3, step: 0.25, value: 2 }, brine: { min: 2, max: 6, step: 0.5, value: 3.5 } };
    let mode = 'dry';

    function update() {
      const u = UNITS[mode].find((x) => x[0] === unit.value) || UNITS[mode][0];
      const amount = Math.max(0, parseFloat(w.value) || 0);
      const p = parseFloat(pct.value);
      const grams = amount * u[2] * (p / 100);
      pctOut.textContent = `${+p.toFixed(2)}%${mode === 'brine' ? ' brine' : ''}`;
      out.textContent = `${grams < 10 ? (Math.round(grams * 10) / 10) : Math.round(grams)} g salt`;
      hint.textContent = grams > 0 ? `About ${teaspoons(grams)} of fine sea salt` : 'Enter an amount above';
    }
    function setMode(m) {
      mode = m;
      label.textContent = m === 'dry' ? 'Weight of prepared vegetables' : 'Water for the brine';
      unit.innerHTML = UNITS[m].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
      const r = RANGE[m];
      pct.min = r.min; pct.max = r.max; pct.step = r.step; pct.value = r.value;
      w.value = 1000;
      update();
    }
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => { if (e.target.name === 'mode') setMode(e.target.value); else update(); });
    form.addEventListener('change', (e) => { if (e.target === unit) update(); });
    setMode('dry');
  }

  /* ───────── Charts ───────── */

  const SVGNS = 'http://www.w3.org/2000/svg';

  function phChart(host) {
    const data = [[0, 6.2], [1, 5.6], [2, 4.8], [3, 4.3], [4, 4.0], [5, 3.8], [7, 3.6], [10, 3.5], [14, 3.4]];
    const W = 560, H = 300, m = { l: 42, r: 16, t: 28, b: 40 };
    const x = (d) => m.l + (d / 14) * (W - m.l - m.r);
    const y = (p) => m.t + ((7 - p) / 4) * (H - m.t - m.b);
    let g = '';
    g += `<rect x="${m.l}" y="${y(7)}" width="${W - m.l - m.r}" height="${y(4.6) - y(7)}" class="c-zone"/>`;
    for (const p of [3, 4, 5, 6, 7]) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(p)}" y2="${y(p)}" class="c-grid"/><text x="${m.l - 10}" y="${y(p) + 4}" text-anchor="end" class="c-tick">${p}</text>`;
    for (let d = 0; d <= 14; d += 2) g += `<text x="${x(d)}" y="${H - m.b + 20}" text-anchor="middle" class="c-tick">${d}</text>`;
    g += `<text x="${W - m.r}" y="${H - 4}" text-anchor="end" class="c-axis">days</text>`;
    g += `<text x="${m.l - 10}" y="${m.t - 14}" text-anchor="end" class="c-axis">pH</text>`;
    g += `<text x="${W - m.r - 6}" y="${y(7) + 20}" text-anchor="end" class="c-zone-label">Not yet acidic enough to be protected</text>`;
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(4.6)}" y2="${y(4.6)}" class="c-limit"/>`;
    g += `<text x="${W - m.r - 6}" y="${y(4.6) + 18}" text-anchor="end" class="c-limit-label">pH 4.6: botulism can’t grow below this line</text>`;
    const line = data.map(([d, p], i) => `${i ? 'L' : 'M'}${x(d)},${y(p)}`).join('');
    g += `<path d="${line}" class="c-line"/>`;
    g += data.map(([d, p]) => `<circle cx="${x(d)}" cy="${y(p)}" r="4" class="c-dot"/>`).join('');
    g += `<g class="c-hover" visibility="hidden"><line class="c-cross" y1="${m.t}" y2="${H - m.b}"/><circle r="6" class="c-hot"/></g>`;
    g += `<rect class="c-hit" x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" fill="transparent"/>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="c-svg" role="img" aria-label="Line chart: sauerkraut pH starts near 6.2, drops below 4.6 by day 3, and settles around 3.4 by day 14.">${g}</svg><div class="c-tip" hidden></div>
      <table class="sr-only"><caption>Sauerkraut pH by day</caption><tr><th>Day</th><th>pH</th></tr>${data.map(([d, p]) => `<tr><td>${d}</td><td>${p}</td></tr>`).join('')}</table>`;

    const svg = host.querySelector('svg'), hover = svg.querySelector('.c-hover'), tip = host.querySelector('.c-tip');
    const cross = hover.querySelector('.c-cross'), hot = hover.querySelector('.c-hot');
    const move = (ev) => {
      const pt = svg.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      let best = data[0];
      for (const d of data) if (Math.abs(x(d[0]) - loc.x) < Math.abs(x(best[0]) - loc.x)) best = d;
      const [d, p] = best;
      cross.setAttribute('x1', x(d)); cross.setAttribute('x2', x(d));
      hot.setAttribute('cx', x(d)); hot.setAttribute('cy', y(p));
      hover.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = `<b>Day ${d}</b> pH ${p.toFixed(1)}${p <= 4.6 ? '<span class="tip-ok">Protected</span>' : ''}`;
      const box = svg.getBoundingClientRect();
      const px = (x(d) / W) * box.width, py = (y(p) / H) * box.height;
      tip.style.left = `${Math.min(Math.max(px, 60), box.width - 60)}px`;
      tip.style.top = `${py}px`;
    };
    const leave = () => { hover.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', leave);
  }

  function rangesChart(host) {
    const rows = [
      ['Kombucha', 2.5, 3.5], ['Sour pickles', 3.2, 3.6], ['Sauerkraut', 3.3, 3.6], ['Hot sauce', 3.3, 3.8],
      ['Kimchi', 3.8, 4.4], ['Yogurt and kefir', 4.0, 4.6], ['Fresh cabbage', 5.2, 6.3, true], ['Fresh milk', 6.5, 6.8, true],
    ];
    const W = 460, rowH = 27, top = 8, L = 128, Rr = 448;
    const H = top + rows.length * rowH + 34;
    const x = (p) => L + ((p - 2) / 5) * (Rr - L);
    let g = `<rect x="${x(4.6)}" y="${top - 4}" width="${Rr - x(4.6)}" height="${rows.length * rowH + 4}" class="c-zone"/>`;
    for (const p of [2, 3, 4, 5, 6, 7]) g += `<line x1="${x(p)}" x2="${x(p)}" y1="${top - 4}" y2="${top + rows.length * rowH}" class="c-grid"/><text x="${x(p)}" y="${H - 14}" text-anchor="middle" class="c-tick">${p}</text>`;
    g += `<line x1="${x(4.6)}" x2="${x(4.6)}" y1="${top - 4}" y2="${top + rows.length * rowH + 4}" class="c-limit"/><text x="${x(4.6)}" y="${H - 1}" text-anchor="middle" class="c-limit-label">4.6</text>`;
    rows.forEach(([name, a, b, fresh], i) => {
      const cy = top + i * rowH + rowH / 2;
      g += `<text x="${L - 10}" y="${cy + 4}" text-anchor="end" class="c-label${fresh ? ' c-label-fresh' : ''}">${name}</text>`;
      g += `<rect x="${x(a)}" y="${cy - 5}" width="${Math.max(x(b) - x(a), 10)}" height="10" rx="5" class="${fresh ? 'c-bar-fresh' : 'c-bar'}"><title>${name}: pH ${a}–${b}</title></rect>`;
    });
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="c-svg" role="img" aria-label="Range chart of typical pH: kombucha 2.5 to 3.5, sour pickles 3.2 to 3.6, sauerkraut 3.3 to 3.6, hot sauce 3.3 to 3.8, kimchi 3.8 to 4.4, yogurt and kefir 4.0 to 4.6. Fresh cabbage is 5.2 to 6.3 and fresh milk 6.5 to 6.8.">${g}</svg>`;
  }

  /* ───────── Art placeholders ───────── */

  function fillArt() {
    $$('[data-art]').forEach((el) => {
      const [kind, arg] = el.dataset.art.split(':');
      if (kind === 'microbe') el.innerHTML = Art.microbe(arg);
      if (kind === 'surface') el.innerHTML = Art.surface(arg);
    });
    $$('[data-chart="ph"]').forEach(phChart);
    $$('[data-chart="ranges"]').forEach(rangesChart);
  }

  /* ───────── Booklet ───────── */

  const SIZES = { half: ['5.5in', '8.5in'], a5: ['148mm', '210mm'], letter: ['8.5in', '11in'], a4: ['210mm', '297mm'] };

  function pageRule(size) {
    const [w, h] = SIZES[size];
    const small = size === 'half' || size === 'a5';
    const margin = small ? '0.5in 0.5in 0.6in' : '0.7in 0.75in 0.8in';
    return `@page { size: ${w} ${h}; margin: ${margin};
        @bottom-center { content: counter(page); font-family: Karla, Arial, sans-serif; font-size: 8pt; color: #4E6660; } }
      @page bleed { margin: 0; @bottom-center { content: none; } }
      :root { --pw: ${w}; --ph: ${h}; }`;
  }

  /* A row of jars that all share one scale. `total` is the row width in jar-drawing units. */
  function shelfJarsHTML(ids, cls, total) {
    return ids.filter((id) => byId[id]).map((id) => {
      const svg = Art.jar(byId[id].art, { seed: id, crop: true });
      const w = +(svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/) || [0, 140])[1];
      return `<div class="${cls}" style="width:${(w / total * 100).toFixed(2)}%">${svg}</div>`;
    }).join('');
  }

  const COVER_ROWS = [['sauerkraut', 'kombucha', 'kimchi', 'gingerbeer'], ['kvass', 'pickles', 'hotsauce', 'lemons']];

  function coverHTML(o) {
    const rows = COVER_ROWS;
    return `<section class="bk-cover bk-bleed">
      <div class="bk-cover-text">
        <h1 class="bk-title">Brine &amp; Bubbles</h1>
        <p class="bk-sub">A little book of home fermentation</p>
        ${o.to ? `<p class="bk-cover-for">Made for ${esc(o.to)}</p>` : ''}
      </div>
      ${rows.map((ids) => `<div class="bk-shelf">${shelfJarsHTML(ids, 'bk-jar', 600)}</div><div class="bk-plank"></div>`).join('')}
    </section>`;
  }

  function noteHTML(o) {
    const has = o.to || o.from || o.msg;
    return `<section class="bk-note">
      ${has ? `<div class="bk-dedication">
        ${o.to ? `<p class="bk-for">For ${esc(o.to)}</p>` : ''}
        ${o.msg ? `<p class="bk-msg">${esc(o.msg).replace(/\n/g, '<br>')}</p>` : ''}
        ${o.from ? `<p class="bk-from">From ${esc(o.from)}</p>` : ''}
      </div>` : ''}
      <div class="bk-howto">
        <h2>How to use this book</h2>
        <p>Read part one before your first batch. It’s short, and it covers the handful of rules that keep ferments safe and tasty.</p>
        <p>Then pick a recipe from part two. Sauerkraut, carrot sticks, and water kefir are the gentlest places to start.</p>
        <p>Write down what you try in the ferment log at the back, so your best batches can be repeated.</p>
        <h3>The rules in one breath</h3>
        <ol class="bk-rules">
          <li>Weigh your salt: 2% of the vegetables’ weight.</li>
          <li>Keep everything under the brine.</li>
          <li>Ferment somewhere cool-ish and out of the sun.</li>
          <li>Sour and bubbly is good. Fuzzy, slimy, or rotten goes in the bin.</li>
          <li>Move it to the fridge when you like the taste.</li>
        </ol>
      </div>
    </section>`;
  }

  function tocHTML(chosen, nums, o) {
    const groups = CATS.map((c) => {
      const rs = chosen.filter((r) => r.cat === c.id);
      if (!rs.length) return '';
      return `<h4>${c.name}</h4><ol class="toc-list">${rs.map((r) => `<li><span class="toc-no">${nums.get(r.id)}</span>${r.title}</li>`).join('')}</ol>`;
    }).join('');
    return `<section class="bk-toc">
      <h2>Contents</h2>
      <div class="toc-part">
        <h3>Part one: the science, in brief</h3>
        <ul class="toc-plain"><li>How fermentation works</li><li>Inventing your own</li><li>Staying safe</li></ul>
      </div>
      ${chosen.length ? `<div class="toc-part"><h3>Part two: recipes</h3><p class="toc-hint">Recipes are numbered; look for the number at the top of each one.</p>${groups}</div>` : ''}
      ${o.journal ? '<div class="toc-part"><h3>Ferment log</h3></div>' : ''}
    </section>`;
  }

  function dividerHTML(chosen, nums) {
    return `<section class="bk-divider">
      <h2>Part two<span>Recipes</span></h2>
      <div class="bk-jar-grid">${chosen.map((r) => `<figure><div class="bk-mini">${Art.jar(r.art, { seed: r.id, crop: true, tape: false })}</div><figcaption><b>${nums.get(r.id)}</b>${r.title}</figcaption></figure>`).join('')}</div>
    </section>`;
  }

  function partOneHTML() {
    return `<section class="bk-divider bk-divider-one">
      <h2>Part one<span>The science, in brief</span></h2>
      <div class="bk-scope-row">
        <div>${Art.microbe('lab')}</div><div>${Art.microbe('yeast')}</div><div>${Art.microbe('aab')}</div>
      </div>
    </section>`;
  }

  function journalHTML(size) {
    const rows = Array.from({ length: size === 'half' || size === 'a5' ? 13 : 15 }, () => '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('');
    const page = `<section class="bk-journal">
      <h2>Ferment log</h2>
      <table class="log"><thead><tr><th>Started</th><th>What’s in the jar</th><th>Salt or sugar</th><th>Notes</th><th>Ready</th></tr></thead><tbody>${rows}</tbody></table>
    </section>`;
    return page + page;
  }

  function backHTML(o) {
    const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
    const url = o.url || (/^https?:/.test(location.protocol) && !local ? location.origin + location.pathname : '');
    return `<section class="bk-back bk-bleed">
      <div class="bk-back-jar">${Art.jar(byId.sauerkraut ? byId.sauerkraut.art : RECIPES[0].art, { seed: 'sauerkraut', crop: true, tape: false })}</div>
      <div class="bk-back-text">
        <p class="bk-back-line">When in doubt, throw it out.<br>When it bubbles, taste it.</p>
        ${url ? `<p class="bk-url">${esc(url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</p>` : ''}
        ${o.from ? `<p class="bk-made">Put together by ${esc(o.from)}</p>` : ''}
      </div>
    </section>`;
  }

  function prepare(o) {
    const size = SIZES[o.size] ? o.size : 'half';
    const root = document.documentElement;
    root.dataset.page = size;
    root.classList.toggle('print-single', !!o.single);
    $('#page-rule').textContent = pageRule(size);
    const chosen = RECIPES.filter((r) => (o.ids || []).includes(r.id));
    const nums = new Map(chosen.map((r, i) => [r.id, i + 1]));
    $('#bk-front').innerHTML = o.single ? '' : coverHTML(o) + noteHTML(o) + tocHTML(chosen, nums, o) + partOneHTML();
    $('#print-recipes').innerHTML = (o.single || !chosen.length ? '' : dividerHTML(chosen, nums)) +
      chosen.map((r) => recipeHTML(r, { num: o.single ? null : nums.get(r.id) })).join('');
    $('#bk-back').innerHTML = o.single ? '' : (o.journal ? journalHTML(size) : '') + backHTML(o);
  }

  function readOptions() {
    const sizeEl = $('input[name="size"]:checked');
    return {
      ids: $$('#pick-recipes input:checked').map((i) => i.value),
      size: sizeEl ? sizeEl.value : 'half',
      journal: $('#opt-journal') ? $('#opt-journal').checked : true,
      to: ($('#ded-to') || {}).value?.trim() || '',
      from: ($('#ded-from') || {}).value?.trim() || '',
      msg: ($('#ded-msg') || {}).value?.trim() || '',
    };
  }

  let prepared = false;
  function printNow(o) {
    prepare(o);
    prepared = true;
    window.print();
  }
  window.addEventListener('beforeprint', () => { if (!prepared) prepare(readOptions()); });
  window.addEventListener('afterprint', () => {
    prepared = false;
    document.documentElement.classList.remove('print-single');
  });

  function initMaker() {
    const box = $('#pick-recipes');
    if (!box) return;
    box.innerHTML = CATS.map((c) => `<div class="pick-group"><h3>${c.name}</h3>${RECIPES.filter((r) => r.cat === c.id).map((r) =>
      `<label class="check check-light"><input type="checkbox" value="${r.id}" checked><span>${r.title}</span></label>`).join('')}</div>`).join('');
    const countEl = $('#pick-count');
    const updateCount = () => {
      const n = $$('input:checked', box).length;
      countEl.textContent = `${n} of ${RECIPES.length} selected`;
      if (n) $('#maker-error').textContent = '';
    };
    box.addEventListener('change', updateCount);
    $('#pick-all').addEventListener('click', () => { $$('input', box).forEach((i) => { i.checked = true; }); updateCount(); });
    $('#pick-none').addEventListener('click', () => { $$('input', box).forEach((i) => { i.checked = false; }); updateCount(); });
    const RATIO = { half: 5.5 / 8.5, a5: 148 / 210, letter: 8.5 / 11, a4: 210 / 297 };
    const cpPage = $('#cp-page'), cpFor = $('#cp-for');
    if (cpPage) {
      $('#cp-shelf').innerHTML = COVER_ROWS.map((ids) => `<div class="cp-row">${shelfJarsHTML(ids, 'cp-jar', 600)}</div><div class="cp-plank"></div>`).join('');
      const syncCover = () => {
        const o = readOptions();
        cpPage.style.setProperty('--ar', RATIO[o.size] || RATIO.half);
        cpFor.textContent = o.to ? `Made for ${o.to}` : '';
      };
      $('#maker').addEventListener('input', syncCover);
      $('#maker').addEventListener('change', syncCover);
      syncCover();
    }
    $('#print-booklet').addEventListener('click', () => {
      const o = readOptions();
      if (!o.ids.length) { $('#maker-error').textContent = 'Choose at least one recipe to print.'; return; }
      printNow(o);
    });
    updateCount();
  }

  // For scripted PDF builds (tools/build-pdf.mjs): build the booklet and keep it for the next print.
  window.BrineBooklet = {
    prepare(o) { prepare(o); prepared = true; },
    recipes: RECIPES.map((r) => r.id),
  };

  renderShelf();
  renderCards();
  fillArt();
  initCalc();
  initMaker();
  initDialog();
})();
