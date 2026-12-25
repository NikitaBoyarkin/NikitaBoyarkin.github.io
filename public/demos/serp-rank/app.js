// Реальные числа проекта. Показы и клики — data/processed/funnel_by_position.parquet
// (агрегат по позиции выдачи, 12 000 поисков). EM-кривая осмотра, сетка η и метрики
// оракулов — reports/ranking_eval.json (propensity_estimated, sensitivity.eta,
// policies, divergence).
const IMP = [12000,12000,12000,12000,12000,10918,9807,8762,7674,6580,5461,4382,3282,2164,1106];
const CLK = [8219,3534,2072,1504,1178,840,600,474,338,278,210,135,119,54,32];
const EM  = [1.0,0.4397,0.2658,0.1981,0.1585,0.126,0.1009,0.0894,0.0729,0.0698,0.0632,0.0507,0.0598,0.0416,0.0484];
const ETA = [0.6,0.8,1.0,1.2,1.4,1.6];
// ΔNDCG@10 и Δ₽ за поиск на сетке η (relevance минус revenue), из ranking_eval.json.
const SENS = [[0.0688,-309.7],[0.0688,-327.5],[0.0688,-330.1],[0.0688,-324.9],[0.0688,-315.8],[0.0688,-305.3]];

const POS = IMP.map((_, i) => i + 1);
const NIMP = IMP.reduce((a, b) => a + b, 0);
const NCLK = CLK.reduce((a, b) => a + b, 0);
const NAIVE = POS.map((_, i) => CLK[i] / IMP[i]);
const EM_CURVE = POS.map((_, i) => CLK[i] / IMP[i] / EM[i]);
const NAIVE_ALL = NCLK / NIMP;              // 0,163
const EM_ALL = POS.reduce((s, _p, i) => s + CLK[i] / EM[i], 0) / NIMP;   // 0,629
const POSDATA = POS.map((p, i) => ({p: p, naive: NAIVE[i], em: EM_CURVE[i]}));

// Наивный CTR позиции p = клики/показы. IPW домножает на 1/e(p), e(p) = (1/p)^η;
// взвешенный по показам общий CTR — Σ(клики·p^η) / Σпоказы.
const etaOverall = e => POS.reduce((s, p, i) => s + CLK[i] * Math.pow(p, e), 0) / NIMP;

const fmt = (v, d) => v.toFixed(d).replace(".", ",");
// Движок берёт размер из хоста (1 unit = 1 px); высота задана, чтобы viewBox
// совпал с CSS-высотой .plotwrap и overlay считал ту же шкалу.
const CHART_H = 300, SWEEP_H = 260, LEFT_PAD = 46, RIGHT_PAD = 14;

// Общая рамка хоста в координатах обёртки: движок внутри хоста отступает 6px.
function hostBox(host){
  const Ww = host.parentNode.clientWidth || 660;
  const Wh = Math.max(276, host.clientWidth || 320);
  const sx = host.clientWidth ? host.clientWidth / Wh : 1;
  return {Ww: Ww, Wh: Wh, x0: LEFT_PAD + 6 * sx, x1: LEFT_PAD + (Wh - 6) * sx};
}

// ── График 1: CTR по позиции, наивный против восстановленного ──
function chartSpec(key, aria, points){
  return {
    type:"line",
    data:POSDATA,
    x:d => d.p,
    value:d => d[key],
    min:0,
    max:0.7,
    height:CHART_H,
    points:points,
    // Одна цель на позицию показывает обе серии — как в подписи тултипа.
    tip:d => "позиция " + d.p + ": наивный CTR " + fmt(d.naive, 3) + ", IPW " + fmt(d.em, 3),
    aria:aria,
  };
}

function drawChartOverlay(){
  const host = document.getElementById("chartNaive");
  const ov = document.getElementById("chartHits");
  const box = hostBox(host);
  const y = d3.scaleLinear().domain([0, 0.7]).range([CHART_H - 34, 26]);
  const x = d3.scaleLinear().domain([1, 15]).range([box.x0, box.x1]);
  let s = "";

  // Сетка: 0 — базовая линия движка; 0,35 и 0,70 добавляет overlay.
  [0.35, 0.7].forEach(v => {
    s += '<line class="dv-axis" x1="' + box.x0 + '" y1="' + y(v) + '" x2="' + box.x1 +
      '" y2="' + y(v) + '" stroke-width="1"/>';
  });
  [0, 0.35, 0.7].forEach(v => {
    s += '<text class="dv-label" x="' + (box.x0 - 8) + '" y="' + (y(v) + 3) +
      '" text-anchor="end" font-size="10">' + fmt(v, 2) + "</text>";
  });
  [1, 5, 10].forEach(p => {
    s += '<text class="dv-label" x="' + x(p) + '" y="' + (CHART_H - 19) +
      '" text-anchor="middle" font-size="10">' + p + "</text>";
  });
  s += '<text class="dv-label" x="' + box.x1 + '" y="' + (CHART_H - 19) +
    '" text-anchor="end" font-size="10">15</text>';
  s += '<text class="dv-label" x="' + box.x0 + '" y="' + (CHART_H - 4) +
    '" text-anchor="start" font-size="10">позиция →</text>';

  // Столбец-цель на позицию: у точки две серии, поэтому одна цель показывает
  // обе — 15 таб-стопов вместо 30. Клип по краям, чтобы не выйти за поля.
  const slot = (box.x1 - box.x0) / 14;
  POSDATA.forEach(d => {
    const left = Math.max(box.x0, x(d.p) - slot / 2);
    const right = Math.min(box.x1, x(d.p) + slot / 2);
    const label = "позиция " + d.p + ": наивный CTR " + fmt(d.naive, 3) +
      ", IPW " + fmt(d.em, 3);
    s += '<rect class="hit" x="' + left + '" y="26" width="' + (right - left) +
      '" height="' + (CHART_H - 34 - 26) + '" tabindex="0" role="img" aria-label="' + label +
      '" data-tip="' + label + '"></rect>';
  });
  ov.setAttribute("viewBox", "0 0 " + box.Ww + " " + CHART_H);
  ov.innerHTML = s;
}

function renderChart(){
  demoChart(document.getElementById("chartNaive"),
    chartSpec("naive", "Наивный CTR по позициям выдачи 1–15", false));
  demoChart(document.getElementById("chartEm"),
    chartSpec("em", "Восстановленный IPW CTR по позициям 1–15 через EM-кривую осмотра", true));
  drawChartOverlay();
}

// ── График 2: свип η — восстановленный CTR как функция η ──
const YMAX_SWEEP = 1.4;
const out = {
  eta: document.getElementById("etaVal"), ctr: document.getElementById("kEta"),
  ratio: document.getElementById("kRatio"), gap: document.getElementById("kGap"),
  dn: document.getElementById("kDn"), dr: document.getElementById("kDr")
};

function drawSweepOverlay(i, vals){
  const host = document.getElementById("sweep");
  const ov = document.getElementById("sweepHits");
  const box = hostBox(host);
  const y = d3.scaleLinear().domain([0, YMAX_SWEEP]).range([SWEEP_H - 34, 26]);
  const x = d3.scaleLinear().domain([ETA[0], ETA[ETA.length - 1]]).range([box.x0, box.x1]);
  let s = "";

  // Сетка: 0 — базовая линия движка; 0,70 и 1,40 добавляет overlay.
  [0.7, YMAX_SWEEP].forEach(v => {
    s += '<line class="dv-axis" x1="' + box.x0 + '" y1="' + y(v) + '" x2="' + box.x1 +
      '" y2="' + y(v) + '" stroke-width="1"/>';
  });
  [0, 0.7, YMAX_SWEEP].forEach(v => {
    s += '<text class="dv-label" x="' + (box.x0 - 8) + '" y="' + (y(v) + 3) +
      '" text-anchor="end" font-size="10">' + fmt(v, 2) + "</text>";
  });
  ETA.forEach(e => {
    s += '<text class="dv-label" x="' + x(e) + '" y="' + (SWEEP_H - 19) +
      '" text-anchor="middle" font-size="10">' + fmt(e, 1) + "</text>";
  });
  s += '<text class="dv-label" x="' + box.x0 + '" y="' + (SWEEP_H - 4) +
    '" text-anchor="start" font-size="10">η →</text>';

  // Опорные уровни: наивный (смещённый) и EM-оценка (восстановленный). Разный
  // штрих у каждого, чтобы они различались и без цвета — цвет здесь дублирующий канал.
  [[NAIVE_ALL, "ref-line", "наивный " + fmt(NAIVE_ALL, 3), "2 4"],
   [EM_ALL, "em-line", "EM " + fmt(EM_ALL, 3), "9 4"]].forEach(r => {
    const at = y(r[0]);
    s += '<line class="' + r[1] + '" x1="' + box.x0 + '" y1="' + at + '" x2="' + box.x1 +
      '" y2="' + at + '" stroke-width="2" stroke-dasharray="' + r[3] + '"/>';
    // Подпись под своей линией: над линией она садится на верхнюю линию сетки,
    // у самой линии — задевает пунктир.
    s += '<text class="dv-label" x="' + (box.x0 + 6) + '" y="' + (at + 17) +
      '" font-size="10">' + r[2] + "</text>";
  });

  // Текущая точка: вертикаль + маркер, чтобы ползунок читался на графике.
  s += '<line class="em-line" x1="' + x(ETA[i]) + '" y1="26" x2="' + x(ETA[i]) +
    '" y2="' + (SWEEP_H - 34) + '" stroke-width="1"/>';
  s += '<circle class="dv-s1" cx="' + x(ETA[i]) + '" cy="' + y(vals[i]) + '" r="6"/>';
  // Число у маркера: якорь уводит подпись от правого края, иначе последняя
  // точка сетки обрезается.
  const last = i === ETA.length - 1;
  s += '<text class="dv-ink" x="' + (x(ETA[i]) + (last ? -8 : 8)) + '" y="' + (y(vals[i]) - 11) +
    '" text-anchor="' + (last ? "end" : "start") + '" font-size="10">' + fmt(vals[i], 3) + "</text>";

  // Прозрачные цели r=10 — последним слоем, поверх маркеров: иначе маркер
  // текущей точки перехватывал бы наведение ровно в центре.
  vals.forEach((v, k) => {
    const label = "η " + fmt(ETA[k], 1) + ": IPW CTR " + fmt(v, 3) +
      ", в " + fmt(v / NAIVE_ALL, 2) + " раза выше наивного, отклонение от EM " +
      (v >= EM_ALL ? "+" : "−") + fmt(Math.abs(v - EM_ALL), 3);
    s += '<circle class="hit" cx="' + x(ETA[k]) + '" cy="' + y(v) + '" r="10" ' +
      'tabindex="0" role="img" aria-label="' + label + '" data-tip="' + label + '"></circle>';
  });
  ov.setAttribute("viewBox", "0 0 " + box.Ww + " " + SWEEP_H);
  ov.innerHTML = s;
}

function drawSweep(i){
  const vals = ETA.map(e => etaOverall(e));
  demoChart(document.getElementById("sweep"), {
    type:"line",
    data:ETA.map((e, k) => ({e:e, v:vals[k]})),
    x:d => d.e,
    value:d => d.v,
    min:0,
    max:YMAX_SWEEP,
    height:SWEEP_H,
    points:true,
    tip:d => "η " + fmt(d.e, 1) + ": IPW CTR " + fmt(d.v, 3),
    aria:"Восстановленный IPW CTR как функция η от 0,6 до 1,6, с опорными уровнями наивного CTR и EM-оценки",
  });
  drawSweepOverlay(i, vals);

  out.eta.textContent = fmt(ETA[i], 1);
  out.ctr.textContent = fmt(vals[i], 3);
  out.ratio.textContent = fmt(vals[i] / NAIVE_ALL, 2) + "×";
  out.gap.textContent = (vals[i] >= EM_ALL ? "+" : "−") + fmt(Math.abs(vals[i] - EM_ALL), 3);
  out.dr.textContent = fmt(SENS[i][1], 1);
  // Ползунок объявляет не номер шага, а η и полученный CTR.
  document.getElementById("eta").setAttribute("aria-valuetext",
    "η " + fmt(ETA[i], 1) + ", IPW CTR " + fmt(vals[i], 3));
}

document.getElementById("eta").addEventListener("input", e => drawSweep(+e.target.value));

// Смена вкладки и resize: движок перерисовывает хосты сам, overlay считает
// ширину заново здесь (демо-табы шлют событие resize после показа панели).
addEventListener("resize", () => requestAnimationFrame(() => {
  renderChart();
  drawSweep(+document.getElementById("eta").value);
}));

// ── Тултип: одна подсказка на доску; hover и focus читают один data-tip.
// aria-hidden, потому что тот же текст уже в aria-label у каждой цели.
const tip = document.getElementById("tip");
const tipShow = (el, x, y) => {
  const text = el.getAttribute("data-tip");
  if(!text) return;
  tip.textContent = text;
  tip.classList.add("is-visible");
  const w = tip.offsetWidth || 220, h = tip.offsetHeight || 0;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 12)) + "px";
  tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 14)) + "px";
};
["chartWrap", "sweepWrap"].forEach(id => {
  const host = document.getElementById(id);
  host.addEventListener("pointerover", e => {
    const t = e.target.closest("[data-tip]"); if(t) tipShow(t, e.clientX, e.clientY);
  });
  host.addEventListener("pointerout", e => {
    if(e.target.closest("[data-tip]")) tip.classList.remove("is-visible");
  });
  host.addEventListener("focusin", e => {
    const t = e.target.closest("[data-tip]");
    if(t){ const r = t.getBoundingClientRect(); tipShow(t, r.left + r.width / 2, r.bottom); }
  });
  host.addEventListener("focusout", () => tip.classList.remove("is-visible"));
});

renderChart();
drawSweep(3);
