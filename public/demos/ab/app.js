// Посчитано в Python по ab_test/data/experiment_sample.csv. Сырьё: n, конверсии,
// показы/клики. Производные: SE разницы — аппроксимация Уолда для конверсии и
// delta-method для ratio-метрики CTR. Мощность и MDE браузер считает от этих SE,
// а не из сырых строк.
const D = {
  srm: {nA:292, nB:308, chi2:0.4267, p:0.5136, flagAt:0.001},
  conv: {nA:292, nB:308, kA:46, kB:57, rA:15.753, rB:18.506, abs:2.753, rel:17.476, se:3.0727},
  ctr:  {kA:582, kB:658, xA:11621, xB:12227, rA:5.0082, rB:5.3815, abs:0.3734, rel:7.455, se:0.29605}
};

const $ = id => document.getElementById(id);
const n1 = v => v.toFixed(1).replace(".", ",");
const n2 = v => v.toFixed(2).replace(".", ",");
const sg = v => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(2).replace(".", ",");

// Нормальный CDF (Zelen & Severo 26.2.17) и обратный к нему бисекцией по тому же
// CDF — одна функция на мощность и на границы интервала, чтобы они не разъехались.
function phi(x){
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 +
            t * (-1.821255978 + t * 1.330274429))));
  return x >= 0 ? 1 - p : p;
}
function zcrit(a){
  let lo = 0, hi = 6;
  for (let i = 0; i < 80; i++){ const m = (lo + hi) / 2; if (phi(m) < 1 - a / 2) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// ── SRM: детерминировано, рисуется один раз ─────────────────────────────────
const s = D.srm, shareA = s.nA / (s.nA + s.nB) * 100, shareB = 100 - shareA;
const ok = s.p > s.flagAt;
$("srmFlag").className = "demo-flag" + (ok ? " demo-flag--ok" : "");
$("srmFlag").textContent = (ok ? "SRM не обнаружен" : "SRM обнаружен") +
  " — χ² = " + n2(s.chi2) + ", p = " + n2(s.p) + " (порог 0,001)";

const cvScale = 20; // ось графика конверсии: 0…20%
$("cvAbs").textContent = sg(D.conv.abs) + " pp";
$("cvRel").textContent = sg(D.conv.rel) + "%";
$("cvRaw").textContent = "Сырьё: A — " + D.conv.kA + " конверсий из " + D.conv.nA +
  ", B — " + D.conv.kB + " из " + D.conv.nB + ". CTR: A " + D.ctr.kA + "/" + D.ctr.xA +
  ", B " + D.ctr.kB + "/" + D.ctr.xB + ".";

// ── Шкала интервала: у каждой метрики своя ──────────────────────────────────
// Конверсия и CTR живут в разных диапазонах (2,75 pp против 0,37 pp), поэтому
// общая ось сделала бы один из интервалов невидимым. Чипы выбирают метрику;
// обе текстовые строки ниже остаются на месте, так что переключение ничего
// не скрывает — меняется только полоса.
const CI = {
  conv: {label:"Конверсия", lo:-6, hi:12, ticks:[-5, 0, 5, 10]},
  ctr:  {label:"CTR (ratio)", lo:-0.5, hi:1.5, ticks:[-0.5, 0, 0.5, 1]}
};
let ciMetric = "conv";
const ciVal = () => (ciMetric === "conv" ? D.conv : D.ctr);
$("pwN").textContent = D.conv.nA + " / " + D.conv.nB;

// ── Интерактив: α и гипотетический эффект пересчитывают интервал и мощность ─
const al = $("al"), ef = $("ef");
const marks = Array.from(document.querySelectorAll("[data-chart]"));
const chartEl = {};
marks.forEach(el => { chartEl[el.dataset.chart] = el; });

// The engine draws the four arm bars as meters: a track and a fill, exactly the
// `.track`/`.bar` pair they replace. The label and the value ride in the same
// viewBox, so a row is one <svg> and the plan rule is the only overlay.
function renderMeters(){
  demoChart(chartEl.srmA, {
    type: "meter", value: shareA, min: 0, max: 100, height: 30,
    label: "Контроль A", display: s.nA + " · " + n1(shareA) + "%",
    aria: "SRM: доля контроля A — " + s.nA + " из " + (s.nA + s.nB),
  });
  demoChart(chartEl.srmB, {
    type: "meter", value: shareB, min: 0, max: 100, height: 30,
    label: "Вариант B", display: s.nB + " · " + n1(shareB) + "%",
    aria: "SRM: доля варианта B — " + s.nB + " из " + (s.nA + s.nB),
  });
  demoChart(chartEl.cvA, {
    type: "meter", value: D.conv.rA, min: 0, max: cvScale, height: 30,
    label: "Контроль A", display: n2(D.conv.rA) + "%",
    aria: "Конверсия контроля A — " + D.conv.kA + " из " + D.conv.nA,
  });
  demoChart(chartEl.cvB, {
    type: "meter", value: D.conv.rB, min: 0, max: cvScale, height: 30,
    label: "Вариант B", display: n2(D.conv.rB) + "%",
    aria: "Конверсия варианта B — " + D.conv.kB + " из " + D.conv.nB,
  });
}

// The rail's x domain comes from its own rows, and a CI must sit on the FIXED
// axis the ticks promise (CI[metric].lo…hi), not on its own bounds — otherwise
// every α would stretch the interval to the full width and the slider would
// move nothing. Two domain-only rows pin the ends of that axis; they are drawn
// at y = 71 and 101 in a 64-unit viewBox, so the viewport clips them and the
// visible rail carries just the one estimate.
function drawRail(){
  const m = ciVal(), M = CI[ciMetric];
  const a = +al.value, z = zcrit(a);
  const lo = m.abs - z * m.se, hi = m.abs + z * m.se;
  const rows = [
    {real: 1, value: m.abs, lo: lo, hi: hi},
    {value: M.lo, lo: M.lo, hi: M.lo},
    {value: M.hi, lo: M.hi, hi: M.hi}
  ];
  demoChart(chartEl.ci, {
    type: "rail", data: rows, lo: d => d.lo, hi: d => d.hi, value: d => d.value,
    zero: true, height: 64,
    tip: d => (d.real ? M.label + " · " + sg(m.abs) + " pp · ДИ при α = " +
      n2(a) + ": [" + sg(lo) + "; " + sg(hi) + "]" : null),
    aria: M.label + ": " + sg(m.abs) + " pp, ДИ при α = " + n2(a) +
      " [" + sg(lo) + "; " + sg(hi) + "]",
  });
  return {m: m, M: M, a: a, z: z, lo: lo, hi: hi};
}

function update(){
  const {m, M, a, z, lo, hi} = drawRail();
  const power = phi(+ef.value / D.conv.se - z);

  renderMeters();
  demoChart(chartEl.power, {
    type: "meter", value: power * 100, min: 0, max: 100, height: 30,
    aria: "Мощность " + n1(power * 100) + "% при эффекте " + n1(+ef.value) + " pp; цель 80%",
  });

  const cvLo = D.conv.abs - z * D.conv.se, cvHi = D.conv.abs + z * D.conv.se;
  const ctLo = D.ctr.abs - z * D.ctr.se, ctHi = D.ctr.abs + z * D.ctr.se;

  // The rail plots from 6px to W-6 (the engine's PAD); the tick strip and the
  // "0 pp" caption mirror that inset, so a label sits under its own value.
  const span = M.hi - M.lo;
  $("ciZeroLab").style.left = "calc(6px + (100% - 12px) * " + (0 - M.lo) / span + ")";
  M.ticks.forEach((t, i) => {
    const el = $("ciT" + i);
    el.style.left = (t - M.lo) / span * 100 + "%";
    el.textContent = (t > 0 ? "+" : "") + String(t).replace(".", ",") + " pp";
  });
  $("ciConv").textContent = sg(D.conv.abs) + " pp, ДИ [" + sg(cvLo) + "; " + sg(cvHi) + "]";
  $("ciCtr").textContent = sg(D.ctr.abs) + " pp, ДИ [" + sg(ctLo) + "; " + sg(ctHi) + "]";

  const crosses = cvLo <= 0 && cvHi >= 0;
  $("ciFlag").className = "demo-flag" + (crosses ? "" : " demo-flag--ok");
  $("ciFlag").textContent = crosses
    ? "ДИ пересекает 0 pp при α = " + n2(a) + " — разницу нельзя отличить от нуля"
    : "ДИ не пересекает 0 pp при α = " + n2(a) + " — эффект отличим от нуля";

  const mde = (z + 0.84162) * D.conv.se;
  // При ползунке на наблюдаемом эффекте это достигнутая мощность; сдвинули —
  // это мощность при допущенном эффекте. Подпись обязана это различать.
  $("pwPlab").textContent = (+ef.value === 2.75 ? "Достигнутая" : "При эффекте " + n1(+ef.value) + " pp") +
    " мощность";
  $("pwP").textContent = n1(power * 100) + "%";
  $("pwM").textContent = sg(mde) + " pp (+" + n1(mde / D.conv.rA * 100) + "%)";
  $("alv").textContent = n2(a);
  $("efv").textContent = n1(+ef.value) + " pp";

  // Доступное имя каждой метки: то же число, что в тултипе, но прочитанное
  // без наведения. sr-only-дублей не заводим — aria-label и есть этот текст.
  chartEl.srmA.setAttribute("aria-label",
    "Доля контроля A: " + D.srm.nA + " из " + (D.srm.nA + D.srm.nB) + " — " + n1(shareA) + "%, план 50%");
  chartEl.srmB.setAttribute("aria-label",
    "Доля варианта B: " + D.srm.nB + " из " + (D.srm.nA + D.srm.nB) + " — " + n1(shareB) + "%, план 50%");
  chartEl.cvA.setAttribute("aria-label",
    "Конверсия контроля A: " + n2(D.conv.rA) + "% (" + D.conv.kA + " из " + D.conv.nA + ")");
  chartEl.cvB.setAttribute("aria-label",
    "Конверсия варианта B: " + n2(D.conv.rB) + "% (" + D.conv.kB + " из " + D.conv.nB + ")");
  chartEl.ci.setAttribute("aria-label",
    M.label + ": " + sg(m.abs) + " pp, ДИ при α = " + n2(a) + " [" + sg(lo) + "; " + sg(hi) + "]");
  chartEl.power.setAttribute("aria-label",
    "Мощность " + n1(power * 100) + "% при эффекте " + n1(+ef.value) + " pp; цель 80%");
}

// ── Тултип ──────────────────────────────────────────────────────────────────
// Содержимое собирается из текущего состояния (α, эффект, метрика), поэтому
// подсказка не расходится с пересчитанной полосой.
const tip = $("tip");
function tipHtml(key){
  const a = +al.value, z = zcrit(a);
  if (key === "srmA" || key === "srmB"){
    const A = key === "srmA", n = A ? D.srm.nA : D.srm.nB;
    return "<b>" + (A ? "Контроль A" : "Вариант B") + "</b> · " + n + " из " +
      (D.srm.nA + D.srm.nB) + " · " + n1(A ? shareA : shareB) +
      '%<span class="sub">План — 50,0% на руку</span>';
  }
  if (key === "cvA" || key === "cvB"){
    const A = key === "cvA";
    return "<b>Конверсия " + (A ? "A" : "B") + "</b> · " + n2(A ? D.conv.rA : D.conv.rB) + "%" +
      '<span class="sub">' + (A ? D.conv.kA + " из " + D.conv.nA : D.conv.kB + " из " + D.conv.nB) +
      " · разница " + sg(D.conv.abs) + " pp</span>";
  }
  if (key === "ci"){
    const m = ciVal(), M = CI[ciMetric];
    const lo = m.abs - z * m.se, hi = m.abs + z * m.se;
    return "<b>" + M.label + "</b> · " + sg(m.abs) + ' pp<span class="sub">ДИ при α = ' +
      n2(a) + ": [" + sg(lo) + "; " + sg(hi) + "]</span>";
  }
  const power = phi(+ef.value / D.conv.se - z);
  const mde = (z + 0.84162) * D.conv.se;
  return "<b>Мощность " + n1(power * 100) + "%</b>" + '<span class="sub">Эффект ' +
    n1(+ef.value) + " pp · цель 80% · MDE " + sg(mde) + " pp</span>";
}

function placeTip(x, y){
  tip.style.left = Math.max(8, Math.min(x, window.innerWidth - 288)) + "px";
  tip.style.top = Math.max(8, Math.min(y, window.innerHeight - 104)) + "px";
}
function showTip(el, x, y){
  tip.innerHTML = tipHtml(el.dataset.chart);
  placeTip(x, y);
  tip.classList.add("is-visible");
}
function hideTip(){ tip.classList.remove("is-visible"); }

marks.forEach(el => {
  el.addEventListener("mouseenter", () => {
    const r = el.getBoundingClientRect();
    showTip(el, r.left + 8, r.bottom + 8);
  });
  el.addEventListener("mousemove", e => showTip(el, e.clientX + 14, e.clientY + 14));
  el.addEventListener("mouseleave", hideTip);
  el.addEventListener("focus", () => {
    const r = el.getBoundingClientRect();
    showTip(el, r.left, r.bottom + 8);
  });
  el.addEventListener("blur", hideTip);
});

// Tab попадает в каждую метку; стрелки ходят по тому же порядку, что в DOM.
// Скрытые вкладки (demo-tabs.js) фокус не принимают, поэтому стрелки ходят
// только по видимым меткам — иначе фокус уходил бы в невидимую панель.
marks.forEach(el => {
  el.addEventListener("keydown", e => {
    const visible = marks.filter(m => m.getClientRects().length);
    const n = visible.length, i = visible.indexOf(el);
    let j = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    else if (e.key === "Escape"){ hideTip(); return; }
    if (j === null || i < 0) return;
    e.preventDefault();
    visible[j].focus();
  });
});

// ── Чипы метрики: клик и стрелки при выбранном чипе ─────────────────────────
const ciPick = $("ciPick");
function setMetric(k){
  ciMetric = k;
  Array.from(ciPick.querySelectorAll("button")).forEach(b => {
    b.setAttribute("aria-pressed", String(b.dataset.k === k));
  });
  update();
}
ciPick.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (b) setMetric(b.dataset.k);
});
ciPick.addEventListener("keydown", e => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const bs = Array.from(ciPick.querySelectorAll("button"));
  const i = bs.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const j = (i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length;
  bs[j].focus();
  setMetric(bs[j].dataset.k);
});

al.addEventListener("input", update);
ef.addEventListener("input", update);
update();
