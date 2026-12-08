/* Interfaz de la PWA: renderiza cada problema a partir de SD.PROBLEMS (models.js). */
(function () {
  'use strict';
  const SD = window.SD, fmt = SD.fmt;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stripHtml = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  const SCN_COLORS = ['var(--accent)', 'var(--s1)', 'var(--s2)'];
  const COL_COLORS = ['var(--accent)', 'var(--s1)', 'var(--c3)'];
  const DASH = ['', '7 4', '2 3'];

  const state = { id: null, vals: null, sim: null, tblScn: 0, dmode: 'forrester' };
  let deferredInstall = null;

  /* ───────── utilidades ───────── */
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }

  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }
  function themeToggle() {
    const cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next); lsSet('sd-theme', next);
  }

  /* ───────── navegación ───────── */
  function buildNav() {
    const n = $('#nav');
    n.innerHTML = SD.PROBLEMS.map(p => `<a href="#p${p.id}" data-id="p${p.id}"><b>P${p.id}</b>${esc(p.short)}</a>`).join('') +
      '<a href="#resumen" data-id="resumen"><b>Σ</b>Resumen</a>';
  }
  function route() {
    const h = (location.hash || '#p1').slice(1);
    const m = /^p(\d+)$/.exec(h);
    document.querySelectorAll('#nav a').forEach(a => a.removeAttribute('aria-current'));
    const act = document.querySelector(`#nav a[data-id="${h}"]`) || document.querySelector('#nav a[data-id="p1"]');
    if (act) { act.setAttribute('aria-current', 'page'); act.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    if (h === 'resumen') renderSummary();
    else renderProblem(m ? Math.min(10, Math.max(1, +m[1])) : 1);
    window.scrollTo(0, 0);
  }

  /* ───────── simulación ───────── */
  function validParams(pr, vals) {
    for (const v of vals) {
      if (!(v.dt > 0) || !(v.T > 0)) return 'El horizonte T y el paso Δt deben ser mayores que 0.';
      if (v.T / v.dt > 5000) return 'Demasiados pasos (T/Δt > 5,000). Aumenta Δt o reduce T.';
      for (const k in v) if (typeof v[k] !== 'number' || Number.isNaN(v[k])) return 'Hay un parámetro vacío o no numérico.';
    }
    return null;
  }
  function recompute() {
    const pr = SD.PROBLEMS[state.id - 1];
    const err = validParams(pr, state.vals);
    $('#err').textContent = err || '';
    if (err) return;
    state.sim = SD.simulate(pr, state.vals);
    renderOutputs();
  }

  /* ───────── gráfica SVG ───────── */
  function niceTicks(lo, hi, n = 5) {
    if (hi === lo) { hi = lo + 1; }
    const span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / mag, step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, t = [];
    for (let x = a; x <= b + step * 1e-6; x += step) t.push(+x.toFixed(10));
    return t;
  }
  const tickFmt = (v) => Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : (Math.abs(v) < 10 && v % 1 ? String(+v.toFixed(2)) : String(+v.toFixed(1)));

  function drawChart(host, pr, ch) {
    const { R, P } = state.sim, W = 720, H = 300, m = { l: 62, r: 16, t: 14, b: 40 };
    const multi = ch.cols.length > 1;
    const series = [];
    ch.cols.forEach((col, ci) => R.forEach((rows, si) => {
      series.push({ col, si, ci, pts: rows.map(r => [r.t, r[col]]), color: multi ? COL_COLORS[ci] : SCN_COLORS[si], dash: DASH[si],
        name: (multi ? (labelOf(pr, col) + ' · ') : '') + pr.scenarios[si].name });
    }));
    // en gráficas con varias variables y varios escenarios, se muestran todos los escenarios con distinto trazo
    const refMap = SD.refsOf(pr, P[0]);
    const refs = (ch.refs || []).map(r => ({ y: r.yk ? refMap[r.yk] : r.y, l: r.l })).filter(r => r.y !== undefined);
    let xs = [], ys = [];
    series.forEach(s => s.pts.forEach(([x, y]) => { xs.push(x); ys.push(y); }));
    const xmin = Math.min(...xs), xmax = Math.max(...xs);
    let ymin = Math.min(...ys), ymax = Math.max(...ys);
    const incl = refs.filter(r => r.y >= ymin - (ymax - ymin) * 0.5 && r.y <= ymax + (ymax - ymin) * 0.5).map(r => r.y);
    ymin = Math.min(ymin, ...incl); ymax = Math.max(ymax, ...incl);
    if (ymin >= 0 && ymin < 0.6 * ymax) ymin = 0;
    const ticks = niceTicks(ymin, ymax, 5);
    const y0 = ticks[0], y1 = ticks[ticks.length - 1];
    const X = (v) => m.l + (v - xmin) / (xmax - xmin || 1) * (W - m.l - m.r);
    const Y = (v) => H - m.b - (v - y0) / (y1 - y0 || 1) * (H - m.t - m.b);
    const xt = niceTicks(xmin, xmax, 6).filter(v => v >= xmin - 1e-9 && v <= xmax + 1e-9);
    let g = '';
    ticks.forEach(v => { g += `<line class="gridline" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="tk" x="${m.l - 7}" y="${Y(v) + 4}" text-anchor="end">${tickFmt(v)}</text>`; });
    xt.forEach(v => { g += `<line class="axis" x1="${X(v)}" x2="${X(v)}" y1="${H - m.b}" y2="${H - m.b + 4}"/><text class="tk" x="${X(v)}" y="${H - m.b + 17}" text-anchor="middle">${tickFmt(v)}</text>`; });
    g += `<line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}"/><line class="axis" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}"/>`;
    g += `<text class="tk" x="${(m.l + W - m.r) / 2}" y="${H - 5}" text-anchor="middle">${esc(pr.table[0][1])}</text>`;
    g += `<text class="tk" transform="translate(13 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${esc(ch.y)}</text>`;
    refs.forEach(r => { if (r.y >= y0 && r.y <= y1) g += `<line class="ref" x1="${m.l}" x2="${W - m.r}" y1="${Y(r.y)}" y2="${Y(r.y)}"/><text class="reft" x="${W - m.r - 4}" y="${Y(r.y) - 5}" text-anchor="end">${esc(r.l)}</text>`; });
    series.forEach(s => {
      const d = s.pts.map(([x, y], i) => (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1)).join('');
      g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linejoin="round"/>`;
      if (s.pts.length <= 62) s.pts.forEach(([x, y]) => { g += `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.2" fill="${s.color}"/>`; });
    });
    g += `<line id="hv" class="axis" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" style="display:none"/>`;
    g += `<rect id="hr" x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" fill="transparent"/>`;
    const legend = (multi ? ch.cols.map((c, i) => `<span><i class="sw" style="background:${COL_COLORS[i]}"></i>${esc(labelOf(pr, c))}</span>`).join('') +
      R.map((_, si) => `<span>${DASH[si] ? '┄' : '━'} ${esc(pr.scenarios[si].name)}</span>`).join('') :
      R.map((_, si) => `<span><i class="sw" style="background:${SCN_COLORS[si]}"></i>${esc(pr.scenarios[si].name)}</span>`).join(''));
    host.innerHTML = `<h4>${esc(ch.title)}</h4><div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ch.title)}">${g}</svg></div><div class="tip"></div><div class="legend">${legend}</div>`;
    // tooltip
    const svg = $('svg', host), tip = $('.tip', host), hv = $('#hv', svg), hr = $('#hr', svg);
    const tgrid = R[0].map(r => r.t);
    const move = (ev) => {
      const rect = svg.getBoundingClientRect(), px = (ev.clientX - rect.left) / rect.width * W;
      const tv = xmin + (px - m.l) / (W - m.l - m.r) * (xmax - xmin);
      let bi = 0; tgrid.forEach((t, i) => { if (Math.abs(t - tv) < Math.abs(tgrid[bi] - tv)) bi = i; });
      const x = X(tgrid[bi]); hv.setAttribute('x1', x); hv.setAttribute('x2', x); hv.style.display = '';
      tip.innerHTML = `<b>${esc(pr.table[0][1])} ${tickFmt(tgrid[bi])}</b><br>` + series.map(s => `<span style="color:${s.color}">●</span> ${esc(s.name.replace(/^(Base|What-If[^:]*)(:.*)?$/, '$1'))}: ${fmt(s.pts[bi][1], 2)}`).join('<br>');
      tip.style.display = 'block';
      const hb = host.getBoundingClientRect(); let left = ev.clientX - hb.left + 12; if (left + 190 > hb.width) left = ev.clientX - hb.left - 200;
      tip.style.left = Math.max(0, left) + 'px'; tip.style.top = (ev.clientY - hb.top + 12) + 'px';
    };
    hr.addEventListener('pointermove', move);
    hr.addEventListener('pointerleave', () => { tip.style.display = 'none'; hv.style.display = 'none'; });
  }
  function labelOf(pr, key) { const t = pr.table.find(c => c[0] === key); return t ? t[1] : key; }

  /* ───────── diagrama causal / Forrester ───────── */
  function diagramSVG(d, mode) {
    const N = {}; d.nodes.forEach(n => N[n.id] = n);
    const half = (n) => {
      const L = (n.l || '').length;
      if (mode === 'causal') return [L * 3.4 + 8, 10];
      if (n.t === 's') return [Math.max(54, L * 3.5 + 12), 20];
      if (n.t === 'f') return [11, 9];
      if (n.t === 'c') return [15, 10];
      return [L * 3.4 + 7, 9];
    };
    const edges = [];
    d.edges.forEach(e => {
      const a = N[e.a], b = N[e.b];
      if (mode === 'causal') {
        if (a.t === 'c' || b.t === 'c') return;
        if (e.k === 'm') {
          if (a.t === 'f' && b.t === 's') edges.push({ a: a.id, b: b.id, s: '+', c: 0 });
          else if (a.t === 's' && b.t === 'f') edges.push({ a: b.id, b: a.id, s: '-', c: 0 });
        } else edges.push(e);
      } else edges.push(e);
    });
    const geom = (e) => {
      const a = N[e.a], b = N[e.b], ha = half(a), hb = half(b);
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, c = e.c || 0;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, cx = mx + nx * c * 1.6, cy = my + ny * c * 1.6;
      const clip = (n, h, tx, ty) => { const ux = tx - n.x, uy = ty - n.y, l = Math.hypot(ux, uy) || 1, vx = ux / l, vy = uy / l; const t = Math.min(h[0] / (Math.abs(vx) || 1e-6), h[1] / (Math.abs(vy) || 1e-6)) + 3; return [n.x + vx * t, n.y + vy * t]; };
      const s = clip(a, ha, cx, cy), t = clip(b, hb, cx, cy);
      const lx = 0.25 * s[0] + 0.5 * cx + 0.25 * t[0], ly = 0.25 * s[1] + 0.5 * cy + 0.25 * t[1];
      const side = c === 0 ? 1 : Math.sign(c);
      return { d: `M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`, lx: lx + nx * 10 * side, ly: ly + ny * 10 * side };
    };
    let o = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker><marker id="am" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker></defs>`;
    let lab = '';
    edges.forEach(e => {
      const g = geom(e);
      if (e.k === 'm') {
        const tgt = N[e.b];
        o += `<path d="${g.d}" class="d-mat" ${(tgt.t === 's' || tgt.t === 'c') ? 'marker-end="url(#am)"' : ''}/>`;
      } else {
        o += `<path d="${g.d}" class="d-info" marker-end="url(#ah)"/>`;
        lab += `<circle class="d-lbg" cx="${g.lx.toFixed(1)}" cy="${g.ly.toFixed(1)}" r="7.5"/><text class="${e.s === '+' ? 'd-pos' : 'd-neg'}" x="${g.lx.toFixed(1)}" y="${(g.ly + 4.2).toFixed(1)}" text-anchor="middle">${e.s === '+' ? '+' : '−'}</text>`;
      }
    });
    let nodes = '';
    d.nodes.forEach(n => {
      const h = half(n);
      if (mode === 'causal') {
        if (n.t === 'c') return;
        nodes += `<text class="d-txt ${n.t === 'p' ? 'p' : n.t === 'a' ? 'a' : ''}" x="${n.x}" y="${n.y + 4}" text-anchor="middle" ${n.t === 's' ? 'font-weight="700"' : ''}>${esc(n.l)}</text>`;
        return;
      }
      if (n.t === 's') nodes += `<rect class="d-stock" x="${n.x - h[0]}" y="${n.y - h[1]}" width="${h[0] * 2}" height="${h[1] * 2}" rx="3"/><text class="d-txt" x="${n.x}" y="${n.y + 4}" text-anchor="middle" font-weight="600">${esc(n.l)}</text>`;
      else if (n.t === 'f') nodes += `<path class="d-valve" transform="translate(${n.x} ${n.y})" d="M-10 -8L10 8V-8L-10 8Z"/><circle cx="${n.x}" cy="${n.y - 14}" r="3" fill="none" stroke="var(--ink)" stroke-width="1.2"/>` + (n.lp === 't' ? `<text class="d-txt lbl" x="${n.x}" y="${n.y - 22}" text-anchor="middle">${esc(n.l)}</text>` : n.lp === 'r' ? `<text class="d-txt lbl" x="${n.x + 16}" y="${n.y + 4}">${esc(n.l)}</text>` : `<text class="d-txt lbl" x="${n.x}" y="${n.y + 26}" text-anchor="middle">${esc(n.l)}</text>`);
      else if (n.t === 'c') nodes += `<path class="d-cloud" transform="translate(${n.x} ${n.y})" d="M-11 4a6 6 0 0 1 2-11a8 8 0 0 1 15-1a6 6 0 0 1 5 12z"/>`;
      else nodes += `<text class="d-txt ${n.t === 'p' ? 'p' : 'a'}" x="${n.x}" y="${n.y + 4}" text-anchor="middle">${esc(n.l)}</text>`;
    });
    let loops = '';
    (d.loops || []).forEach(l => {
      const cls = l.l === 'R' ? 'R' : 'B';
      loops += `<circle class="d-${cls}" cx="${l.x}" cy="${l.y}" r="12"/><text class="d-${cls}t" x="${l.x}" y="${l.y + 4.2}">${l.l}</text>`;
      if (l.n) loops += `<text class="d-txt lbl" x="${l.x}" y="${l.y + 26}" text-anchor="middle">${esc(l.n)}</text>`;
    });
    return `<svg class="diag" viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="Diagrama ${mode === 'causal' ? 'causal' : 'de Forrester'}">${o}${lab}${nodes}${loops}</svg>`;
  }

  /* ───────── vistas ───────── */
  function renderProblem(id) {
    const pr = SD.PROBLEMS[id - 1];
    state.id = id; state.vals = SD.defaults(pr); state.tblScn = 0;
    const view = $('#view');
    view.innerHTML = `
      <div class="phead">
        <div class="kicker">Problema ${id} de 10</div>
        <h2>${esc(pr.title)}</h2>
        <div class="meta"><span class="tag loop">${esc(pr.tag)}</span><span class="tag">${esc(pr.hz)}</span></div>
      </div>
      <section class="card ctx"><h3>Contexto</h3><p>${esc(pr.context)}</p></section>
      <div class="grid2">
        <section class="card"><h3>Parámetros y escenarios</h3>
          <div class="row"><button class="btn" id="reset">Restablecer valores del enunciado</button><span class="warn" id="err" role="alert"></span></div>
          <div class="ovx params"><table id="ptable"></table></div>
        </section>
        <section class="card"><h3>Clasificación de variables</h3>
          <div class="ovx"><table><thead><tr><th>Tipo</th><th>Variable</th><th>Unidad</th><th>Definición</th></tr></thead><tbody>
          ${pr.vars.map(v => `<tr><td><b>${esc(v[0])}</b></td><td>${esc(v[1])}</td><td>${esc(v[2])}</td><td>${esc(v[3])}</td></tr>`).join('')}
          </tbody></table></div>
        </section>
      </div>
      <div class="grid2">
        <section class="card"><h3>Ecuaciones (discretización de Euler)</h3><pre class="eq">${esc(pr.eqs.join('\n'))}</pre></section>
        <section class="card"><h3>Diagrama causal y de Forrester</h3>
          <div class="seg" role="group" aria-label="Tipo de diagrama"><button data-m="forrester" aria-pressed="true">Forrester</button><button data-m="causal" aria-pressed="false">Causal</button></div>
          <div id="diagram"></div>
          <div class="legend"><span>+ misma dirección</span><span>− dirección opuesta</span><span>R refuerzo · B balance</span></div>
        </section>
      </div>
      <section class="card"><h3>Simulación gráfica</h3><div class="charts" id="charts"></div></section>
      <section class="card"><h3>Respuestas a «Se solicita»</h3><div class="ans" id="answers"></div></section>
      <section class="card analysis"><h3>Análisis y recomendaciones</h3><div id="analysis"></div></section>
      <section class="card"><h3>Tabla de simulación</h3>
        <div class="row"><label for="tscn">Escenario:</label><select id="tscn">${pr.scenarios.map((s, i) => `<option value="${i}">${esc(s.name)}</option>`).join('')}</select>
          <button class="btn primary" id="dl">Descargar CSV</button><button class="btn" id="cp">Copiar CSV</button></div>
        <div class="tbl-scroll"><table id="simtable"></table></div>
      </section>
      <section class="card"><h3>Supuestos tomados</h3><ul class="assume">${pr.assumptions.map(a => `<li>${esc(a)}</li>`).join('')}</ul></section>
      <div class="row"><a class="btn" href="#p${id > 1 ? id - 1 : 10}">← Anterior</a><a class="btn" href="#p${id < 10 ? id + 1 : 1}">Siguiente →</a><a class="btn" href="#resumen">Resumen</a></div>`;
    buildParams(pr);
    $('#reset').onclick = () => { state.vals = SD.defaults(pr); buildParams(pr); recompute(); };
    view.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
      state.dmode = b.dataset.m; view.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#diagram').innerHTML = diagramSVG(pr.diagram, state.dmode);
    });
    $('#tscn').onchange = (e) => { state.tblScn = +e.target.value; renderTable(); };
    $('#dl').onclick = () => downloadCSV(pr);
    $('#cp').onclick = () => copyCSV(pr);
    $('#diagram').innerHTML = diagramSVG(pr.diagram, 'forrester');
    recompute();
  }

  function buildParams(pr) {
    const t = $('#ptable');
    const head = `<thead><tr><th>Parámetro</th>${pr.scenarios.map((s, i) => `<th class="num"><i class="sw" style="background:${SCN_COLORS[i]}"></i>${i === 0 ? 'Base' : 'What-If' + (pr.scenarios.length > 2 ? ' ' + 'AB'[i - 1] : '')}</th>`).join('')}</tr></thead>`;
    const body = pr.params.map(p => `<tr><td class="lbl">${esc(p.label)}<div class="u">${esc(p.unit)}</div></td>${pr.scenarios.map((s, i) =>
      `<td class="num"><input type="number" step="any" inputmode="decimal" id="in-${i}-${p.k}" data-s="${i}" data-k="${p.k}" value="${state.vals[i][p.k]}" aria-label="${esc(p.label)} (${esc(s.name)})" ${i && s.ov && p.k in s.ov && s.ov[p.k] !== p.v ? 'class="dirty"' : ''}></td>`).join('')}</tr>`).join('');
    t.innerHTML = head + '<tbody>' + body + '</tbody>';
    t.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
      const s = +inp.dataset.s, k = inp.dataset.k, v = parseFloat(inp.value);
      state.vals[s][k] = Number.isNaN(v) ? NaN : v;
      if (s === 0) { // los escenarios heredan el valor base de los parámetros que no sobrescriben
        pr.scenarios.forEach((sc, i) => { if (i && !(sc.ov && k in sc.ov)) { state.vals[i][k] = state.vals[0][k]; const el = $('#in-' + i + '-' + k); if (el) el.value = inp.value; } });
      }
      recompute();
    }));
  }

  function renderOutputs() {
    const pr = SD.PROBLEMS[state.id - 1], c = state.sim;
    const charts = $('#charts');
    if (!charts.children.length) pr.charts.forEach(() => { const d = document.createElement('div'); d.className = 'chartbox'; charts.appendChild(d); });
    pr.charts.forEach((ch, i) => drawChart(charts.children[i], pr, ch));
    $('#answers').innerHTML = pr.answers(c).map(a => `<div class="a"><div class="q">${esc(a.q)}</div><p>${a.a}</p></div>`).join('');
    $('#analysis').innerHTML = pr.analysis(c);
    renderTable();
  }
  function renderTable() {
    const pr = SD.PROBLEMS[state.id - 1], rows = state.sim.R[state.tblScn];
    $('#simtable').innerHTML = `<thead><tr>${pr.table.map(c => `<th class="num">${esc(c[1])}</th>`).join('')}</tr></thead><tbody>` +
      rows.map(r => `<tr>${pr.table.map(c => `<td class="num">${fmt(r[c[0]], c[2])}</td>`).join('')}</tr>`).join('') + '</tbody>';
  }

  function csvText(pr) {
    const R = state.sim.R, cols = pr.table;
    const head = [cols[0][1]];
    cols.slice(1).forEach(c => R.forEach((_, si) => head.push(`${c[1]} [${si === 0 ? 'Base' : 'What-If' + (R.length > 2 ? ' ' + 'AB'[si - 1] : '')}]`)));
    const q = (x) => /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
    const lines = [head.map(q).join(',')];
    R[0].forEach((r, i) => {
      const line = [r.t];
      cols.slice(1).forEach(c => R.forEach(rows => line.push(+rows[i][c[0]].toFixed(6))));
      lines.push(line.join(','));
    });
    return lines.join('\n');
  }
  function downloadCSV(pr) {
    try {
      const blob = new Blob(['﻿' + csvText(pr)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `problema_${pr.id}_simulacion.csv`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast('CSV generado. Si no se descargó, usa «Copiar CSV».');
    } catch (e) { copyCSV(pr); }
  }
  function copyCSV(pr) {
    const txt = csvText(pr);
    const fallback = () => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('CSV copiado'); } catch (e) { toast('No se pudo copiar el CSV'); } ta.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('CSV copiado. Pégalo en Excel o en un archivo .csv'), fallback); else fallback();
  }

  function renderSummary() {
    state.id = null;
    const view = $('#view');
    const items = SD.PROBLEMS.map(pr => {
      const c = SD.simulate(pr, SD.defaults(pr));
      return { pr, ans: pr.answers(c) };
    });
    view.innerHTML = `<div class="phead"><div class="kicker">Resumen para el informe</div><h2>Resultados de los 10 problemas</h2>
      <div class="meta"><span class="tag">Valores con los datos del enunciado</span></div></div>
      <div class="row"><button class="btn primary" id="csum">Copiar resumen como texto</button></div>
      <section class="card summary">${items.map(({ pr, ans }) => `<div class="sumitem"><h4><a href="#p${pr.id}" style="color:var(--accent)">Problema ${pr.id}</a> · ${esc(pr.title)}</h4><ul>${ans.map(a => `<li><b>${esc(a.q)}.</b> ${a.a}</li>`).join('')}</ul></div>`).join('')}</section>`;
    $('#csum').onclick = () => {
      const txt = items.map(({ pr, ans }) => `PROBLEMA ${pr.id}. ${pr.title}\n` + ans.map(a => `- ${a.q}: ${stripHtml(a.a)}`).join('\n')).join('\n\n');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('Resumen copiado'), () => toast('No se pudo copiar'));
      else toast('Tu navegador no permite copiar desde aquí');
    };
  }

  /* ───────── arranque ───────── */
  function init() {
    applyTheme(lsGet('sd-theme'));
    $('#theme').onclick = themeToggle;
    buildNav();
    window.addEventListener('hashchange', route);
    route();
    // PWA: instalación y modo sin conexión
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; $('#install').hidden = false; });
    $('#install').onclick = async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) { /* cancelado */ } deferredInstall = null; $('#install').hidden = true; };
    const net = () => { $('#net').hidden = navigator.onLine; };
    window.addEventListener('online', net); window.addEventListener('offline', net); net();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      try { navigator.serviceWorker.register('sw.js').then(r => { window.__swScope = r.scope; }).catch(() => { /* el entorno no permite service workers */ }); } catch (e) { /* idem */ }
    }
  }
  init();
})();
