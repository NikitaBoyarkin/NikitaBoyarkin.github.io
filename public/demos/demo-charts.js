/* demo-charts.js — shared chart engine for the standalone demo boards.
 * One engine for thirteen boards (the same bar grammar was written five times).
 *
 * Contract: d3 from `/vendor/d3/d3.min.js`; no colour literals (marks take
 * `.dv-*` classes, the two token-only spots take `var(--dv-…)` through style);
 * size from ResizeObserver (demo-tabs.js hides panels, a hidden one measures 0);
 * viewBox = host px (1 unit = 1 px); `data-rendered`/`data-error` on <html> is
 * what render_gate.py reads. Adding a type = implement in `TYPES`.
 */
(function () {
  'use strict';

  var TYPES = {};
  var PAD = { t: 26, b: 34, l: 6, r: 6 };
  var HEIGHT = 214;

  function fail(error) {
    document.documentElement.dataset.error =
      String((error && error.message) || error);
  }

  function hostWidth(host) {
    // Hidden panel reports 0; min keeps first paint sane, observer redraws.
    return Math.max(276, host.clientWidth || 320);
  }

  function redraw(host, spec) {
    var draw = TYPES[spec.type];
    if (!draw) throw new Error('demo-charts: unknown chart type ' + spec.type);
    draw(host, spec);
    document.documentElement.dataset.rendered = '1';
  }

  /* Clear host + set shared frame attrs, so viewBox/role/aria cannot drift. */
  function frame(host, spec, minHeight) {
    var W = hostWidth(host);
    var H = minHeight || spec.height || HEIGHT;
    var svg = d3.select(host);
    svg.attr('viewBox', '0 0 ' + W + ' ' + H)
      .attr('role', 'img')
      .attr('aria-label', spec.aria || '');
    svg.selectAll('*').remove();
    return { W: W, H: H, svg: svg };
  }

  function box(W, H) {
    return { l: PAD.l, r: W - PAD.r, t: PAD.t, b: H - PAD.b };
  }

  /* 0 rule: graphical object, 3:1, hence --dv-axis. */
  function baseRule(svg, b) {
    svg.append('line').attr('x1', b.l).attr('x2', b.r)
      .attr('y1', b.b).attr('y2', b.b).attr('class', 'dv-axis');
  }

  /* Reference rule. --dv-threshold has no class, so it comes as a token; the
     dash keeps it readable as "not data" where it crosses a mark. */
  function thresholdRule(svg, b, at, label) {
    svg.append('line').style('stroke', 'var(--dv-threshold)')
      .attr('stroke-dasharray', '4 4')
      .attr('x1', b.l).attr('x2', b.r).attr('y1', at).attr('y2', at);
    if (label) {
      svg.append('text').attr('x', b.r).attr('y', at - 4)
        .attr('class', 'dv-label').attr('text-anchor', 'end')
        .attr('font-size', 10).text(label);
    }
  }

  /* --dv-cat-* is the palette validated for adjacency (ΔE ≥ 5.9); no classes. */
  function seriesFill(i) {
    return 'var(--dv-cat-' + ((i % 11) + 1) + ')';
  }

  /* ── Vertical bars ──────────────────────────────────────────────────────
   * spec: data, value(d), label(d), sub(d), top(d), tip(d), aria,
   *       base {value,label}, max (default data max), mark(d), height.
   */
  TYPES.bars = function (host, spec) {
    var data = spec.data || [];
    var H = spec.height || HEIGHT;
    var W = hostWidth(host);
    var baseY = PAD.t + (H - PAD.t - PAD.b);
    var svg = d3.select(host);

    svg.attr('viewBox', '0 0 ' + W + ' ' + H)
      .attr('role', 'img').attr('aria-label', spec.aria || '');
    svg.selectAll('*').remove();
    if (!data.length) return;

    var plotW = W - PAD.l - PAD.r;
    var slot = plotW / data.length;
    var bw = Math.min(46, slot * 0.62);
    var max = spec.max != null ? spec.max : d3.max(data, spec.value) || 1;
    var y = d3.scaleLinear().domain([0, max]).range([baseY, PAD.t]);

    baseRule(svg, { l: PAD.l, r: W - PAD.r, b: baseY });

    if (spec.base) {
      var by = y(spec.base.value);
      svg.append('line').attr('x1', PAD.l).attr('x2', W - PAD.r)
        .attr('y1', by).attr('y2', by).attr('class', 'mean');
      svg.append('text').attr('x', W - PAD.r).attr('y', by - 4)
        .attr('class', 'dv-label').attr('text-anchor', 'end')
        .attr('font-size', 10).text(spec.base.label || '');
    }

    var xOf = function (_d, i) { return PAD.l + slot * i + (slot - bw) / 2; };

    svg.append('g').selectAll('rect').data(data).join('rect')
      .attr('x', xOf)
      .attr('y', function (d) { return y(spec.value(d)); })
      .attr('width', bw)
      .attr('height', function (d) { return Math.max(3, baseY - y(spec.value(d))); })
      .attr('rx', 3)
      .attr('class', function (d, i) {
        return spec.mark ? ('dv-s1 ' + spec.mark(d, i)).trim() : 'dv-s1';
      })
      .attr('data-tip', function (d) { return spec.tip ? spec.tip(d) : null; })
      .attr('aria-label', function (d) { return spec.tip ? spec.tip(d) : null; });

    if (spec.top) {
      svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', function (d, i) { return xOf(d, i) + bw / 2; })
        .attr('y', function (d) { return y(spec.value(d)) - 5; })
        .attr('class', 'dv-ink').attr('text-anchor', 'middle')
        .attr('font-size', 10).attr('font-weight', 600).text(spec.top);
    }

    ['label', 'sub'].forEach(function (key, row) {
      if (!spec[key]) return;
      svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', function (_d, i) { return PAD.l + slot * i + slot / 2; })
        .attr('y', baseY + 15 + row * 12)
        .attr('class', 'dv-label').attr('text-anchor', 'middle')
        .attr('font-size', 10).text(spec[key]);
    });
  };

  /* ── Line / area ────────────────────────────────────────────────────────
   * `.defined()` breaks the path at a hole instead of drawing a lie across it.
   * max is REQUIRED where the caption promises "of 100" — else the top value
   * fills the plot.
   * spec: data, value(d), x(d), defined(d), label(d,i), tip(d), points,
   *       threshold {value,label}, max/min, aria, height.
   */
  function drawLine(host, spec, asArea) {
    var f = frame(host, spec);
    var b = box(f.W, f.H);
    var data = spec.data || [];
    if (!data.length) return;

    var xs = spec.x
      ? d3.scaleLinear().domain(d3.extent(data, spec.x)).range([b.l, b.r])
      : d3.scalePoint().domain(d3.range(data.length)).range([b.l + 4, b.r - 4]);
    var yMax = spec.max != null ? spec.max : d3.max(data, spec.value);
    var yMin = spec.min != null ? spec.min : 0;
    if (yMax == null) yMax = 1;
    if (yMax === yMin) yMax = yMin + 1;
    var y = d3.scaleLinear().domain([yMin, yMax]).range([b.b, b.t]);
    var defined = spec.defined || function () { return true; };
    var xOf = function (d, i) { return spec.x ? xs(spec.x(d)) : xs(i); };
    var yOf = function (d) { return y(spec.value(d)); };

    baseRule(f.svg, b);
    if (spec.threshold) {
      thresholdRule(f.svg, b, y(spec.threshold.value), spec.threshold.label);
    }

    if (asArea) {
      f.svg.append('path').datum(data).attr('class', 'dv-s1')
        .attr('fill-opacity', 0.16)
        .attr('d', d3.area().defined(defined).x(xOf).y0(b.b).y1(yOf));
    }

    f.svg.append('path').datum(data).attr('fill', 'none')
      .attr('class', 'dv-s1-line').attr('stroke-width', 2)
      .attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round')
      .attr('d', d3.line().defined(defined).x(xOf).y(yOf));

    if (spec.points) {
      f.svg.append('g').selectAll('circle').data(data).join('circle')
        .attr('cx', xOf).attr('cy', yOf).attr('r', 3).attr('class', 'dv-s1')
        .style('display', function (d, i) { return defined(d, i) ? null : 'none'; })
        .attr('data-tip', function (d) { return spec.tip ? spec.tip(d) : null; })
        .attr('aria-label', function (d) { return spec.tip ? spec.tip(d) : null; });
    }

    if (spec.label) {
      // Twelve monthly labels on a 300px plot overlap; thin to ~6 ticks.
      var step = Math.max(1, Math.ceil(data.length / 6));
      f.svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', xOf).attr('y', b.b + 16)
        .attr('class', 'dv-label').attr('text-anchor', 'middle')
        .attr('font-size', 10)
        .style('display', function (_d, i) { return i % step === 0 ? null : 'none'; })
        .text(spec.label);
    }
  }

  TYPES.line = function (host, spec) { drawLine(host, spec, false); };
  TYPES.area = function (host, spec) { drawLine(host, spec, true); };

  /* ── Heatmap ────────────────────────────────────────────────────────────
   * `null` = no observation → empty dashed cell; 0 lands on the lightest
   * ramp step, still a filled cell, so "—" and "0 %" never look alike.
   * spec: data [row][col], cols, min/max, tip({r,c,v}), aria, height.
   */
  TYPES.heat = function (host, spec) {
    var rows = spec.data || [];
    var cols = spec.cols != null ? spec.cols : (rows[0] || []).length;
    if (!rows.length || !cols) return;

    var f = frame(host, spec);
    var padTop = 8, padLeft = 8, padBottom = 8, padRight = 4;
    var gridW = f.W - padLeft - padRight;
    var gridH = f.H - padTop - padBottom;
    var flatMin = d3.min(rows, function (r) {
      return d3.min(r, function (v) { return v == null ? undefined : v; });
    });
    var flatMax = d3.max(rows, function (r) {
      return d3.max(r, function (v) { return v == null ? undefined : v; });
    });
    var lo = spec.min != null ? spec.min : flatMin;
    var hi = spec.max != null ? spec.max : flatMax;
    if (lo == null) lo = 0;
    if (hi == null || hi === lo) hi = lo + 1;
    var step = d3.scaleQuantize().domain([lo, hi]).range([1, 2, 3, 4, 5, 6, 7]);
    var cw = gridW / cols, ch = gridH / rows.length;
    var cells = [];
    rows.forEach(function (row, r) {
      for (var c = 0; c < cols; c += 1) cells.push({ r: r, c: c, v: row[c] });
    });

    f.svg.append('g').selectAll('rect').data(cells).join('rect')
      .attr('x', function (d) { return padLeft + d.c * cw + 0.5; })
      .attr('y', function (d) { return padTop + d.r * ch + 0.5; })
      .attr('width', Math.max(1, cw - 1))
      .attr('height', Math.max(1, ch - 1))
      .attr('rx', 2)
      .style('fill', function (d) {
        return d.v == null ? 'none' : 'var(--dv-seq-' + step(d.v) + ')';
      })
      .attr('class', function (d) { return d.v == null ? 'dv-axis' : null; })
      .attr('stroke-dasharray', function (d) { return d.v == null ? '2 2' : null; })
      .attr('data-tip', function (d) { return spec.tip ? spec.tip(d) : null; })
      .attr('aria-label', function (d) { return spec.tip ? spec.tip(d) : null; });
  };

  /* ── CI rail ────────────────────────────────────────────────────────────
   * One row per estimate: interval, point, zero rule.
   * spec: data, value(d), lo(d), hi(d), label(d), tip(d), zero, aria, height.
   */
  TYPES.rail = function (host, spec) {
    var data = spec.data || [];
    if (!data.length) return;
    var rowH = 30;
    var f = frame(host, spec,
      spec.height || Math.max(HEIGHT, PAD.t + data.length * rowH + 18));
    var left = spec.label ? 92 : PAD.l;
    var lo = d3.min(data, spec.lo);
    var hi = d3.max(data, spec.hi);
    if (spec.zero !== false) {
      lo = Math.min(lo, 0);
      hi = Math.max(hi, 0);
    }
    if (lo === hi) hi = lo + 1;
    var x = d3.scaleLinear().domain([lo, hi]).range([left, f.W - PAD.r]);
    var top = PAD.t;
    var rowY = function (i) { return top + i * rowH + rowH / 2; };

    if (spec.zero !== false) {
      f.svg.append('line').attr('x1', x(0)).attr('x2', x(0))
        .attr('y1', top - 6).attr('y2', top + data.length * rowH)
        .attr('class', 'dv-axis');
    }

    f.svg.append('g').selectAll('line').data(data).join('line')
      .attr('x1', function (d) { return x(spec.lo(d)); })
      .attr('x2', function (d) { return x(spec.hi(d)); })
      .attr('y1', function (_d, i) { return rowY(i); })
      .attr('y2', function (_d, i) { return rowY(i); })
      .attr('class', 'dv-s1-line').attr('stroke-width', 2)
      .attr('stroke-linecap', 'round');

    f.svg.append('g').selectAll('circle').data(data).join('circle')
      .attr('cx', function (d) { return x(spec.value(d)); })
      .attr('cy', function (_d, i) { return rowY(i); })
      .attr('r', 4).attr('class', 'dv-s1')
      .attr('data-tip', function (d) { return spec.tip ? spec.tip(d) : null; })
      .attr('aria-label', function (d) { return spec.tip ? spec.tip(d) : null; });

    if (spec.label) {
      f.svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', PAD.l).attr('y', function (_d, i) { return rowY(i); })
        .attr('dy', '0.32em').attr('class', 'dv-label')
        .attr('font-size', 10).attr('text-anchor', 'start').text(spec.label);
    }
  };

  /* ── Meter ──────────────────────────────────────────────────────────────
   * One ratio on a track; the number is the message, the bar situates it.
   * spec: value, min (0), max (1), label, display, tip, aria, height (46).
   */
  TYPES.meter = function (host, spec) {
    var f = frame(host, spec, spec.height || 46);
    var min = spec.min != null ? spec.min : 0;
    var max = spec.max != null ? spec.max : 1;
    var t = (spec.value - min) / (max - min || 1);
    if (!isFinite(t)) t = 0;
    t = Math.max(0, Math.min(1, t));
    var left = PAD.l, width = f.W - PAD.l - PAD.r, barY = 20, barH = 8;

    f.svg.append('rect').attr('x', left).attr('y', barY).attr('width', width)
      .attr('height', barH).attr('rx', 4).attr('class', 'dv-muted');
    f.svg.append('rect').attr('x', left).attr('y', barY)
      .attr('width', Math.max(2, width * t)).attr('height', barH)
      .attr('rx', 4).attr('class', 'dv-s1')
      .attr('data-tip', spec.tip || null)
      .attr('aria-label', spec.tip || null);

    if (spec.label) {
      f.svg.append('text').attr('x', left).attr('y', barY - 6)
        .attr('class', 'dv-label').attr('font-size', 10).text(spec.label);
    }
    if (spec.display != null) {
      f.svg.append('text').attr('x', f.W - PAD.r).attr('y', barY - 6)
        .attr('class', 'dv-ink').attr('text-anchor', 'end')
        .attr('font-size', 10).attr('font-weight', 600).text(spec.display);
    }
  };

  /* ── Horizontal bars ────────────────────────────────────────────────────
   * spec: data, value(d), label(d), top(d), tip(d), max, aria, height.
   */
  TYPES.barsH = function (host, spec) {
    var data = spec.data || [];
    if (!data.length) return;
    var rowH = 26, barH = 12;
    var f = frame(host, spec,
      spec.height || Math.max(90, PAD.t + data.length * rowH + 12));
    var left = spec.label ? 96 : PAD.l;
    var right = f.W - PAD.r - (spec.top ? 42 : 0);
    var max = spec.max != null ? spec.max : d3.max(data, spec.value) || 1;
    var x = d3.scaleLinear().domain([0, max]).range([left, right]);

    f.svg.append('line').attr('x1', left).attr('x2', left)
      .attr('y1', PAD.t - 10).attr('y2', PAD.t + data.length * rowH - 8)
      .attr('class', 'dv-axis');

    f.svg.append('g').selectAll('rect').data(data).join('rect')
      .attr('x', left)
      .attr('y', function (_d, i) { return PAD.t + i * rowH + (rowH - barH) / 2; })
      .attr('width', function (d) { return Math.max(2, x(spec.value(d)) - left); })
      .attr('height', barH).attr('rx', 3).attr('class', 'dv-s1')
      .attr('data-tip', function (d) { return spec.tip ? spec.tip(d) : null; })
      .attr('aria-label', function (d) { return spec.tip ? spec.tip(d) : null; });

    if (spec.label) {
      f.svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', left - 8)
        .attr('y', function (_d, i) { return PAD.t + i * rowH + rowH / 2; })
        .attr('dy', '0.32em').attr('class', 'dv-label')
        .attr('text-anchor', 'end').attr('font-size', 10).text(spec.label);
    }
    if (spec.top) {
      f.svg.append('g').selectAll('text').data(data).join('text')
        .attr('x', function (d) { return x(spec.value(d)) + 6; })
        .attr('y', function (_d, i) { return PAD.t + i * rowH + rowH / 2; })
        .attr('dy', '0.32em').attr('class', 'dv-ink')
        .attr('font-size', 10).attr('font-weight', 600).text(spec.top);
    }
  };

  /* ── Grouped bars ───────────────────────────────────────────────────────
   * Several series per category (rag 3×3, volta DiD 2×2); --dv-cat-* ramp.
   * spec: groups [], series [{key,label,values:[]}], max, top(d,s), tip(d,s),
   *       aria, height.
   */
  TYPES.grouped = function (host, spec) {
    var groups = spec.groups || [];
    var series = spec.series || [];
    if (!groups.length || !series.length) return;

    var f = frame(host, spec);
    var b = box(f.W, f.H);
    var max = spec.max != null ? spec.max
      : d3.max(series, function (s) { return d3.max(s.values); }) || 1;
    var y = d3.scaleLinear().domain([0, max]).range([b.b, b.t]);
    var gx = d3.scaleBand().domain(d3.range(groups.length))
      .range([b.l, b.r]).paddingInner(0.25).paddingOuter(0.08);
    var bx = d3.scaleBand().domain(d3.range(series.length))
      .range([0, gx.bandwidth()]).paddingInner(0.12);

    baseRule(f.svg, b);

    var marks = [];
    groups.forEach(function (_group, gi) {
      series.forEach(function (s, si) {
        marks.push({ gi: gi, si: si, series: s, value: s.values[gi] });
      });
    });

    f.svg.append('g').selectAll('rect').data(marks).join('rect')
      .attr('x', function (d) { return gx(d.gi) + bx(d.si); })
      .attr('y', function (d) { return y(d.value); })
      .attr('width', bx.bandwidth())
      .attr('height', function (d) { return Math.max(2, b.b - y(d.value)); })
      .attr('rx', 2)
      .style('fill', function (d) { return seriesFill(d.si); })
      .attr('data-tip', function (d) { return spec.tip ? spec.tip(d, d.series) : null; })
      .attr('aria-label', function (d) { return spec.tip ? spec.tip(d, d.series) : null; });

    if (spec.top) {
      f.svg.append('g').selectAll('text').data(marks).join('text')
        .attr('x', function (d) { return gx(d.gi) + bx(d.si) + bx.bandwidth() / 2; })
        .attr('y', function (d) { return y(d.value) - 4; })
        .attr('class', 'dv-ink').attr('text-anchor', 'middle')
        .attr('font-size', 9).text(function (d) { return spec.top(d, d.series); });
    }

    f.svg.append('g').selectAll('text').data(groups).join('text')
      .attr('x', function (_d, i) { return gx(i) + gx.bandwidth() / 2; })
      .attr('y', b.b + 15).attr('class', 'dv-label')
      .attr('text-anchor', 'middle').attr('font-size', 10)
      .text(function (d) { return d; });
  };

  /* ── Entry point ─────────────────────────────────────────────────────────
   * Draw once, redraw on host resize. The observer is the fix for the hidden
   * panel: demo-tabs.js reveals panels after boot, a hidden one stays 0-wide.
   */
  function demoChart(host, spec) {
    if (!host || !spec) return;
    try {
      redraw(host, spec);
    } catch (error) {
      fail(error);
      return;
    }
    host._demoChartSpec = spec;
    if (!host._demoChartObserved && typeof ResizeObserver === 'function') {
      host._demoChartObserved = true;
      new ResizeObserver(function () {
        try {
          redraw(host, host._demoChartSpec);
        } catch (error) {
          fail(error);
        }
      }).observe(host);
    }
  }

  window.addEventListener('error', function (event) {
    fail(event.error || event.message);
  });

  window.demoChart = demoChart;
})();
