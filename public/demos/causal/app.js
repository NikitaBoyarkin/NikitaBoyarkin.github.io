// Посчитано в Python на causal-uplift/data/experiment.csv через src/uplift.py и
// src/eval.py проекта (тот же seed): qini/auuc воспроизводят reports/metrics.json
// до знака. cum[i] = [uplift в топ-k, п.п., доля конверсий в обработке, в контроле,
// n обработки, n контроля]; dec = uplift внутри дециля, п.п.
const D = {
  n:6000, nT:2970, nC:3030, base:1.15,
  K:[10,20,30,40,50,60,70,80,90,100],
  m:{
    s:{name:"S-learner", qini:0.00291, z:1.72,
       cum:[[6.37,56.4,50.0,314,286],[4.19,62.6,58.4,609,591],[4.43,63.5,59.1,896,904],
            [4.74,67.8,63.1,1197,1203],[3.22,69.3,66.1,1482,1518],[2.37,69.8,67.5,1790,1810],
            [1.58,70.5,68.9,2064,2136],[1.33,72.7,71.3,2364,2436],[1.21,73.8,72.6,2660,2740],
            [1.15,74.5,73.4,2970,3030]],
       dec:[6.02,3.58,4.80,5.15,-2.02,-1.93,-2.27,-1.00,1.31,-0.90]},    t:{name:"T-learner", qini:0.00142, z:0.81,
       cum:[[4.35,58.1,53.8,308,292],[7.41,64.2,56.8,612,588],[4.95,66.3,61.4,927,873],
            [2.89,68.6,65.7,1204,1196],[1.05,70.2,69.1,1488,1512],[0.22,70.8,70.6,1783,1817],
            [0.80,72.4,71.6,2055,2145],[1.17,73.7,72.5,2348,2452],[1.34,74.6,73.3,2656,2744],
            [1.15,74.5,73.4,2970,3030]],
       dec:[4.64,10.26,-0.08,-1.44,-5.20,-3.14,4.61,3.47,3.02,-0.91]},
    o:{name:"Оракул τ", qini:0.00378, z:2.25,
       cum:[[1.91,56.3,54.4,284,316],[3.77,58.7,54.9,603,597],[5.85,61.4,55.6,902,898],
            [5.49,67.6,62.2,1224,1176],[4.15,69.5,65.4,1528,1472],[3.38,71.6,68.3,1813,1787],
            [2.47,72.4,70.0,2098,2102],[1.60,72.9,71.3,2354,2446],[0.99,73.4,72.4,2670,2730],
            [1.15,74.5,73.4,2970,3030]],
       dec:[8.12,1.22,9.06,0.61,-1.84,-1.38,0.53,0.60,0.60,-5.67],
       warn:"Не модель, а верхняя граница: ранжирование по известному τ."}
  },
  // ATE по y_cont: наивная и CUPED, с 95% ДИ (reports/metrics.json).
  ate:{naive:[0.2704,0.2323,0.3084], cuped:[0.2756,0.2474,0.3039], vr:44.9},
  // ATT и ATO посчитаны к тому же исходу: IPW и overlap-веса по propensity-скору
  // логистической регрессии на (x_pre, segment), бутстрап 1000 прогонов.
  est:{att:[0.27615,0.19434,0.35983], ato:[0.27546,0.23805,0.31293], ps:[0.489,0.502]},
  nullSd:0.0016
};

const $ = id => document.getElementById(id);
const n1 = v => v.toFixed(1).replace(".", ",");
const n2 = v => v.toFixed(2).replace(".", ",");
const n3 = v => v.toFixed(3).replace(".", ",");
const n4 = v => v.toFixed(4).replace(".", ",");
const sg = (v, f) => (v > 0 ? "+" : "−") + Math.abs(v).toFixed(f || 2).replace(".", ",");

// ── Оценка эффекта: два интервала на одной шкале ───────────────────────────
// Движок берёт домен из самих интервалов (zero:false), поэтому шкала рейла —
// [min lo; max hi]; подписи тиков считаются из того же домена.
const ATE_ROWS = [
  {name:"ATE, наивная", v:D.ate.naive[0], lo:D.ate.naive[1], hi:D.ate.naive[2]},
  {name:"ATE, CUPED",   v:D.ate.cuped[0], lo:D.ate.cuped[1], hi:D.ate.cuped[2]}
];

function renderRail(){
  const host = $("railA");
  demoChart(host, {
    type:"rail",
    data:ATE_ROWS,
    value:d => d.v, lo:d => d.lo, hi:d => d.hi,
    label:d => d.name,
    // 0 лежит вне шкалы и растянул бы её на весь интервал 0…0,31.
    zero:false,
    height:96,
    tip:d => d.name + ": " + n3(d.v) + " · 95% ДИ [" + n3(d.lo) + "; " + n3(d.hi) + "]",
    aria:"95% доверительные интервалы ATE: " +
      ATE_ROWS.map(r => r.name + " " + n3(r.lo) + "–" + n3(r.hi)).join(", "),
  });
  // Движок рисует точки 4px без таб-стопа; Tab должен доходить до значения.
  // Его ResizeObserver перерисовывает хост и стирает атрибуты, поэтому
  // tabindex возвращается на каждую новую точку, а не ставится один раз.
  const markTabStops = () => host.querySelectorAll("circle[data-tip]").forEach(c => {
    if (!c.hasAttribute("tabindex")) c.setAttribute("tabindex", "0");
  });
  markTabStops();
  if (!host._railTabObserved) {
    host._railTabObserved = true;
    new MutationObserver(markTabStops).observe(host, {childList: true});
  }
  const lo = Math.min(...ATE_ROWS.map(r => r.lo));
  const hi = Math.max(...ATE_ROWS.map(r => r.hi));
  $("railTicks").innerHTML = [0, 0.5, 1].map((t, i) =>
    '<span class="tick demo-axis-label' + (i === 0 ? " tick--start" : i === 2 ? " tick--end" : "") +
    '" style="left:' + t * 100 + '%">' + n3(lo + (hi - lo) * t) + "</span>").join("");
}
$("varred").textContent = "CUPED снимает " + n1(D.ate.vr) + "% дисперсии: оценка та же, интервал уже";
$("est").innerHTML = [
  ["ATE (наивная, y_cont)", D.ate.naive],
  ["ATE (CUPED)", D.ate.cuped],
  ["ATT (IPW, на получивших)", D.est.att],
  ["ATO (overlap-веса)", D.est.ato]
].map(([nm, v]) => '<span class="demo-kpi-label">' + nm + "</span><b>" + n3(v[0]) +
    " [" + n3(v[1]) + "; " + n3(v[2]) + "]</b>").join("");
$("estNote").textContent =
  "Параметр борта — ATE: средний эффект по всей популяции, исход y_cont, дизайн рандомизированный. " +
  "Поэтому ATT и ATO совпадают с ним с точностью до шума: propensity-скор почти постоянен (" +
  n3(D.est.ps[0]) + "–" + n3(D.est.ps[1]) + "), отбор не зависит от исхода. Графики ниже " +
  "оценивают ДРУГОЙ параметр — локальный ATE внутри отобранного топ-k (uplift@top-k), не ATT и не ATO. " +
  "Шкала интервалов обрезана слева: 0 лежит вне неё, но оба интервала целиком в положительной области.";

// ── Интерактив ─────────────────────────────────────────────────────────────
let metric = "s", thr = 20;
const wrapW = id => Math.min(660, Math.max(240, $(id).clientWidth));
$("xticks").innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(d => '<span class="demo-axis-label">' + d + "</span>").join("");

// ── Кумулятивная кривая: движок рисует марки, overlay — оси и порог ────────
// Полосы графика совпадают с PAD движка (l=6, r=6, t=26, b=34); хост сдвинут
// на 46px вправо, чтобы overlay мог подписать ось y слева от поля.
const CUM = {left:46, right:12, height:214, top:26, bottom:34, max:8};

function cumData(){
  return D.m[metric].cum.map((row, j) => ({
    k:D.K[j], v:row[0], treated:row[1], control:row[2], nT:row[3], nC:row[4]
  }));
}
const cumTip = d => "топ-" + d.k + "%: uplift " + sg(d.v) + " п.п., обработанные " +
  n1(d.treated) + "% против " + n1(d.control) + "%, n = " + d.nT + "/" + d.nC;

function drawCumOverlay(data){
  const wrap = $("cumWrap"), host = $("cum"), ov = $("cumOverlay");
  const H = CUM.height;
  const Ww = wrap.clientWidth || 660;
  const Wh = Math.max(276, host.clientWidth || 320);
  // 1 unit = 1 px while the host renders at its own width; a narrower card
  // scales the host, so the overlay x follows the same factor.
  const sx = host.clientWidth ? host.clientWidth / Wh : 1;
  const x0 = CUM.left + 6 * sx, x1 = CUM.left + (Wh - 6) * sx;
  const x = d3.scaleLinear().domain([10, 100]).range([x0, x1]);
  const y = d3.scaleLinear().domain([0, CUM.max]).range([H - CUM.bottom, CUM.top]);
  const i = D.K.indexOf(thr), v = data[i].v, px = x(thr), py = y(v);
  let s = "";

  [0, 2, 4, 6, 8].forEach(t => {
    s += '<text class="dv-label" x="' + (x0 - 10) + '" y="' + (y(t) + 3.5) +
      '" text-anchor="end" font-size="10">' + t + "</text>";
  });
  [10, 40, 70].forEach(k => {
    s += '<text class="dv-label" x="' + x(k) + '" y="' + (H - CUM.bottom + 15) +
      '" text-anchor="middle" font-size="10">' + k + "%</text>";
  });
  s += '<text class="dv-label" x="' + x1 + '" y="' + (H - CUM.bottom + 15) +
    '" text-anchor="end" font-size="10">100%</text>';
  s += '<text class="dv-label" x="' + x0 + '" y="10" font-size="10">накопленный uplift, п.п.</text>';
  s += '<text class="dv-label" x="' + x1 + '" y="' + (H - 4) +
    '" text-anchor="end" font-size="10">доля охвата, топ-k из 6 000</text>';

  // Текущий порог: вертикаль + акцентная точка + подпись значения.
  s += '<line class="dv-axis" x1="' + px + '" y1="' + y(0) + '" x2="' + px + '" y2="' + py +
    '" stroke-dasharray="3 3"/>';
  s += '<circle class="dv-s1" cx="' + px + '" cy="' + py + '" r="4"/>';
  const anch = thr <= 20 ? "start" : (thr >= 70 ? "end" : "middle");
  const lx = thr <= 20 ? px + 7 : (thr >= 70 ? px - 7 : px);
  s += '<text class="dv-ink" x="' + lx + '" y="' + (py - 8) + '" text-anchor="' + anch +
    '" font-size="10">' + sg(v) + " п.п.</text>";

  // Цели тултипа и таб-стопа — последним слоем, поверх маркера: r=10, потому
  // что сама точка 3px, а фокус-ринг иначе теряется.
  data.forEach(d => {
    const label = cumTip(d);
    s += '<circle class="hit" cx="' + x(d.k) + '" cy="' + y(d.v) + '" r="10" ' +
      'tabindex="0" role="img" aria-label="' + label + '" data-tip="' + label + '"></circle>';
  });
  ov.setAttribute("viewBox", "0 0 " + Ww + " " + H);
  ov.innerHTML = s;
}

function renderCum(){
  const data = cumData();
  demoChart($("cum"), {
    type:"line",
    data:data,
    x:d => d.k,
    value:d => d.v,
    // пропуск значения рвёт линию, а не прочерчивает ложь через него
    defined:d => d.v != null,
    min:0,
    max:CUM.max,
    height:CUM.height,
    threshold:{value:D.base, label:"случайно: +" + n2(D.base) + " п.п."},
    aria:"Кумулятивный uplift против случайного ранжирования, топ-10…100 %",
  });
  drawCumOverlay(data);
}

// ── Децили: знаковые бары вокруг нуля ─────────────────────────────────────
// У движка нет типа со знаковыми столбцами (bars считает высоту от 0), поэтому
// этот график остаётся ручным; цвета — те же .dv-* классы, цвет не кодирует
// знак: он в подписи и в тултипе, а вне порога столбец только гаснет.
function decilesSvg(){
  const m = D.m[metric], W = wrapW("plotB"), H = 172;
  const l = 36, r = 10, t = 16, b = 16, pw = W - l - r, ph = H - t - b;
  const LO = -6, HI = 11;
  const Y = v => t + (1 - (v - LO) / (HI - LO)) * ph;
  const slot = pw / 10, bw = slot * 0.58, fs = W < 420 ? 8.5 : 9.5;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H +
    '" role="group" aria-label="Uplift внутри каждого дециля прогноза">';
  s += '<line class="dv-axis" x1="' + l + '" y1="' + Y(0) + '" x2="' + (l + pw) + '" y2="' + Y(0) + '"/>';
  [-5, 0, 5, 10].forEach(v => s += '<text class="dv-label" x="' + (l - 5) + '" y="' + (Y(v) + 3.5) +
    '" text-anchor="end" font-size="' + fs + '">' + v + '</text>');
  m.dec.forEach((v, j) => {
    const cx = l + slot * (j + 0.5), y0 = Y(0), y1 = Y(v);
    const top = Math.min(y0, y1), hh = Math.max(2, Math.abs(y1 - y0));
    const inside = (j + 1) * 10 <= thr;
    const label = "дециль " + (j + 1) + ": uplift " + sg(v) + " п.п. · " +
      (inside ? "внутри порога охвата" : "вне порога охвата") + " · n = " + Math.round(D.n / 10);
    s += '<rect class="dv-s1' + (inside ? "" : " is-out") + '" x="' + (cx - bw / 2) + '" y="' + top +
      '" width="' + bw + '" height="' + hh + '" rx="2" tabindex="0" role="img" aria-label="' +
      label + '" data-tip="' + label + '"></rect>';
    s += '<text class="dv-ink" x="' + cx + '" y="' + (v >= 0 ? y1 - 4 : y1 + fs + 2) +
      '" text-anchor="middle" font-size="' + fs + '">' + n1(v) + '</text>';
  });
  s += '<text class="dv-label" x="0" y="10" font-size="' + fs + '">uplift в дециле, п.п.</text>';
  return s + '</svg>';
}

function render(){
  const m = D.m[metric], i = D.K.indexOf(thr), row = m.cum[i];
  renderRail();
  renderCum();
  $("plotB").innerHTML = decilesSvg();
  $("thrv").textContent = "топ-" + thr + "%";
  $("thr").setAttribute("aria-valuetext", "топ-" + thr + "%");
  $("rWho").textContent = "топ-" + thr + "% · " + (row[3] + row[4]) + " чел.";
  $("rUp").textContent = sg(row[0]) + " п.п.";
  $("rRates").textContent = n1(row[1]) + "% против " + n1(row[2]) + "%";
  $("rPer").textContent = sg(row[0] * 10, 1) + " конверсий";
  $("rQini").textContent = "Qini " + n4(m.qini) + " · z = " + n2(m.z);
  $("rNote").textContent = (m.warn ? m.warn + " " : "") + "Qini — площадь между кривой и случайной " +
    "линией; z считается против 200 случайных скореров (их sd = " + n4(D.nullSd) + "), поэтому " +
    "z около 1,7 — это «лучше случайного», а не «надёжное ранжирование». «На 1000 охваченных» = " +
    "uplift в п.п. × 10.";
}

document.querySelectorAll('input[name=metric]').forEach(el => el.addEventListener("change", () => {
  metric = document.querySelector('input[name=metric]:checked').value;
  render();
}));
$("thr").addEventListener("input", e => { thr = +e.target.value; render(); });
addEventListener("resize", () => requestAnimationFrame(render));

// ── Тултип: одна подсказка на доску, hover и focus показывают одно и то же.
// У подсказки aria-hidden: тот же текст уже стоит в aria-label каждой метки.
const tip = $("tip");
const tipShow = (el, x, y) => {
  const text = el.getAttribute("data-tip");
  if(!text) return;
  tip.textContent = text;
  tip.classList.add("is-visible");
  const w = tip.offsetWidth || 220, h = tip.offsetHeight || 0;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 12)) + "px";
  tip.style.top = Math.max(8, Math.min(innerHeight - h - 8, y + 14)) + "px";
};
["railA", "cumWrap", "plotB"].forEach(id => {
  const host = $(id);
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
render();
