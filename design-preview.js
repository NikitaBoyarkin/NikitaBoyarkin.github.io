/* Visual companion to DESIGN.md: theme switch + live contrast readout.
   Reads computed custom properties, so no token value is duplicated here. */

  const root = document.documentElement;
  const read = (name) => getComputedStyle(root).getPropertyValue('--' + name).trim();
  const rgb = (value) => {
    const hex = value.replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };
  const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : Math.pow((c / 255 + 0.055) / 1.055, 2.4));
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => {
    const A = rgb(a), B = rgb(b);
    if (!A || !B) return null;
    const [hi, lo] = [lum(A), lum(B)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  function paint() {
    document.querySelectorAll('[data-hex]').forEach((el) => {
      const value = read(el.dataset.hex);
      el.textContent = value || '—';
    });
    document.querySelectorAll('[data-contrast]').forEach((row) => {
      const [fg, bg, floor] = row.dataset.contrast.split(',');
      const value = ratio(read(fg), read(bg));
      row.querySelector('[data-ratio]').textContent = value ? value.toFixed(2) + ':1' : '—';
      row.dataset.pass = value && value >= Number(floor) ? 'yes' : 'no';
      const status = row.querySelector('[data-pass]');
      status.className = 'pv-status ' + (row.dataset.pass === 'yes' ? 'pv-pass' : 'pv-fail');
      status.textContent = row.dataset.pass === 'yes' ? (floor === '4.5' ? 'AA' : '3:1') : 'fail';
    });
  }

  document.querySelectorAll('[data-theme-set]').forEach((button) => {
    button.addEventListener('click', () => {
      const mode = button.dataset.themeSet;
      if (mode === 'dark') root.removeAttribute('data-theme');
      else root.dataset.theme = mode;
      document.querySelectorAll('[data-theme-set]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === button));
      });
      paint();
    });
  });

  paint();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {});
