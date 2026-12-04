// Наведение и клавиатура читают одно и то же число: процент от максимального
// столбца — единственное, что можно восстановить из SVG (ось прибыли в этом
// рендере не подписана). Таблица под графиком несёт те же значения без JS.
(function(){
  var svg = document.getElementById("wkchart");
  var tip = document.getElementById("tip");
  var bars = Array.prototype.slice.call(svg.querySelectorAll(".wk"));
  var max = bars.reduce(function(a, b){ return Math.max(a, +b.getAttribute("data-v")); }, 0);

  function html(b){
    var i = bars.indexOf(b) + 1;
    return "<b>Неделя " + i + " из " + bars.length + "</b><br>" +
      Math.round(+b.getAttribute("data-v") / max * 100) +
      '% от максимума<span class="label">доля от максимального столбца</span>';
  }
  function show(b, x, y){
    tip.innerHTML = html(b);
    tip.style.left = Math.max(8, Math.min(x, window.innerWidth - 280)) + "px";
    tip.style.top = Math.max(8, Math.min(y, window.innerHeight - 88)) + "px";
    tip.classList.add("on");
  }
  function hide(){ tip.classList.remove("on"); }
  // Roving tabindex: Tab входит в график один раз, стрелки ходят по столбцам.
  function focusBar(b){
    bars.forEach(function(x){ x.setAttribute("tabindex", x === b ? "0" : "-1"); });
    b.focus();
  }

  svg.addEventListener("mousemove", function(e){
    var b = e.target.closest ? e.target.closest(".wk") : null;
    if (b) show(b, e.clientX + 14, e.clientY + 14); else hide();
  });
  svg.addEventListener("mouseleave", hide);
  svg.addEventListener("focusin", function(e){
    var b = e.target.closest ? e.target.closest(".wk") : null;
    if (!b) return;
    var r = b.getBoundingClientRect();
    show(b, r.left + r.width + 8, r.top);
  });
  svg.addEventListener("focusout", hide);
  svg.addEventListener("keydown", function(e){
    var b = e.target.closest ? e.target.closest(".wk") : null;
    if (!b) return;
    var i = bars.indexOf(b), j = null, n = bars.length;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    else if (e.key === "Escape"){ hide(); return; }
    if (j === null) return;
    e.preventDefault();
    focusBar(bars[j]);
  });
})();
