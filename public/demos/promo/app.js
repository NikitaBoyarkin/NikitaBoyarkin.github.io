// Наведение и клавиатура читают одно и то же число: процент от максимального
// столбца — единственное, что можно восстановить из SVG (ось прибыли в этом
// рендере не подписана). Таблица под графиком несёт те же значения без JS.
(function(){
  var host = document.getElementById("wkchart");
  var tip = document.getElementById("tip");

  // Высоты столбцов исходного рендера (доля от самой прибыльной недели).
  // 38 недель, максимум 72.0 — отсюда проценты в aria-label и в таблице.
  var heights = [
    40.1, 35.9, 52.7, 48.4, 58.0, 54.1, 38.9, 37.3, 64.5, 59.3,
    70.5, 64.5, 39.2, 37.4, 57.9, 54.1, 59.9, 52.0, 33.3, 32.4,
    51.3, 45.4, 56.7, 47.4, 36.4, 31.4, 58.2, 54.9, 59.5, 58.4,
    37.6, 41.3, 62.9, 59.5, 72.0, 66.6, 42.6, 41.4
  ];
  var total = heights.length;
  var maxV = Math.max.apply(null, heights);
  var data = heights.map(function(v, i){ return {i: i, v: v}; });
  var pct = function(v){ return Math.round(v / maxV * 100); };

  demoChart(host, {
    type: "bars",
    data: data,
    value: function(d){ return d.v / maxV * 100; },
    max: 100,
    height: 200,
    mark: function(){ return "wk"; },
    tip: function(d){
      return "Неделя " + (d.i + 1) + " из " + total + " · " + pct(d.v) + "% от максимума";
    },
    aria: "Прибыль по неделям, доля от максимальной недели — " + total + " недель"
  });

  // The engine draws marks without a tab stop (most boards are read-only);
  // this one is a roving-tabindex chart, so the tabindex and the per-mark role
  // are re-applied after every draw — including the ResizeObserver's redraw,
  // which rebuilds the rects and would otherwise drop both.
  var active = 0;
  function bars(){ return Array.prototype.slice.call(host.querySelectorAll("rect.wk")); }

  function decorate(){
    if (!bars().length) return;
    host.setAttribute("role", "group");
    host.setAttribute("aria-label",
      "Прибыль по неделям, доля от максимальной недели — " + total + " недель");
    // data-i is not set by the engine; index in DOM order IS the week order.
    bars().forEach(function(b, i){
      b.setAttribute("data-i", i);
      b.setAttribute("role", "img");
      b.setAttribute("tabindex", i === active ? "0" : "-1");
    });
  }
  decorate();
  if (typeof MutationObserver === "function") {
    new MutationObserver(decorate).observe(host, {childList: true});
  }

  function html(d){
    return "<b>Неделя " + (d.i + 1) + " из " + total + "</b><br>" + pct(d.v) +
      '% от максимума<span class="sub">доля от максимального столбца</span>';
  }
  function show(d, x, y){
    tip.innerHTML = html(d);
    tip.style.left = Math.max(8, Math.min(x, window.innerWidth - 280)) + "px";
    tip.style.top = Math.max(8, Math.min(y, window.innerHeight - 88)) + "px";
    tip.classList.add("is-visible");
  }
  function hide(){ tip.classList.remove("is-visible"); }
  function datumOf(b){ return data[+b.getAttribute("data-i")]; }
  function markTarget(node){
    return node && node.closest ? node.closest(".wk") : null;
  }
  function focusBar(b){
    active = bars().indexOf(b);
    decorate();
    b.focus();
  }

  host.addEventListener("mousemove", function(e){
    var b = markTarget(e.target);
    if (b) show(datumOf(b), e.clientX + 14, e.clientY + 14); else hide();
  });
  host.addEventListener("mouseleave", hide);
  host.addEventListener("focusin", function(e){
    var b = markTarget(e.target);
    if (!b) return;
    var r = b.getBoundingClientRect();
    show(datumOf(b), r.left + r.width + 8, r.top);
  });
  host.addEventListener("focusout", hide);
  host.addEventListener("keydown", function(e){
    var b = markTarget(e.target);
    if (!b) return;
    var list = bars(), i = list.indexOf(b), j = null, n = list.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    else if (e.key === "Escape"){ hide(); return; }
    if (j === null) return;
    e.preventDefault();
    focusBar(list[j]);
  });
})();
