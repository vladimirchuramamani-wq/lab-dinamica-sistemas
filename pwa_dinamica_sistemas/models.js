/* Modelos de Dinámica de Sistemas (método de Euler) — SIS-424-1 Ingeniería de Métodos
   Cada problema define: parámetros, escenarios, simulación, respuestas y análisis. */
(function (root) {
  'use strict';

  const fmt = (x, d = 2) => (x === null || x === undefined || Number.isNaN(x)) ? '–' :
    Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const B = (s) => '<b>' + s + '</b>';

  /* Integrador de Euler: N(t+Δt) = N(t) + [FE(t) − FS(t)]·Δt.
     step(t, s) devuelve { out: auxiliares/flujos a registrar, d: derivadas de cada nivel, post?: ajuste } */
  function run(T, dt, init, step, pre) {
    const n = Math.round(T / dt + 1e-9);
    const rows = [];
    const s = Object.assign({}, init);
    for (let i = 0; i <= n; i++) {
      const t = +(i * dt).toFixed(6);
      if (pre) pre(t, s);
      const r = step(t, s, i);
      rows.push(Object.assign({ t }, s, r.out));
      if (i < n) {
        for (const k in r.d) s[k] += r.d[k] * dt;
        if (r.post) r.post(s);
      }
    }
    return rows;
  }
  const at = (rows, t) => rows.find(r => Math.abs(r.t - t) < 1e-9);
  const peak = (rows, k) => rows.reduce((b, r) => (r[k] > b[k] ? r : b), rows[0]);
  const trough = (rows, k, t0 = 0) => rows.filter(r => r.t >= t0).reduce((b, r) => (r[k] < b[k] ? r : b));
  const first = (rows, f) => rows.find(f);

  const P = []; // lista de problemas

  /* ───────────────────────── PROBLEMA 1 ───────────────────────── */
  P.push({
    id: 1, short: 'SaaS viral', title: 'Crecimiento viral de usuarios en una plataforma SaaS',
    tag: 'Bucle de refuerzo (R)', hz: 'T = 24 meses · Δt = 1 mes',
    context: 'Una startup boliviana lanza una plataforma SaaS de gestión académica. Cada usuario activo invita a nuevos usuarios mediante un programa de referidos, y existe una tasa constante de cancelación de cuentas (churn).',
    params: [
      { k: 'U0', label: 'Usuarios activos iniciales', unit: 'usuarios', v: 500 },
      { k: 'ka', label: 'Tasa de adquisición por referidos', unit: 'mes⁻¹', v: 0.15 },
      { k: 'kc', label: 'Tasa de cancelación (churn)', unit: 'mes⁻¹', v: 0.05 },
      { k: 'kc2', label: 'Churn a partir del mes de cambio', unit: 'mes⁻¹', v: 0.05 },
      { k: 'mes', label: 'Mes en que cambia el churn', unit: 'mes', v: 13 },
      { k: 'T', label: 'Horizonte', unit: 'meses', v: 24 },
      { k: 'dt', label: 'Paso Δt', unit: 'mes', v: 1 },
    ],
    scenarios: [{ name: 'Base' }, { name: 'What-If: colapso, kc = 0.18 desde el mes 13', ov: { kc2: 0.18 } }],
    vars: [
      ['Nivel', 'Usuarios Activos (U)', 'usuarios', 'Acumula altas y bajas.'],
      ['Flujo', 'Adquisición', 'usuarios/mes', 'ka · U(t)'],
      ['Flujo', 'Cancelación', 'usuarios/mes', 'kc · U(t)'],
      ['Auxiliar', 'Crecimiento neto', 'usuarios/mes', 'Adquisición − Cancelación'],
      ['Parámetro', 'ka, kc', 'mes⁻¹', 'Tasas de referidos y de churn.'],
    ],
    eqs: [
      'Adquisición(t) = ka · U(t)',
      'Cancelación(t) = kc · U(t)',
      'U(t+Δt) = U(t) + [Adquisición(t) − Cancelación(t)] · Δt',
      'Solución analítica de referencia: U(t) = U₀ · e^((ka − kc)·t)',
    ],
    diagram: {
      w: 640, h: 230, nodes: [
        { id: 'c1', t: 'c', x: 70, y: 110 }, { id: 'v1', t: 'f', x: 190, y: 110, l: 'Adquisición' },
        { id: 'U', t: 's', x: 320, y: 110, l: 'Usuarios activos' },
        { id: 'v2', t: 'f', x: 450, y: 110, l: 'Cancelación' }, { id: 'c2', t: 'c', x: 570, y: 110 },
        { id: 'ka', t: 'p', x: 190, y: 40, l: 'ka' }, { id: 'kc', t: 'p', x: 450, y: 40, l: 'kc' },
      ],
      edges: [
        { k: 'm', a: 'c1', b: 'v1' }, { k: 'm', a: 'v1', b: 'U' }, { k: 'm', a: 'U', b: 'v2' }, { k: 'm', a: 'v2', b: 'c2' },
        { a: 'U', b: 'v1', s: '+', c: 55 }, { a: 'ka', b: 'v1', s: '+' }, { a: 'kc', b: 'v2', s: '+' }, { a: 'U', b: 'v2', s: '+', c: -55 },
      ],
      loops: [{ l: 'R', x: 255, y: 175, n: 'Referidos' }, { l: 'B', x: 385, y: 175, n: 'Churn' }],
    },
    charts: [{ title: 'Usuarios activos', y: 'usuarios', cols: ['U'], refs: [{ y: 3000, l: 'Umbral de colapso: 3,000' }] },
             { title: 'Flujos mensuales (base)', y: 'usuarios/mes', cols: ['adq', 'can'] }],
    table: [['t', 'Mes', 0], ['U', 'Usuarios', 2], ['adq', 'Adquisición', 2], ['can', 'Cancelación', 2], ['kcv', 'kc vigente', 2]],
    sim(p) {
      return run(p.T, p.dt, { U: p.U0 }, (t, s) => {
        const kc = t >= p.mes - 1 ? p.kc2 : p.kc; // el mes 13 comienza en t = 12
        const adq = p.ka * s.U, can = kc * s.U;
        return { out: { adq, can, kcv: kc }, d: { U: adq - can } };
      });
    },
    answers(c) {
      const b = c.R[0], w = c.R[1], pb = c.P[0], pw = c.P[1];
      const m3 = first(b, r => r.U > 3000);
      return [
        { q: '1. Bucle dominante', a: `Con ka = ${pb.ka} > kc = ${pb.kc}, el bucle de <b>refuerzo (R)</b> de referidos domina sobre el bucle de balance (B) del churn. Crecimiento neto = ${fmt(pb.ka - pb.kc, 2)} mes⁻¹: crecimiento exponencial.` },
        { q: '2. Usuarios al mes 12 y al mes 24 (base)', a: `Mes 12: ${B(fmt(at(b, 12).U, 1))} usuarios · Mes 24: ${B(fmt(at(b, 24).U, 1))} usuarios. (Exacto continuo: ${fmt(pb.U0 * Math.exp((pb.ka - pb.kc) * 12), 1)} y ${fmt(pb.U0 * Math.exp((pb.ka - pb.kc) * 24), 1)}; la diferencia es el error de Euler con Δt = 1.)` },
        { q: '3. What-If: churn 0.18 desde el mes 13', a: `Mes 12: ${B(fmt(at(w, 12).U, 1))} (igual a la base) · Mes 24: ${B(fmt(at(w, 24).U, 1))} (vs ${fmt(at(b, 24).U, 1)} en la base). Desde el mes 13 el crecimiento neto pasa a ${fmt(pw.ka - pw.kc2, 2)} mes⁻¹: el bucle B domina y la plataforma se contrae.` },
      ].concat([{ q: 'Dato adicional', a: `En la base los usuarios superan 3,000 recién en el mes ${m3 ? m3.t : '–'}; el colapso del enunciado (en el mes 13) es un escenario impuesto, con ${fmt(at(b, 12).U, 0)} usuarios al mes 12.` }]);
    },
    analysis(c) {
      const b = c.R[0], w = c.R[1];
      return `<p>La estructura de refuerzo multiplica a los usuarios en ${fmt(at(b, 24).U / b[0].U, 1)} veces en 24 meses. En el escenario de colapso, el churn de 0.18 supera la tasa de referidos (0.15), el crecimiento neto es negativo y la trayectoria cambia de exponencial creciente a exponencial decreciente: pasa de ${fmt(at(w, 12).U, 0)} usuarios (mes 12) a ${fmt(at(w, 24).U, 0)} (mes 24), una pérdida de ${fmt((1 - at(w, 24).U / at(w, 12).U) * 100, 1)} % en 12 meses.</p>
      <p><b>Recomendación:</b> invertir en capacidad (escalado automático) antes de llegar a 3,000 usuarios; mantener kc por debajo de ka es la condición para que el bucle R siga dominando.</p>`;
    },
    assumptions: ['"A partir del mes 13" se interpreta como t ≥ 12 (el mes 13 comienza en t = 12), por lo que U(12) no cambia entre escenarios.'],
  });

  /* ───────────────────────── PROBLEMA 2 ───────────────────────── */
  P.push({
    id: 2, short: 'Servidores', title: 'Ajuste de capacidad de servidores en la nube',
    tag: 'Bucle de balance (B)', hz: 'T = 20 días · Δt = 0.5 día',
    context: 'Un equipo de infraestructura TI escala su parque de servidores virtuales hasta una meta de capacidad para soportar una campaña de comercio electrónico. Aprovisiona nuevos servidores en función de la brecha entre capacidad deseada y actual.',
    params: [
      { k: 'S0', label: 'Servidores activos iniciales', unit: 'servidores', v: 20 },
      { k: 'M', label: 'Meta de capacidad', unit: 'servidores', v: 100 },
      { k: 'tau', label: 'Tiempo de aprovisionamiento τ', unit: 'días', v: 4 },
      { k: 'T', label: 'Horizonte', unit: 'días', v: 20 },
      { k: 'dt', label: 'Paso Δt', unit: 'días', v: 0.5 },
    ],
    scenarios: [{ name: 'Base (τ = 4 d)' }, { name: 'What-If: Terraform, τ = 1.5 d', ov: { tau: 1.5 } }],
    vars: [
      ['Nivel', 'Servidores Activos (S)', 'servidores', 'Capacidad instalada.'],
      ['Flujo', 'Aprovisionamiento', 'servidores/día', '(M − S) / τ'],
      ['Auxiliar', 'Brecha', 'servidores', 'M − S(t)'],
      ['Parámetro', 'M, τ', 'servidores, días', 'Meta y retardo de aprovisionamiento.'],
    ],
    eqs: ['Brecha(t) = M − S(t)', 'Aprovisionamiento(t) = Brecha(t) / τ', 'S(t+Δt) = S(t) + Aprovisionamiento(t) · Δt', 'Referencia continua: S(t) = M − (M − S₀)·e^(−t/τ)'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'c1', t: 'c', x: 70, y: 150 }, { id: 'v1', t: 'f', x: 220, y: 150, l: 'Aprovisionamiento' },
        { id: 'S', t: 's', x: 420, y: 150, l: 'Servidores activos' },
        { id: 'G', t: 'a', x: 330, y: 55, l: 'Brecha' }, { id: 'M', t: 'p', x: 470, y: 55, l: 'Meta M' }, { id: 'tau', t: 'p', x: 110, y: 70, l: 'τ' },
      ],
      edges: [{ k: 'm', a: 'c1', b: 'v1' }, { k: 'm', a: 'v1', b: 'S' },
        { a: 'S', b: 'G', s: '-', c: 25 }, { a: 'M', b: 'G', s: '+' }, { a: 'G', b: 'v1', s: '+' }, { a: 'tau', b: 'v1', s: '-' }],
      loops: [{ l: 'B', x: 330, y: 108, n: '' }],
    },
    charts: [{ title: 'Servidores activos', y: 'servidores', cols: ['S'], refs: [{ yk: 'M90', l: '90 % de la meta' }] }],
    table: [['t', 'Día', 1], ['S', 'Servidores', 2], ['brecha', 'Brecha', 2], ['aprov', 'Aprovisionamiento', 2], ['pct', '% de la meta', 1]],
    sim(p) {
      return run(p.T, p.dt, { S: p.S0 }, (t, s) => {
        const brecha = p.M - s.S, aprov = brecha / p.tau;
        return { out: { brecha, aprov, pct: s.S / p.M * 100 }, d: { S: aprov } };
      });
    },
    refs(p) { return { M90: 0.9 * p.M }; },
    answers(c) {
      const [b, w] = c.R, [pb, pw] = c.P;
      const tb = first(b, r => r.S >= 0.9 * pb.M), tw = first(w, r => r.S >= 0.9 * pw.M);
      const cont = pb.tau * Math.log((pb.M - pb.S0) / (0.1 * pb.M));
      const contw = pw.tau * Math.log((pw.M - pw.S0) / (0.1 * pw.M));
      return [
        { q: '1. Diagrama de Forrester y curva de convergencia', a: 'Ver diagrama y gráfica: un nivel (S) con un flujo de entrada gobernado por la brecha; bucle de balance (B) que converge asintóticamente a la meta M.' },
        { q: '2. Día en que se alcanza al menos 90 % de la capacidad', a: `Con Euler (Δt = ${pb.dt}): ${B('día ' + (tb ? fmt(tb.t, 1) : 'no alcanzado'))} (S = ${tb ? fmt(tb.S, 2) : '–'} servidores). Con la solución continua: ${fmt(cont, 2)} días.` },
        { q: '3. What-If: τ = 1.5 días', a: `Se alcanza el 90 % el ${B('día ' + (tw ? fmt(tw.t, 1) : '–'))} (continuo: ${fmt(contw, 2)} d). Ahorro: ${B(fmt(tb.t - tw.t, 1) + ' días')} (${fmt((tb.t - tw.t) / tb.t * 100, 1)} % menos tiempo).` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      return `<p>El sistema es de primer orden: la velocidad de aprovisionamiento es máxima al inicio (${fmt(b[0].aprov, 1)} servidores/día con τ = 4) y decae al cerrarse la brecha. Al día 20 la base alcanza ${fmt(b[b.length - 1].S, 2)} servidores y la versión con IaC ${fmt(w[w.length - 1].S, 2)}.</p>
      <p>Reducir τ de 4 a 1.5 días multiplica por ${fmt(4 / 1.5, 2)} la velocidad inicial de aprovisionamiento (${fmt(w[0].aprov, 1)} servidores/día). Con Euler y Δt = 0.5, la convergencia con τ = 1.5 es estable porque Δt/τ = ${fmt(0.5 / 1.5, 2)} &lt; 1; con un Δt ≥ τ el método oscilaría.</p>`;
    },
    assumptions: ['El día de cruce del 90 % se lee como el primer instante de la grilla de Euler en que S ≥ 90; se informa también el valor continuo.'],
  });

  /* ───────────────────────── PROBLEMA 3 ───────────────────────── */
  P.push({
    id: 3, short: 'Mesa de ayuda', title: 'Acumulación de tickets en una mesa de ayuda TI',
    tag: 'Cola con saturación', hz: 'T = 15 días · Δt = 1 día',
    context: 'La mesa de ayuda recibe incidentes diariamente. Los analistas de Nivel 1 resuelven tickets según su capacidad, y cuando la cola crece trabajan bajo presión.',
    params: [
      { k: 'T0', label: 'Tickets pendientes iniciales', unit: 'tickets', v: 30 },
      { k: 'lam', label: 'Tasa de llegada λ', unit: 'tickets/día', v: 45 },
      { k: 'A', label: 'Número de analistas', unit: 'analistas', v: 5 },
      { k: 'P', label: 'Productividad por analista', unit: 'tickets/(analista·día)', v: 8 },
      { k: 'desv', label: 'Fracción resuelta por el chatbot', unit: '(0–1)', v: 0 },
      { k: 'T', label: 'Horizonte', unit: 'días', v: 15 },
      { k: 'dt', label: 'Paso Δt', unit: 'día', v: 1 },
    ],
    scenarios: [{ name: 'Base' }, { name: 'What-If: chatbot resuelve el 25 %', ov: { desv: 0.25 } }],
    vars: [
      ['Nivel', 'Tickets Pendientes (TP)', 'tickets', 'Cola de la mesa de ayuda.'],
      ['Flujo', 'Llegada efectiva', 'tickets/día', 'λ · (1 − fracción del chatbot)'],
      ['Flujo', 'Resolución', 'tickets/día', 'min(TP/Δt, A·P)'],
      ['Auxiliar', 'Capacidad, Espera', 'tickets/día, días', 'A·P = 40; Espera = TP / Resolución'],
      ['Parámetro', 'λ, A, P', '—', 'Llegadas, analistas, productividad.'],
    ],
    eqs: ['Capacidad = A · P', 'Resolución(t) = min( TP(t)/Δt , A·P )', 'TP(t+Δt) = TP(t) + [λ·(1 − d) − Resolución(t)] · Δt', 'Espera(t) = TP(t) / Resolución(t)'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'c1', t: 'c', x: 70, y: 140 }, { id: 'v1', t: 'f', x: 190, y: 140, l: 'Llegada' }, { id: 'S', t: 's', x: 320, y: 140, l: 'Tickets pendientes' },
        { id: 'v2', t: 'f', x: 450, y: 140, l: 'Resolución' }, { id: 'c2', t: 'c', x: 570, y: 140 },
        { id: 'lam', t: 'p', x: 190, y: 55, l: 'λ' }, { id: 'cap', t: 'a', x: 450, y: 55, l: 'Capacidad A·P' },
      ],
      edges: [{ k: 'm', a: 'c1', b: 'v1' }, { k: 'm', a: 'v1', b: 'S' }, { k: 'm', a: 'S', b: 'v2' }, { k: 'm', a: 'v2', b: 'c2' },
        { a: 'lam', b: 'v1', s: '+' }, { a: 'cap', b: 'v2', s: '+' }, { a: 'S', b: 'v2', s: '+', c: -55 }],
      loops: [{ l: 'B', x: 385, y: 200, n: 'Resolución' }],
    },
    charts: [{ title: 'Tickets pendientes', y: 'tickets', cols: ['TP'] }, { title: 'Resolución diaria', y: 'tickets/día', cols: ['res'] }],
    table: [['t', 'Día', 0], ['TP', 'Pendientes', 2], ['lleg', 'Llegada', 2], ['res', 'Resolución', 2], ['esp', 'Espera (d)', 3]],
    sim(p) {
      return run(p.T, p.dt, { TP: p.T0 }, (t, s) => {
        const res = Math.min(s.TP / p.dt, p.A * p.P), lleg = p.lam * (1 - p.desv);
        return { out: { lleg, res, esp: res > 0 ? s.TP / res : 0 }, d: { TP: lleg - res } };
      });
    },
    answers(c) {
      const [b, w] = c.R, [pb, pw] = c.P;
      const e = b[b.length - 1], ew = w[w.length - 1], cap = pb.A * pb.P;
      const cap2 = pw.A * pw.P, lef = pw.lam * (1 - pw.desv);
      return [
        { q: '1. ¿Estable o colapsa?', a: `La llegada (${pb.lam}/día) supera la capacidad (${cap}/día): el sistema ${B('colapsa')}. La cola crece ${fmt(pb.lam - cap, 0)} tickets/día: de ${pb.T0} a ${B(fmt(e.TP, 0))} tickets al día ${e.t}.` },
        { q: '2. Espera promedio al día 15', a: `Espera = ${fmt(e.TP, 0)} / ${fmt(e.res, 0)} = ${B(fmt(e.esp, 3) + ' días')} (≈ ${fmt(e.esp * 8, 1)} horas laborales). Es creciente: no existe estado estacionario.` },
        { q: '3. What-If: chatbot que resuelve el 25 %', a: `Llegada efectiva = ${fmt(lef, 2)} tickets/día &lt; capacidad ${cap2}: el sistema es ${B('estable')}. Pendientes al día 15: ${B(fmt(ew.TP, 2))}; espera ${fmt(ew.esp, 2)} día. Los 5 analistas son suficientes (utilización ${fmt(lef / cap2 * 100, 1)} %); el backlog inicial de ${pw.T0} se absorbe en el primer día.` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      return `<p>Sin chatbot, la utilización teórica es ${fmt(45 / 40 * 100, 1)} %: cualquier utilización mayor a 100 % genera una cola que crece linealmente sin tope. Con el chatbot, la utilización baja a ${fmt(33.75 / 40 * 100, 1)} %, queda un margen de ${fmt(40 - 33.75, 2)} tickets/día y la espera se mantiene en 1 día (tiempo de un ciclo de resolución).</p>
      <p><b>Recomendación:</b> con la demanda base se necesitan al menos ${Math.ceil(45 / 8)} analistas para estabilizar el sistema, o bien desviar al menos ${fmt((1 - 40 / 45) * 100, 1)} % de las llegadas al chatbot.</p>`;
    },
    assumptions: ['En el paso discreto, la resolución min(TP/Δt, A·P) vacía por completo la cola cuando ésta es menor a la capacidad, por eso con el chatbot los pendientes se estabilizan en las llegadas de un día (33.75).'],
  });

  /* ───────────────────────── PROBLEMA 4 ───────────────────────── */
  P.push({
    id: 4, short: 'App fintech', title: 'Difusión de una aplicación móvil fintech (modelo de Bass)',
    tag: 'Refuerzo + balance (curva en S)', hz: 'T = 30 meses · Δt = 1 mes',
    context: 'Una entidad financiera lanza una billetera móvil en un mercado acotado. La adopción ocurre por publicidad directa (innovadores) y por recomendación boca a boca de quienes ya usan la app (imitadores).',
    params: [
      { k: 'Pot0', label: 'Usuarios potenciales iniciales', unit: 'personas', v: 10000 },
      { k: 'Ad0', label: 'Usuarios adoptantes iniciales', unit: 'personas', v: 100 },
      { k: 'p', label: 'Coeficiente de innovación p', unit: 'mes⁻¹', v: 0.02 },
      { k: 'q', label: 'Coeficiente de imitación q', unit: 'mes⁻¹', v: 0.35 },
      { k: 'T', label: 'Horizonte', unit: 'meses', v: 30 },
      { k: 'dt', label: 'Paso Δt', unit: 'mes', v: 1 },
    ],
    scenarios: [{ name: 'Base (p = 0.02, q = 0.35)' }, { name: 'What-If A: p = 0.04', ov: { p: 0.04 } }, { name: 'What-If B: q = 0.50', ov: { q: 0.5 } }],
    vars: [
      ['Nivel', 'Usuarios Potenciales (Pot)', 'personas', 'Mercado aún no adoptante.'],
      ['Nivel', 'Usuarios Adoptantes (Ad)', 'personas', 'Usuarios de la app.'],
      ['Flujo', 'Adopción', 'personas/mes', 'p·Pot + q·Pot·Ad/N'],
      ['Auxiliar', 'N', 'personas', 'Población total = Pot₀ + Ad₀ = 10,100'],
      ['Parámetro', 'p, q', 'mes⁻¹', 'Publicidad y boca a boca.'],
    ],
    eqs: ['N = Pot + Ad (constante)', 'Adopción(t) = p·Pot(t) + q·Pot(t)·Ad(t)/N', 'Pot(t+Δt) = Pot(t) − Adopción(t)·Δt', 'Ad(t+Δt) = Ad(t) + Adopción(t)·Δt'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'Pot', t: 's', x: 120, y: 130, l: 'Potenciales' }, { id: 'v', t: 'f', x: 320, y: 130, l: 'Adopción' }, { id: 'Ad', t: 's', x: 520, y: 130, l: 'Adoptantes' },
        { id: 'p', t: 'p', x: 255, y: 30, l: 'p' }, { id: 'q', t: 'p', x: 385, y: 30, l: 'q' },
      ],
      edges: [{ k: 'm', a: 'Pot', b: 'v' }, { k: 'm', a: 'v', b: 'Ad' }, { a: 'p', b: 'v', s: '+' }, { a: 'q', b: 'v', s: '+' },
        { a: 'Ad', b: 'v', s: '+', c: 60 }, { a: 'Pot', b: 'v', s: '+', c: -60 }],
      loops: [{ l: 'R', x: 420, y: 195, n: 'Boca a boca' }, { l: 'B', x: 215, y: 195, n: 'Saturación' }],
    },
    charts: [{ title: 'Usuarios adoptantes', y: 'personas', cols: ['Ad'] }, { title: 'Nuevas adopciones por mes', y: 'personas/mes', cols: ['adop'] }],
    table: [['t', 'Mes', 0], ['Pot', 'Potenciales', 1], ['Ad', 'Adoptantes', 1], ['adop', 'Adopción', 2]],
    sim(p) {
      const N = p.Pot0 + p.Ad0;
      return run(p.T, p.dt, { Pot: p.Pot0, Ad: p.Ad0 }, (t, s) => {
        const adop = p.p * s.Pot + p.q * s.Pot * s.Ad / N;
        return { out: { adop }, d: { Pot: -adop, Ad: adop } };
      });
    },
    answers(c) {
      const [b, a, q] = c.R;
      const pk = peak(b, 'adop'), pa = peak(a, 'adop'), pq = peak(q, 'adop');
      const d12 = (r) => at(r, 12).Ad - at(r, 0).Ad;
      return [
        { q: '1. Bucles acoplados', a: 'Bucle de <b>refuerzo (R)</b>: más adoptantes → más boca a boca → más adopciones. Bucle de <b>balance (B)</b>: más adopciones → menos potenciales → menos adopciones. La alternancia de dominancia R→B genera la curva en S.' },
        { q: '2. Mes del pico de nuevas adopciones', a: `Pico en el ${B('mes ' + pk.t)} con ${B(fmt(pk.adop, 1))} adopciones/mes (Ad = ${fmt(pk.Ad, 0)}, ${fmt(pk.Ad / (pk.Ad + pk.Pot) * 100, 1)} % del mercado). Es consistente con el punto de inflexión de la sigmoide.` },
        { q: '3. What-If: ¿p = 0.04 o q = 0.50?', a: `Adoptantes al mes 12: base ${fmt(at(b, 12).Ad, 0)} · p = 0.04 → ${fmt(at(a, 12).Ad, 0)} (+${fmt(d12(a) - d12(b), 0)}) · q = 0.50 → ${fmt(at(q, 12).Ad, 0)} (+${fmt(d12(q) - d12(b), 0)}). Mayor impacto: ${B(d12(q) > d12(a) ? 'mejorar la recomendación (q = 0.50)' : 'duplicar la publicidad (p = 0.04)')}. Picos: p → mes ${pa.t} (${fmt(pa.adop, 0)}/mes), q → mes ${pq.t} (${fmt(pq.adop, 0)}/mes).` },
      ];
    },
    analysis(c) {
      const [b, a, q] = c.R;
      return `<p>Duplicar p adelanta el pico (mes ${peak(a, 'adop').t} frente a ${peak(b, 'adop').t}) pero su efecto es más débil porque la publicidad actúa sobre una base de potenciales que se agota. Aumentar q actúa sobre el bucle de refuerzo: eleva el pico a ${fmt(peak(q, 'adop').adop, 0)} adopciones/mes y llega al ${fmt(at(q, 12).Ad / 10100 * 100, 1)} % del mercado en 12 meses (frente a ${fmt(at(a, 12).Ad / 10100 * 100, 1)} % con p = 0.04 y ${fmt(at(b, 12).Ad / 10100 * 100, 1)} % en la base).</p>
      <p><b>Recomendación:</b> priorizar la experiencia de usuario y los incentivos de recomendación (q); la publicidad (p) sirve para sembrar la base inicial, pero el crecimiento sostenido lo da el boca a boca.</p>`;
    },
    assumptions: ['El pico se toma como el máximo de la Adopción(t) calculada en la grilla mensual (valor del flujo evaluado en cada mes).', '«Impacto en los primeros 12 meses» = adoptantes acumulados al mes 12.'],
  });

  /* ───────────────────────── PROBLEMA 5 ───────────────────────── */
  P.push({
    id: 5, short: 'Deuda técnica', title: 'Acumulación y amortización de deuda técnica en software',
    tag: 'Balance con eficiencia decreciente', hz: 'T = 20 sprints · Δt = 1 sprint',
    context: 'Un equipo ágil entrega funcionalidades cada sprint. Para cumplir fechas incurre en atajos que generan deuda técnica. A mayor deuda acumulada, menor es la eficiencia de la refactorización.',
    params: [
      { k: 'D0', label: 'Deuda técnica inicial', unit: 'h-retrabajo', v: 40 },
      { k: 'G', label: 'Generación de deuda', unit: 'h/sprint', v: 18 },
      { k: 'f', label: 'Capacidad asignada a refactorizar f', unit: '% de C', v: 15 },
      { k: 'C', label: 'Capacidad base C', unit: 'h/sprint', v: 100 },
      { k: 'al', label: 'Coeficiente de pérdida de eficiencia', unit: 'h⁻¹', v: 0.005 },
      { k: 'T', label: 'Horizonte', unit: 'sprints', v: 20 },
      { k: 'dt', label: 'Paso Δt', unit: 'sprint', v: 1 },
    ],
    scenarios: [{ name: 'Base (f = 15 %)' }, { name: 'What-If: f mínimo (22.5 %)', ov: { f: 22.5 } }],
    vars: [
      ['Nivel', 'Deuda Técnica (D)', 'h-retrabajo', 'Acumulación de retrabajo pendiente.'],
      ['Flujo', 'Generación', 'h/sprint', 'G (constante)'],
      ['Flujo', 'Amortización', 'h/sprint', '(f·C)·1/(1 + 0.005·D)'],
      ['Auxiliar', 'Eficiencia', 'adimensional', '1/(1 + 0.005·D)'],
      ['Parámetro', 'G, f, C', '—', 'Generación, % de capacidad y capacidad base.'],
    ],
    eqs: ['Eficiencia(t) = 1 / (1 + 0.005·D(t))', 'Amortización(t) = (f/100 · C) · Eficiencia(t)', 'D(t+Δt) = D(t) + [G − Amortización(t)] · Δt', 'Si f·C ≤ G, la amortización nunca supera a la generación: no hay equilibrio.'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'c1', t: 'c', x: 70, y: 140 }, { id: 'v1', t: 'f', x: 190, y: 140, l: 'Generación' }, { id: 'D', t: 's', x: 320, y: 140, l: 'Deuda técnica' },
        { id: 'v2', t: 'f', x: 450, y: 140, l: 'Amortización' }, { id: 'c2', t: 'c', x: 570, y: 140 },
        { id: 'G', t: 'p', x: 190, y: 60, l: 'G' }, { id: 'ef', t: 'a', x: 385, y: 55, l: 'Eficiencia' }, { id: 'fc', t: 'p', x: 520, y: 55, l: 'f · C' },
      ],
      edges: [{ k: 'm', a: 'c1', b: 'v1' }, { k: 'm', a: 'v1', b: 'D' }, { k: 'm', a: 'D', b: 'v2' }, { k: 'm', a: 'v2', b: 'c2' },
        { a: 'G', b: 'v1', s: '+' }, { a: 'D', b: 'ef', s: '-', c: -25 }, { a: 'ef', b: 'v2', s: '+' }, { a: 'fc', b: 'v2', s: '+' }],
      loops: [{ l: 'B', x: 345, y: 95, n: '' }, { l: 'R', x: 255, y: 200, n: 'Deuda → lentitud' }],
    },
    charts: [{ title: 'Deuda técnica', y: 'horas', cols: ['D'], refs: [{ y: 10, l: 'Meta: 10 h' }] }, { title: 'Generación vs amortización', y: 'h/sprint', cols: ['gen', 'amort'] }],
    table: [['t', 'Sprint', 0], ['D', 'Deuda (h)', 2], ['gen', 'Generación', 2], ['amort', 'Amortización', 2], ['ef', 'Eficiencia', 4]],
    sim(p) {
      return run(p.T, p.dt, { D: p.D0 }, (t, s) => {
        const ef = 1 / (1 + p.al * s.D), amort = (p.f / 100 * p.C) * ef;
        return { out: { gen: p.G, amort, ef }, d: { D: p.G - amort } };
      });
    },
    minF(p) { // f mínimo (paso 0.1 %) tal que la deuda baja de 10 h en algún sprint ≤ 19
      const sim = P[4].sim;
      for (let f = 0; f <= 100.0001; f += 0.1) {
        const r = sim(Object.assign({}, p, { f })).filter(x => x.t <= 19);
        if (Math.min(...r.map(x => x.D)) < 10) return +f.toFixed(1);
      }
      return null;
    },
    answers(c) {
      const [b, w] = c.R, [pb, pw] = c.P;
      const e = b[b.length - 1], fmin = P[4].minF(pb);
      const fmax20 = (() => { for (let f = 0; f <= 100.0001; f += 0.1) { const r = P[4].sim(Object.assign({}, pb, { f })); if (r[r.length - 1].D < 10) return +f.toFixed(1); } return null; })();
      return [
        { q: '1. ¿Crecimiento controlado o explosivo?', a: `La amortización máxima es f·C = ${fmt(pb.f / 100 * pb.C, 1)} h/sprint (con D → 0) y nunca supera a la generación G = ${pb.G}: la deuda ${B('crece sin tope')}. Pasa de ${pb.D0} h a ${fmt(e.D, 1)} h; la eficiencia cae de ${fmt(b[0].ef * 100, 1)} % a ${fmt(e.ef * 100, 1)} %, y en el último sprint la deuda aún crece ${fmt(b[b.length - 1].gen - b[b.length - 1].amort, 2)} h/sprint.` },
        { q: '2. Deuda al sprint 20', a: `D(20) = ${B(fmt(e.D, 2) + ' horas')} (${fmt(e.D / pb.D0, 2)} veces la deuda inicial).` },
        { q: '3. What-If: f mínimo para bajar de 10 h', a: `Con paso de 0.1 %, el mínimo es ${B('f = ' + fmt(fmin, 1) + ' %')} de la capacidad (deuda &lt; 10 h en algún sprint ≤ 19, es decir, antes del sprint 20). Si basta con que D(20) &lt; 10, f = ${fmt(fmax20, 1)} %. Con f = ${fmt(pw.f, 1)} %: D(20) = ${fmt(w[w.length - 1].D, 2)} h, mínimo ${fmt(Math.min(...w.map(x => x.D)), 2)} h.` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      return `<p>El sistema tiene dos fuerzas: un bucle de balance (amortizar reduce la deuda) y un bucle de refuerzo que lo debilita (más deuda → menor eficiencia de refactorización → menos amortización). Con f = 15 % la amortización inicial es ${fmt(b[0].amort, 2)} h/sprint &lt; G = 18, por lo que el refuerzo gana y la deuda se acelera hacia ${fmt(b[b.length - 1].D, 0)} h.</p>
      <p>La política mínima para revertir la tendencia es que f·C supere a G con eficiencia inicial (f·C/(1+0.005·40) &gt; 18 → f &gt; 21.6 %). Con 22.5 % la deuda baja de 40 a ${fmt(Math.min(...w.map(x => x.D)), 1)} h. <b>Recomendación:</b> reservar cerca de un cuarto de la capacidad del sprint para refactorizar mientras la deuda es alta, y reducir el porcentaje cuando se estabilice.</p>`;
    },
    assumptions: ['«f = 15» se interpreta como 15 % de la capacidad base C = 100 h/sprint (15 h/sprint).', '«Antes del sprint 20»: se exige D < 10 h en algún sprint t ≤ 19 (también se informa el mínimo si basta D(20) < 10).'],
  });

  /* ───────────────────────── PROBLEMA 6 ───────────────────────── */
  P.push({
    id: 6, short: 'Ransomware', title: 'Propagación de ransomware en una red corporativa (modelo SIR)',
    tag: 'Epidemia (SIR)', hz: 'T = 24 h · Δt = 0.5 h',
    context: 'Un ataque de ransomware ingresa a una red de estaciones de trabajo. Los equipos pasan de Susceptibles (S) a Infectados (I) y, tras ser aislados y restaurados, a Recuperados/Parcheados (R).',
    params: [
      { k: 'S0', label: 'Susceptibles iniciales', unit: 'PCs', v: 495 },
      { k: 'I0', label: 'Infectados iniciales', unit: 'PCs', v: 5 },
      { k: 'R0', label: 'Recuperados iniciales', unit: 'PCs', v: 0 },
      { k: 'beta', label: 'Tasa de contagio β', unit: 'h⁻¹', v: 0.8 },
      { k: 'gamma', label: 'Tasa de contención γ', unit: 'h⁻¹', v: 0.25 },
      { k: 'T', label: 'Horizonte', unit: 'horas', v: 24 },
      { k: 'dt', label: 'Paso Δt', unit: 'h', v: 0.5 },
    ],
    scenarios: [{ name: 'Base (β = 0.80)' }, { name: 'What-If: VLAN + Zero Trust, β = 0.35', ov: { beta: 0.35 } }],
    vars: [
      ['Nivel', 'Susceptibles (S)', 'PCs', 'Equipos sanos expuestos.'],
      ['Nivel', 'Infectados (I)', 'PCs', 'Equipos comprometidos.'],
      ['Nivel', 'Recuperados (R)', 'PCs', 'Equipos aislados y parchados.'],
      ['Flujo', 'Infección', 'PCs/h', 'β·S·I/N'],
      ['Flujo', 'Recuperación', 'PCs/h', 'γ·I'],
      ['Parámetro', 'β, γ, N', '—', 'N = S + I + R = 500'],
    ],
    eqs: ['Infección(t) = β·S(t)·I(t)/N', 'Recuperación(t) = γ·I(t)', 'S(t+Δt) = S − Infección·Δt', 'I(t+Δt) = I + (Infección − Recuperación)·Δt', 'R(t+Δt) = R + Recuperación·Δt', 'Número reproductivo básico: R₀ = β/γ'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'S', t: 's', x: 100, y: 140, l: 'Susceptibles' }, { id: 'v1', t: 'f', x: 215, y: 140, l: 'Infección' }, { id: 'I', t: 's', x: 330, y: 140, l: 'Infectados' },
        { id: 'v2', t: 'f', x: 445, y: 140, l: 'Recuperación' }, { id: 'R', t: 's', x: 560, y: 140, l: 'Recuperados' },
        { id: 'b', t: 'p', x: 215, y: 50, l: 'β' }, { id: 'g', t: 'p', x: 445, y: 50, l: 'γ' },
      ],
      edges: [{ k: 'm', a: 'S', b: 'v1' }, { k: 'm', a: 'v1', b: 'I' }, { k: 'm', a: 'I', b: 'v2' }, { k: 'm', a: 'v2', b: 'R' },
        { a: 'b', b: 'v1', s: '+' }, { a: 'g', b: 'v2', s: '+' }, { a: 'I', b: 'v1', s: '+', c: 55 }, { a: 'S', b: 'v1', s: '+', c: -50 }, { a: 'I', b: 'v2', s: '+', c: -55 }],
      loops: [{ l: 'R', x: 270, y: 205, n: 'Contagio' }, { l: 'B', x: 390, y: 205, n: 'Contención' }],
    },
    charts: [{ title: 'Niveles S, I, R', y: 'PCs', cols: ['S', 'I', 'R'] }, { title: 'Equipos infectados', y: 'PCs', cols: ['I'] }],
    table: [['t', 'Hora', 1], ['S', 'S', 2], ['I', 'I', 2], ['R', 'R', 2], ['inf', 'Infección', 2], ['rec', 'Recuperación', 2]],
    sim(p) {
      const N = p.S0 + p.I0 + p.R0;
      return run(p.T, p.dt, { S: p.S0, I: p.I0, R: p.R0 }, (t, s) => {
        const inf = p.beta * s.S * s.I / N, rec = p.gamma * s.I;
        return { out: { inf, rec }, d: { S: -inf, I: inf - rec, R: rec } };
      });
    },
    answers(c) {
      const [b, w] = c.R, [pb, pw] = c.P;
      const pk = peak(b, 'I'), pw_ = peak(w, 'I'), eb = b[b.length - 1], ew = w[w.length - 1];
      return [
        { q: '1. Diagrama de Forrester', a: 'Tres niveles en cadena S → I → R con dos flujos (Infección y Recuperación). Infección forma el bucle de refuerzo (más infectados → más contagio) y Recuperación el de balance.' },
        { q: '2. Pico de infectados', a: `Máximo simultáneo: ${B(fmt(pk.I, 1) + ' PCs')} (${fmt(pk.I / 500 * 100, 1)} % de la red) a las ${B(fmt(pk.t, 1) + ' h')}. R₀ = β/γ = ${fmt(pb.beta / pb.gamma, 2)}.` },
        { q: '3. What-If: β = 0.35 (VLAN + Zero Trust)', a: `Pico: ${B(fmt(pw_.I, 1) + ' PCs')} a las ${fmt(pw_.t, 1)} h ${pw_.t >= pw.T ? '(aún creciente al cierre de las 24 h, R₀ = ' + fmt(pw.beta / pw.gamma, 2) + ')' : ''} frente a ${fmt(pk.I, 1)} en la base (${fmt((1 - pw_.I / pk.I) * 100, 1)} % menos). Equipos sanos (S) a las 24 h: ${B(fmt(ew.S, 1))} contra ${B(fmt(eb.S, 1))} en la base (+${fmt(ew.S - eb.S, 1)}).` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      const eb = b[b.length - 1], ew = w[w.length - 1];
      return `<p>Con β = 0.80 la epidemia es explosiva (R₀ = 3.2): ${fmt(pk6(b), 0)} equipos comprometidos a la vez y solo ${fmt(eb.S, 0)} PCs sin infectar al final. Con la segmentación (R₀ = 1.4) la propagación se enlentece: a las 24 h todavía hay ${fmt(ew.I, 0)} infectados y ${fmt(ew.S, 0)} equipos sanos, es decir ${fmt(ew.S / 500 * 100, 0)} % de la red. La reducción de β es la palanca con mayor efecto; aumentar γ (detección y aislamiento más rápidos) actúa sobre el otro bucle.</p>
      <p><b>Nota:</b> al cierre de las 24 h el escenario segmentado todavía no llega a su pico; conviene ampliar el horizonte (T) para ver el punto máximo y el posterior descenso.</p>`;
    },
    assumptions: ['N = S(0) + I(0) + R(0) = 500 PCs constante.'],
  });
  function pk6(rows) { return peak(rows, 'I').I; }

  /* ───────────────────────── PROBLEMA 7 ───────────────────────── */
  P.push({
    id: 7, short: 'SOC y fatiga', title: 'Fatiga cognitiva y rotación de analistas en un SOC híbrido humano-IA',
    tag: 'Espiral de desgaste (refuerzo)', hz: 'T = 60 días · Δt = 1 día',
    context: 'Un SOC utiliza una IA que genera alertas que deben validar analistas humanos. La sobrecarga eleva la fatiga cognitiva, provoca errores y renuncias, y sobrecarga aún más a quienes permanecen.',
    params: [
      { k: 'A0', label: 'Analistas iniciales', unit: 'personas', v: 12 },
      { k: 'F0', label: 'Fatiga cognitiva inicial', unit: 'puntos (0–100)', v: 20 },
      { k: 'AIA', label: 'Alertas diarias generadas por la IA', unit: 'alertas/día', v: 600 },
      { k: 'Cs', label: 'Capacidad saludable por analista', unit: 'alertas/(analista·día)', v: 40 },
      { k: 'kf', label: 'Coeficiente de incremento de fatiga', unit: '—', v: 0.25 },
      { k: 'kr', label: 'Coeficiente de recuperación', unit: 'día⁻¹', v: 0.10 },
      { k: 'h', label: 'Contratación', unit: 'personas/día', v: 0.1 },
      { k: 'ku', label: 'Coeficiente de renuncia', unit: '1/(punto·día)', v: 0.0004 },
      { k: 'T', label: 'Horizonte', unit: 'días', v: 60 },
      { k: 'dt', label: 'Paso Δt', unit: 'día', v: 1 },
    ],
    scenarios: [{ name: 'Base (600 alertas/día)' }, { name: 'What-If: IA reentrenada, 420 alertas/día', ov: { AIA: 420 } }],
    vars: [
      ['Nivel', 'Analistas (A)', 'personas', 'Dotación del SOC.'],
      ['Nivel', 'Fatiga Cognitiva (F)', 'puntos', 'Escala 0–100 (se limita al rango).'],
      ['Flujo', 'Incremento de fatiga', 'puntos/día', 'max(0, kf·(AIA/A − Cs))'],
      ['Flujo', 'Recuperación de fatiga', 'puntos/día', 'kr·F'],
      ['Flujo', 'Contratación / Renuncias', 'personas/día', 'h; A·ku·F'],
      ['Auxiliar', 'Carga por analista', 'alertas/(analista·día)', 'AIA / A'],
    ],
    eqs: ['Carga(t) = AIA / A(t)', 'Incremento(t) = max(0, 0.25·(Carga − Cs))', 'Recuperación(t) = 0.10·F(t)', 'Renuncias(t) = A(t)·0.0004·F(t)', 'F(t+Δt) = F + [Incremento − Recuperación]·Δt', 'A(t+Δt) = A + [Contratación − Renuncias]·Δt'],
    diagram: {
      w: 640, h: 250, nodes: [
        { id: 'A', t: 's', x: 110, y: 170, l: 'Analistas' }, { id: 'F', t: 's', x: 440, y: 170, l: 'Fatiga cognitiva' },
        { id: 'car', t: 'a', x: 275, y: 60, l: 'Carga por analista' }, { id: 'inc', t: 'f', x: 440, y: 95, l: 'Incremento', lp: 'r' },
        { id: 'ren', t: 'f', x: 275, y: 205, l: 'Renuncias' }, { id: 'AIA', t: 'p', x: 110, y: 40, l: 'Alertas IA' },
      ],
      edges: [{ k: 'm', a: 'inc', b: 'F' }, { a: 'A', b: 'car', s: '-', c: 20 }, { a: 'AIA', b: 'car', s: '+' }, { a: 'car', b: 'inc', s: '+' },
        { a: 'F', b: 'ren', s: '+' }, { a: 'ren', b: 'A', s: '-' }],
      loops: [{ l: 'R', x: 275, y: 140, n: 'Espiral de burnout' }],
    },
    charts: [{ title: 'Analistas', y: 'personas', cols: ['A'] }, { title: 'Fatiga cognitiva', y: 'puntos', cols: ['F'] }, { title: 'Carga por analista', y: 'alertas/analista/día', cols: ['carga'], refs: [{ yk: 'Cs', l: 'Capacidad saludable' }] }],
    refs(p) { return { Cs: p.Cs }; },
    table: [['t', 'Día', 0], ['A', 'Analistas', 3], ['F', 'Fatiga', 2], ['carga', 'Carga', 2], ['inc', 'Incremento', 2], ['rec', 'Recuperación', 2], ['ren', 'Renuncias', 4]],
    sim(p) {
      return run(p.T, p.dt, { A: p.A0, F: p.F0 }, (t, s) => {
        const carga = p.AIA / s.A, inc = Math.max(0, p.kf * (carga - p.Cs)), rec = p.kr * s.F, ren = s.A * p.ku * s.F;
        return { out: { carga, inc, rec, ren }, d: { A: p.h - ren, F: inc - rec }, post: (n) => { n.F = Math.min(100, Math.max(0, n.F)); } };
      });
    },
    answers(c) {
      const [b, w] = c.R, [pb, pw] = c.P;
      const e = b[b.length - 1], ew = w[w.length - 1];
      return [
        { q: '1. Diagrama causal (espiral de desgaste)', a: 'Más alertas por analista → más fatiga (+) → más renuncias (+) → menos analistas (−) → más alertas por analista (+). Con dos enlaces negativos en el ciclo, el efecto neto es positivo: es un bucle de <b>refuerzo (R)</b> de deterioro (burnout).' },
        { q: '2. Estado a los 60 días (base)', a: `Analistas: ${B(fmt(e.A, 2))} (de ${pb.A0}); fatiga cognitiva: ${B(fmt(e.F, 2) + ' / 100')}. Carga final: ${fmt(e.carga, 1)} alertas/analista (capacidad saludable ${pb.Cs}).` },
        { q: '3. What-If: 420 alertas/día', a: `Carga inicial ${fmt(pw.AIA / pw.A0, 1)} &lt; ${pw.Cs}: el incremento de fatiga es 0 y la fatiga cae a ${B(fmt(ew.F, 2))} (de 20); los analistas aumentan a ${B(fmt(ew.A, 2))} (las contrataciones superan a las renuncias). El subsistema social se ${B('estabiliza')}.` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      return `<p>Con 600 alertas/día la carga (${fmt(b[0].carga, 0)}/analista) excede en ${fmt(b[0].carga - 40, 0)} la capacidad saludable, así que la fatiga se estanca en ~${fmt(b[b.length - 1].F, 0)} puntos y la dotación cae a ${fmt(b[b.length - 1].A, 1)}; cada salida eleva la carga de los que quedan (${fmt(b[b.length - 1].carga, 0)} alertas/analista). La contratación de 0.1 personas/día no alcanza a compensar.</p>
      <p>Filtrar falsos positivos (−30 % de alertas) pone la carga en 35 alertas/analista, por debajo de 40: la fatiga decae exponencialmente a ~0 y la dotación crece a ${fmt(w[w.length - 1].A, 1)}. La intervención técnica sobre la IA es más efectiva que la sola contratación para cortar el bucle R.</p>`;
    },
    assumptions: ['La fatiga se acota al rango [0, 100] (escala del enunciado); en este modelo nunca llega al tope.'],
  });

  /* ───────────────────────── PROBLEMA 8 ───────────────────────── */
  P.push({
    id: 8, short: 'Efecto Brooks', title: 'Dinámica de un proyecto de software y efecto Brooks',
    tag: 'Retardos + capacitación', hz: 'T = 20 semanas · Δt = 1 semana',
    context: 'Un proyecto tiene 1,000 story points pendientes. Los Juniors nuevos requieren capacitación impartida por los Seniors, lo que reduce temporalmente la productividad antes de aportar valor.',
    params: [
      { k: 'Tk0', label: 'Tareas pendientes iniciales', unit: 'puntos', v: 1000 },
      { k: 'J0', label: 'Juniors iniciales', unit: 'desarrolladores', v: 4 },
      { k: 'S0', label: 'Seniors iniciales', unit: 'desarrolladores', v: 4 },
      { k: 'tau', label: 'Curva de aprendizaje τap', unit: 'semanas', v: 10 },
      { k: 'PJ', label: 'Productividad Junior', unit: 'puntos/semana', v: 4 },
      { k: 'PS', label: 'Productividad Senior', unit: 'puntos/semana', v: 10 },
      { k: 'kc', label: 'Pérdida de Senior por Junior capacitado', unit: 'puntos/semana', v: 2 },
      { k: 'hireT', label: 'Semana de contratación extra (−1 = ninguna)', unit: 'semana', v: -1 },
      { k: 'hireN', label: 'Juniors contratados de golpe', unit: 'desarrolladores', v: 8 },
      { k: 'T', label: 'Horizonte', unit: 'semanas', v: 20 },
      { k: 'dt', label: 'Paso Δt', unit: 'semana', v: 1 },
    ],
    scenarios: [{ name: 'Base (sin contratación extra)' }, { name: 'What-If: +8 Juniors en la semana 5', ov: { hireT: 5 } }],
    vars: [
      ['Nivel', 'Tareas Pendientes (Tk)', 'puntos', 'Trabajo restante.'],
      ['Nivel', 'Juniors (J)', 'desarrolladores', 'En capacitación.'],
      ['Nivel', 'Seniors (S)', 'desarrolladores', 'Aumenta con la maduración.'],
      ['Flujo', 'Avance', 'puntos/semana', 'J·PJ + S·max(0, PS − 2·J/S)'],
      ['Flujo', 'Maduración', 'devs/semana', 'J / τap'],
      ['Auxiliar', 'Productividad por Senior', 'puntos/semana', 'max(0, PS − 2·J/S)'],
    ],
    eqs: ['Maduración(t) = J(t)/τap', 'Avance(t) = J·PJ + S·max(0, PS − 2·J/S), acotado a Tk/Δt', 'Tk(t+Δt) = Tk − Avance·Δt', 'J(t+Δt) = J − Maduración·Δt  (+ contratación en la semana indicada)', 'S(t+Δt) = S + Maduración·Δt'],
    diagram: {
      w: 640, h: 250, nodes: [
        { id: 'J', t: 's', x: 90, y: 170, l: 'Juniors' }, { id: 'vm', t: 'f', x: 215, y: 170, l: 'Maduración' }, { id: 'S', t: 's', x: 340, y: 170, l: 'Seniors' },
        { id: 'Tk', t: 's', x: 540, y: 170, l: 'Tareas pendientes' }, { id: 'va', t: 'f', x: 540, y: 90, l: 'Avance', lp: 'r' }, { id: 'cap', t: 'a', x: 340, y: 90, l: 'Prod. por Senior' },
        { id: 'hire', t: 'c', x: 90, y: 90 },
      ],
      edges: [{ k: 'm', a: 'hire', b: 'J' }, { k: 'm', a: 'J', b: 'vm' }, { k: 'm', a: 'vm', b: 'S' }, { k: 'm', a: 'va', b: 'Tk' },
        { a: 'J', b: 'cap', s: '-', c: -70 }, { a: 'S', b: 'cap', s: '+' }, { a: 'cap', b: 'va', s: '+' }, { a: 'J', b: 'va', s: '+', c: 100 }, { a: 'S', b: 'va', s: '+', c: -35 }],
      loops: [{ l: 'B', x: 215, y: 115, n: 'Capacitación' }],
    },
    charts: [{ title: 'Tareas pendientes', y: 'puntos', cols: ['Tk'] }, { title: 'Velocidad de avance semanal', y: 'puntos/semana', cols: ['av'] }, { title: 'Productividad por Senior', y: 'puntos/semana', cols: ['ps'] }],
    table: [['t', 'Semana', 0], ['Tk', 'Pendientes', 1], ['J', 'Juniors', 2], ['S', 'Seniors', 2], ['av', 'Avance', 1], ['ps', 'Prod/Senior', 2], ['mad', 'Maduración', 2]],
    sim(p) {
      return run(p.T, p.dt, { Tk: p.Tk0, J: p.J0, S: p.S0 }, (t, s) => {
        const mad = s.J / p.tau, ps = Math.max(0, p.PS - p.kc * s.J / s.S);
        const raw = s.J * p.PJ + s.S * ps, av = Math.min(raw, s.Tk / p.dt);
        return { out: { mad, ps, av, raw }, d: { Tk: -av, J: -mad, S: mad } };
      }, (t, s) => { if (p.hireT >= 0 && Math.abs(t - p.hireT) < 1e-9) s.J += p.hireN; });
    },
    done(rows) { // semana en que se completan las tareas (con interpolación)
      const i = rows.findIndex(r => r.Tk <= 1e-9);
      if (i < 0) return { week: null, frac: null };
      const prev = rows[i - 1];
      return { week: rows[i].t, frac: prev.t + prev.Tk / prev.raw };
    },
    answers(c) {
      const [b, w] = c.R;
      const db = P[7].done(b), dw = P[7].done(w);
      const w4 = at(b, 4), w5 = at(b, 5), x5 = at(w, 5), x6 = at(w, 6);
      return [
        { q: '1. Avance del proyecto (base)', a: `Las 1,000 tareas se completan en la ${B('semana ' + db.week)} (≈ ${fmt(db.frac, 1)} con interpolación). Velocidad: de ${fmt(b[0].av, 1)} puntos/sem (semana 0) a ${fmt(at(b, 14).av, 1)} (semana 14). A la semana 10 quedan ${fmt(at(b, 10).Tk, 0)} puntos.` },
        { q: '2. What-If (Efecto Brooks): +8 Juniors en la semana 5', a: `Velocidad semanal: ${fmt(w5.av, 1)} → ${B(fmt(x5.av, 1))} puntos/sem; la productividad por Senior cae de ${fmt(w5.ps, 2)} a ${B(fmt(x5.ps, 2))} (−${fmt((1 - x5.ps / w5.ps) * 100, 1)} %). El proyecto termina en la ${B('semana ' + dw.week)} (≈ ${fmt(dw.frac, 1)}) frente a la semana ${db.week} de la base: ${B(dw.week < db.week ? 'termina antes' : 'termina después')} (${fmt(Math.abs(db.week - dw.week), 0)} semanas).` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      const x5 = at(w, 5), b5 = at(b, 5);
      // umbral de la pérdida por capacitación a partir del cual contratar de golpe deja de ayudar
      let kth = null;
      for (let k = 2; k <= 60; k += 0.25) {
        const pb = Object.assign({}, c.P[0], { kc: k }), pw = Object.assign({}, c.P[1], { kc: k });
        const db = P[7].done(P[7].sim(pb)), dw = P[7].done(P[7].sim(pw));
        const tb = db.frac === null ? 99 : db.frac, tw = dw.frac === null ? 99 : dw.frac;
        if (tw >= tb) { kth = k; break; }
      }
      return `<p>El efecto Brooks aparece con claridad en la <b>productividad per cápita</b>: cada Senior pasa de ${fmt(b5.ps, 2)} a ${fmt(x5.ps, 2)} puntos/semana porque ahora capacita a ${fmt(x5.J / x5.S, 1)} Juniors por Senior. Sin embargo, con los parámetros del enunciado el aporte directo de los Juniors adicionales (${fmt(8 * 4, 0)} puntos/sem) supera la pérdida de los Seniors, por lo que el avance total sube de ${fmt(b5.av, 1)} a ${fmt(x5.av, 1)} puntos/semana y el proyecto termina antes (semana ${P[7].done(w).week} frente a ${P[7].done(b).week}).</p>
      <p>${kth ? `Si la pérdida por capacitación subiera a ≈ ${fmt(kth, 2)} puntos/semana por cada Junior (en lugar de 2), contratar de golpe dejaría de acelerar el proyecto.` : 'Con pérdidas por capacitación hasta 60 puntos/semana por Junior la contratación sigue acelerando el proyecto.'} <b>Recomendación:</b> contratar temprano y de forma escalonada; la contratación tardía y masiva afecta más porque los Juniors no alcanzan a madurar antes de la entrega.</p>`;
    },
    assumptions: ['La contratación se aplica al inicio de la semana 5 (J += 8 antes de calcular el Avance de esa semana).', 'El Avance se limita a las tareas restantes (Tk/Δt). «Semana de término» es la primera t con Tk = 0, y se informa además la interpolación.', 'Maduración: los Juniors pasan a Seniors a razón J/τap por semana.'],
  });

  /* ───────────────────────── PROBLEMA 9 ───────────────────────── */
  P.push({
    id: 9, short: 'Data Lake', title: 'Crecimiento de datos y costos de almacenamiento en un Data Lake',
    tag: 'Balance con ingesta creciente', hz: 'T = 24 meses · Δt = 1 mes',
    context: 'Una plataforma de analítica ingesta logs y telemetría a un Data Lake en la nube. Para controlar la factura se aplica una política de retención que elimina o archiva datos antiguos cada mes.',
    params: [
      { k: 'A0', label: 'Almacenamiento activo inicial', unit: 'TB', v: 50 },
      { k: 'i0', label: 'Ingesta base', unit: 'TB/mes', v: 10 },
      { k: 'i1', label: 'Crecimiento de la ingesta', unit: 'TB/mes²', v: 0.5 },
      { k: 'fac', label: 'Factor de ingesta efectiva (compresión)', unit: '(0–1)', v: 1 },
      { k: 'pur', label: 'Política de depuración', unit: 'fracción/mes', v: 0.12 },
      { k: 'cost', label: 'Costo de almacenamiento', unit: 'USD/(TB·mes)', v: 23 },
      { k: 'bud', label: 'Presupuesto límite', unit: 'USD/mes', v: 3000 },
      { k: 'T', label: 'Horizonte', unit: 'meses', v: 24 },
      { k: 'dt', label: 'Paso Δt', unit: 'mes', v: 1 },
    ],
    scenarios: [{ name: 'Base (depuración 12 %)' }, { name: 'What-If: Parquet −35 % ingesta, depuración 20 %', ov: { fac: 0.65, pur: 0.2 } }],
    vars: [
      ['Nivel', 'Almacenamiento Activo (A)', 'TB', 'Volumen en el lago.'],
      ['Flujo', 'Ingesta', 'TB/mes', '(10 + 0.5·t)·factor'],
      ['Flujo', 'Depuración', 'TB/mes', 'pur · A'],
      ['Auxiliar', 'Costo mensual', 'USD/mes', '23 · A'],
      ['Auxiliar', 'Costo acumulado', 'USD', 'Σ costo mensual'],
    ],
    eqs: ['Ingesta(t) = (10 + 0.5·t) · factor', 'Depuración(t) = pur · A(t)', 'A(t+Δt) = A + [Ingesta − Depuración]·Δt', 'Costo mensual(t) = 23 · A(t)', 'Costo acumulado(m) = Σ de t=1 a m de Costo mensual(t)'],
    diagram: {
      w: 640, h: 240, nodes: [
        { id: 'c1', t: 'c', x: 70, y: 140 }, { id: 'v1', t: 'f', x: 190, y: 140, l: 'Ingesta' }, { id: 'A', t: 's', x: 320, y: 140, l: 'Almacenamiento' },
        { id: 'v2', t: 'f', x: 450, y: 140, l: 'Depuración' }, { id: 'c2', t: 'c', x: 570, y: 140 },
        { id: 'tm', t: 'p', x: 190, y: 55, l: 'tiempo t' }, { id: 'pur', t: 'p', x: 450, y: 55, l: 'pur' }, { id: 'co', t: 'a', x: 320, y: 215, l: 'Costo mensual' },
      ],
      edges: [{ k: 'm', a: 'c1', b: 'v1' }, { k: 'm', a: 'v1', b: 'A' }, { k: 'm', a: 'A', b: 'v2' }, { k: 'm', a: 'v2', b: 'c2' },
        { a: 'tm', b: 'v1', s: '+' }, { a: 'pur', b: 'v2', s: '+' }, { a: 'A', b: 'v2', s: '+', c: -55 }, { a: 'A', b: 'co', s: '+' }],
      loops: [{ l: 'B', x: 420, y: 205, n: 'Purga' }],
    },
    charts: [{ title: 'Almacenamiento activo', y: 'TB', cols: ['A'] }, { title: 'Costo mensual', y: 'USD/mes', cols: ['costo'], refs: [{ yk: 'bud', l: 'Presupuesto 3,000' }] }, { title: 'Costo acumulado', y: 'USD', cols: ['acum'] }],
    refs(p) { return { bud: p.bud }; },
    table: [['t', 'Mes', 0], ['A', 'Almacenamiento (TB)', 2], ['ing', 'Ingesta', 2], ['dep', 'Depuración', 2], ['costo', 'Costo mensual (USD)', 2], ['acum', 'Costo acumulado (USD)', 2]],
    sim(p) {
      const rows = run(p.T, p.dt, { A: p.A0 }, (t, s) => {
        const ing = (p.i0 + p.i1 * t) * p.fac, dep = p.pur * s.A;
        return { out: { ing, dep, costo: p.cost * s.A }, d: { A: ing - dep } };
      });
      let ac = 0;
      rows.forEach(r => { if (r.t > 0) ac += r.costo; r.acum = ac; });
      return rows;
    },
    answers(c) {
      const [b, w] = c.R, [pb] = c.P;
      const eb = b[b.length - 1], ew = w[w.length - 1];
      const mb = first(b, r => r.costo > pb.bud), mw = first(w, r => r.costo > pb.bud);
      return [
        { q: '1. Evolución y costo acumulado al mes 24', a: `A(24) = ${B(fmt(eb.A, 2) + ' TB')} (desde ${pb.A0}); costo mensual en el mes 24: ${B('USD ' + fmt(eb.costo, 2))}; costo acumulado (meses 1–24): ${B('USD ' + fmt(eb.acum, 2))}.` },
        { q: '2. Mes en que el costo supera USD 3,000/mes', a: `${B(mb ? 'Mes ' + mb.t : 'No se supera')} (costo USD ${mb ? fmt(mb.costo, 2) : '–'}; equivale a A &gt; ${fmt(pb.bud / pb.cost, 1)} TB).` },
        { q: '3. What-If: Parquet −35 % y depuración 20 %', a: `A(24) = ${fmt(ew.A, 2)} TB; costo acumulado USD ${fmt(ew.acum, 2)}. Ahorro en 24 meses: ${B('USD ' + fmt(eb.acum - ew.acum, 2))} (${fmt((1 - ew.acum / eb.acum) * 100, 1)} %). ${mw ? 'El presupuesto se supera en el mes ' + mw.t + '.' : 'El costo mensual nunca supera el presupuesto de USD 3,000 (máximo USD ' + fmt(Math.max(...w.map(r => r.costo)), 2) + ').'}` },
      ];
    },
    analysis(c) {
      const [b, w] = c.R;
      return `<p>Aunque el 12 % mensual de depuración actúa como bucle de balance, la ingesta crece de forma lineal, así que el nivel de equilibrio se desplaza hacia arriba (≈ ingesta/pur): el almacenamiento no se estabiliza y el costo cruza el presupuesto en el mes ${first(b, r => r.costo > 3000).t}. Combinar compresión y una política más agresiva reduce simultáneamente la entrada y el stock: el almacenamiento queda en ${fmt(w[w.length - 1].A, 1)} TB y el costo mensual final es USD ${fmt(w[w.length - 1].costo, 0)}.</p>
      <p><b>Recomendación:</b> adoptar formato columnar comprimido y políticas de ciclo de vida (archivado en capas frías), con el ahorro de aproximadamente USD ${fmt(b[b.length - 1].acum - w[w.length - 1].acum, 0)} en 24 meses.</p>`;
    },
    assumptions: ['«Se depura cada mes el 12» se interpreta como 12 % del volumen almacenado (0.12·A).', 'El costo del mes m se calcula sobre el volumen al cierre del mes (A en t = m). El costo acumulado suma los meses 1 a 24.'],
  });

  /* ───────────────────────── PROBLEMA 10 ───────────────────────── */
  P.push({
    id: 10, short: 'Efecto látigo', title: 'Cadena de suministro de hardware y oscilaciones (efecto látigo)',
    tag: 'Retardos y oscilación', hz: 'T = 30 semanas · Δt = 0.5 semana',
    context: 'Una distribuidora de laptops gestiona su inventario frente a la demanda. Por el retraso entre hacer un pedido y recibir la mercadería, el sistema oscila si reacciona agresivamente a los faltantes.',
    params: [
      { k: 'I0', label: 'Inventario inicial', unit: 'laptops', v: 400 },
      { k: 'P0', label: 'Pedidos en tránsito iniciales', unit: 'laptops', v: 200 },
      { k: 'D1', label: 'Demanda inicial', unit: 'laptops/semana', v: 100 },
      { k: 'D2', label: 'Demanda tras el escalón', unit: 'laptops/semana', v: 130 },
      { k: 'tD', label: 'Semana del escalón', unit: 'semana', v: 4 },
      { k: 'Ides', label: 'Inventario deseado', unit: 'laptops', v: 400 },
      { k: 'tI', label: 'Tiempo de ajuste de inventario τI', unit: 'semanas', v: 4 },
      { k: 'tL', label: 'Lead time del proveedor τL', unit: 'semanas', v: 2 },
      { k: 'regla', label: 'Regla con pedidos en tránsito (0 = no, 1 = sí)', unit: '0/1', v: 0 },
      { k: 'tP', label: 'Tiempo de ajuste de pipeline τP', unit: 'semanas', v: 2 },
      { k: 'T', label: 'Horizonte', unit: 'semanas', v: 30 },
      { k: 'dt', label: 'Paso Δt', unit: 'semana', v: 0.5 },
    ],
    scenarios: [{ name: 'Base (τI = 4)' }, { name: 'What-If A: τI = 1 (reacción nerviosa)', ov: { tI: 1 } }, { name: 'What-If B: τI = 1 + regla con pedidos en tránsito', ov: { tI: 1, regla: 1 } }],
    vars: [
      ['Nivel', 'Inventario (I)', 'laptops', 'Stock disponible.'],
      ['Nivel', 'Pedidos en Tránsito (PT)', 'laptops', 'Pedidos no recibidos.'],
      ['Flujo', 'Ventas', 'laptops/sem', 'min(I/Δt, D)'],
      ['Flujo', 'Órdenes de compra', 'laptops/sem', 'max(0, D + (Ides − I)/τI [+ (D·τL − PT)/τP])'],
      ['Flujo', 'Recepción', 'laptops/sem', 'PT / τL'],
      ['Auxiliar', 'Demanda D(t)', 'laptops/sem', '100 hasta la semana 3.5; 130 desde t = 4'],
    ],
    eqs: ['Ventas(t) = min( I(t)/Δt , D(t) )', 'Órdenes(t) = max(0, D(t) + (Ides − I(t))/τI)', 'Regla propuesta: Órdenes = max(0, D + (Ides − I)/τI + (D·τL − PT)/τP)', 'Recepción(t) = PT(t)/τL', 'I(t+Δt) = I + [Recepción − Ventas]·Δt', 'PT(t+Δt) = PT + [Órdenes − Recepción]·Δt'],
    diagram: {
      w: 640, h: 250, nodes: [
        { id: 'c1', t: 'c', x: 45, y: 160 }, { id: 'vo', t: 'f', x: 145, y: 160, l: 'Órdenes' }, { id: 'PT', t: 's', x: 265, y: 160, l: 'En tránsito' },
        { id: 'vr', t: 'f', x: 385, y: 160, l: 'Recepción', lp: 't' }, { id: 'I', t: 's', x: 505, y: 160, l: 'Inventario' }, { id: 'vv', t: 'f', x: 578, y: 160, l: 'Ventas' }, { id: 'c2', t: 'c', x: 624, y: 160 },
        { id: 'D', t: 'p', x: 145, y: 60, l: 'Demanda D' }, { id: 'gap', t: 'a', x: 330, y: 45, l: 'Brecha de inventario' }, { id: 'tL', t: 'p', x: 385, y: 228, l: 'τL' },
      ],
      edges: [{ k: 'm', a: 'c1', b: 'vo' }, { k: 'm', a: 'vo', b: 'PT' }, { k: 'm', a: 'PT', b: 'vr' }, { k: 'm', a: 'vr', b: 'I' }, { k: 'm', a: 'I', b: 'vv' }, { k: 'm', a: 'vv', b: 'c2' },
        { a: 'D', b: 'vo', s: '+' }, { a: 'I', b: 'gap', s: '-', c: 25 }, { a: 'gap', b: 'vo', s: '+' }, { a: 'PT', b: 'vr', s: '+', c: 40 }, { a: 'tL', b: 'vr', s: '-' }],
      loops: [{ l: 'B', x: 290, y: 95, n: 'Corrección de stock' }],
    },
    charts: [{ title: 'Inventario', y: 'laptops', cols: ['I'], refs: [{ yk: 'Ides', l: 'Inventario deseado' }] }, { title: 'Pedidos en tránsito', y: 'laptops', cols: ['PT'] }, { title: 'Órdenes de compra vs demanda', y: 'laptops/semana', cols: ['ord', 'D'] }],
    refs(p) { return { Ides: p.Ides }; },
    table: [['t', 'Semana', 1], ['I', 'Inventario', 2], ['PT', 'En tránsito', 2], ['D', 'Demanda', 0], ['ven', 'Ventas', 2], ['ord', 'Órdenes', 2], ['rec', 'Recepción', 2]],
    sim(p) {
      return run(p.T, p.dt, { I: p.I0, PT: p.P0 }, (t, s) => {
        const D = t >= p.tD ? p.D2 : p.D1;
        const ven = Math.min(s.I / p.dt, D), rec = s.PT / p.tL;
        let ord = D + (p.Ides - s.I) / p.tI;
        if (p.regla) ord += (D * p.tL - s.PT) / p.tP;
        ord = Math.max(0, ord);
        return { out: { D, ven, rec, ord }, d: { I: rec - ven, PT: ord - rec } };
      });
    },
    answers(c) {
      const [b, a, r] = c.R, [pb] = c.P;
      const st = (rows) => {
        const lo = trough(rows, 'I', pb.tD), hi = rows.filter(x => x.t > lo.t).reduce((m, x) => x.I > m.I ? x : m, lo);
        return { lo, hi };
      };
      const sb = st(b), sa = st(a), sr = st(r);
      return [
        { q: '1. Niveles acoplados (Inventario y Pedidos en Tránsito)', a: 'Dos niveles encadenados: las Órdenes alimentan PT, la Recepción (PT/τL) lo vacía y alimenta I, y las Ventas lo vacían. Ver gráficas de ambos niveles; el retardo τL es el origen de la oscilación.' },
        { q: '2. Mínimo del inventario y sobreabastecimiento (base)', a: `Mínimo: ${B(fmt(sb.lo.I, 2) + ' laptops')} en la semana ${fmt(sb.lo.t, 1)}. Máximo posterior (overshoot): ${B(fmt(sb.hi.I, 2))} en la semana ${fmt(sb.hi.t, 1)} (${fmt(sb.hi.I - pb.Ides, 2)} sobre el deseado de ${pb.Ides}). Inventario final: ${fmt(b[b.length - 1].I, 2)}.` },
        { q: '3. What-If: τI = 1 semana', a: `Mínimo ${B(fmt(sa.lo.I, 2))} (sem ${fmt(sa.lo.t, 1)}) y máximo ${B(fmt(sa.hi.I, 2))} (sem ${fmt(sa.hi.t, 1)}): overshoot de ${fmt(sa.hi.I - pb.Ides, 2)} laptops (vs ${fmt(sb.hi.I - pb.Ides, 2)} en la base) y oscilaciones que tardan más en apagarse. Pedidos máximos: ${fmt(Math.max(...a.map(x => x.ord)), 1)}/sem frente a ${fmt(Math.max(...b.map(x => x.ord)), 1)}. Con la regla que incorpora el pipeline: mínimo ${fmt(sr.lo.I, 2)}, máximo ${fmt(sr.hi.I, 2)} (overshoot ${fmt(sr.hi.I - pb.Ides, 2)}): oscilación amortiguada.` },
      ];
    },
    analysis(c) {
      const [b, a, r] = c.R;
      const amp = (rows) => { const x = rows.filter(q => q.t >= 20).map(q => q.I); return Math.max(...x) - Math.min(...x); };
      return `<p><b>Fenómeno:</b> con τI = 1 el gestor corrige casi todo el faltante en una semana, pero ignora que ya hay mercadería en camino (retardo τL = 2). Los pedidos duplican la corrección y la mercadería llega cuando el faltante ya pasó, lo que produce sobreabastecimiento y nuevas correcciones: es el efecto látigo. Entre las semanas 20 y 30 el inventario todavía fluctúa ${fmt(amp(a), 2)} laptops con τI = 1 (frente a ${fmt(amp(b), 2)} en la base).</p>
      <p><b>Regla propuesta:</b> Órdenes = D + (Ides − I)/τI + (D·τL − PT)/τP, donde D·τL es el pipeline deseado. Al descontar lo que ya está en camino, el pedido compensa solo el faltante real. Con τP = τL = 2 el overshoot baja de ${fmt(Math.max(...a.map(x => x.I)) - 400, 1)} a ${fmt(Math.max(...r.map(x => x.I)) - 400, 1)} laptops y el sistema se estabiliza en el nuevo punto de equilibrio (I = 400, PT = D·τL = 260).</p>`;
    },
    assumptions: ['El escalón de demanda ocurre en t = 4 (D = 130 desde la semana 4; D = 100 de la semana 0 a 3.5).', 'Mínimo/overshoot se buscan después de la semana del escalón. La «regla con pedidos en tránsito» es una propuesta: Órdenes += (D·τL − PT)/τP, con τP = 2.'],
  });

  /* ───────────── utilidades públicas ───────────── */
  function defaults(pr) { // valores por escenario: base + overrides
    const vals = pr.scenarios.map(sc => { const o = {}; pr.params.forEach(p => { o[p.k] = (sc.ov && p.k in sc.ov) ? sc.ov[p.k] : p.v; }); return o; });
    return vals;
  }
  function simulate(pr, vals) {
    const R = vals.map(v => pr.sim(v));
    return { P: vals, R };
  }
  function refsOf(pr, v) {
    const m = pr.refs ? pr.refs(v) : {};
    return m;
  }

  root.SD = { PROBLEMS: P, fmt, defaults, simulate, refsOf, run };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SD;
})(typeof window !== 'undefined' ? window : globalThis);
