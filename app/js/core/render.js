/* Mathe-Übungsplatz: Darstellung im Kästchenraster.
   Regeln: eine Ziffer bzw. ein Zeichen pro Kästchen, Bruchstrich auf einer Rasterlinie,
   Rechenzeichen und ganze Zahlen neben Brüchen auf Höhe des Bruchstrichs, Ziffern rechtsbündig. */
(function (root) {
  'use strict';
  var MU = root.MU;
  var doc = root.document;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* Fließtext mit kleinen Brüchen: [3/4], [1 3/4], **fett** */
  MU.rich = function (s) {
    s = esc(s);
    s = s.replace(/\[(?:(\d+) )?([^\/\]\s]+)\/([^\]\s]+)\]/g, function (m, w, z, n) {
      return (w ? '<span class="iw">' + w + '</span>' : '') + '<span class="ifrac" role="math" aria-label="' + (w ? w + ' ' : '') + z + ' durch ' + n + '"><span>' + z + '</span><span>' + n + '</span></span>';
    });
    return s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  };

  function isTwoRow(line, spec) {
    return line.some(function (it) {
      return it.t === 'f' || it.t === 'm' || (it.t === 's' && spec && spec.kind === 'frac');
    });
  }
  function charsOf(s) { // "cm²" -> ["c","m²"]; Hochzahlen hängen am Zeichen davor
    var out = [];
    for (var i = 0; i < s.length; i++) {
      if ((s[i] === '²' || s[i] === '³') && out.length) out[out.length - 1] += s[i]; else out.push(s[i]);
    }
    return out;
  }
  function itemWidth(it, spec) {
    switch (it.t) {
      case 'n': case 'x': case 'u': return charsOf(it.v).length;
      case 'd': return it.v.replace(',', '').length;
      case 'o': case 'gap': return 1;
      case 'p': return it.b.length + it.e.length;
      case 'f': return Math.max(typeof it.z === 'object' ? spec.cells : it.z.length, typeof it.n === 'object' ? spec.cells : it.n.length);
      case 'm': return it.w.length + Math.max(it.z.length, it.n.length);
      case 's':
        if (spec.kind === 'int') return (spec.neg ? 1 : 0) + spec.cells;
        if (spec.kind === 'dec') return (spec.neg ? 1 : 0) + spec.intCells + spec.decCells;
        if (spec.kind === 'frac') return (spec.neg ? 1 : 0) + (spec.whole ? 2 : 0) + spec.cells;
    }
    return 1;
  }
  /* Zu lange Zeilen vor einem Gleichheitszeichen (notfalls vor + oder −) umbrechen */
  function wrapLine(line, maxCols, spec) {
    var total = 0; line.forEach(function (it) { total += itemWidth(it, spec); });
    if (total <= maxCols) return [line];
    var chunks = [], cur = [], depth = 0;
    line.forEach(function (it, idx) {
      if (it.t === 'o' && it.v === '(') depth++;
      if (it.t === 'o' && it.v === ')') depth--;
      if (idx > 0 && it.t === 'o' && it.v === '=' && cur.length) { chunks.push(cur); cur = []; }
      cur.push(it);
    });
    if (cur.length) chunks.push(cur);
    var out = [], acc = [], w = 0;
    chunks.forEach(function (ch) {
      var cw = 0; ch.forEach(function (it) { cw += itemWidth(it, spec); });
      if (acc.length && w + cw > maxCols) { out.push(acc); acc = []; w = 0; }
      acc = acc.concat(ch); w += cw;
    });
    if (acc.length) out.push(acc);
    return out;
  }

  function cell(grid, col, row, cls, html, span2) {
    var d = doc.createElement('div');
    d.className = 'c' + (cls ? ' ' + cls : '') + (span2 ? ' span2' : '');
    d.style.gridColumn = String(col);
    d.style.gridRow = span2 ? row + ' / span 2' : String(row);
    if (html !== undefined && html !== null) d.innerHTML = html;
    grid.appendChild(d);
    return d;
  }

  /* Eingabefelder */
  function makeInput(group, label) {
    var inp = doc.createElement('input');
    inp.type = 'text'; inp.className = 'cell-in'; inp.maxLength = 2; inp.autocomplete = 'off';
    inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('aria-label', label);
    inp.dataset.group = group;
    return inp;
  }

  /* Tausenderpunkt nach Kästchen j einer Ziffernfolge s (ab vier Stellen, wie im Fließtext) */
  function thAt(s, j) { return s.length > 3 && j < s.length - 1 && (s.length - 1 - j) % 3 === 0; }

  /* Zeichnet Zeilen ins Raster. opts: {spec, maxCols, onEnter} -> {el, getRaw, disable, focusFirst, inputs} */
  MU.renderSheet = function (lines, opts) {
    opts = opts || {};
    var spec = opts.spec || null;
    var sheet = doc.createElement('div'); sheet.className = 'sheet';
    var grid = doc.createElement('div'); grid.className = 'math'; sheet.appendChild(grid);
    var maxCols = opts.maxCols || 24;
    var row = 2, maxCol = 2, inputs = [], groups = { a: [], b: [], c: [] }, signBtn = null;
    var all = [];
    lines.forEach(function (l) { wrapLine(l, maxCols - 2, spec).forEach(function (w) { all.push(w); }); });
    all.forEach(function (line, li) {
      var two = isTwoRow(line, spec), col = 2;
      line.forEach(function (it) {
        var j, s, w;
        if (it.t === 'n' || it.t === 'x' || it.t === 'u') {
          var digits = it.t === 'n' && /^\d+$/.test(it.v);
          charsOf(it.v).forEach(function (ch, k) { cell(grid, col++, row, (it.t === 'u' ? 'unit' : it.t === 'x' ? 'var' : '') + (digits && thAt(it.v, k) ? ' th' : ''), esc(ch).replace(/([²³])/, '<sup>$1</sup>'), two); });
        } else if (it.t === 'd') {
          var parts = it.v.split(',');
          for (j = 0; j < parts[0].length; j++) cell(grid, col++, row, j === parts[0].length - 1 && parts[1] ? 'comma' : thAt(parts[0], j) ? 'th' : '', parts[0][j], two);
          for (j = 0; j < (parts[1] || '').length; j++) cell(grid, col++, row, '', parts[1][j], two);
        } else if (it.t === 'o') {
          cell(grid, col++, row, 'op', esc(it.v), two);
        } else if (it.t === 'gap') {
          col++;
        } else if (it.t === 'p') {
          for (j = 0; j < it.b.length; j++) cell(grid, col++, row, '', it.b[j], two);
          for (j = 0; j < it.e.length; j++) cell(grid, col++, row, 'sup-cell', it.e[j], two);
        } else if (it.t === 'f' || it.t === 'm') {
          if (it.t === 'm') for (j = 0; j < it.w.length; j++) cell(grid, col++, row, '', it.w[j], true);
          var zSlot = typeof it.z === 'object', nSlot = typeof it.n === 'object';
          w = Math.max(zSlot ? spec.cells : it.z.length, nSlot ? spec.cells : it.n.length);
          for (j = 0; j < w; j++) {
            var zc = cell(grid, col + j, row, 'num');
            var nc = cell(grid, col + j, row + 1, 'den');
            if (zSlot) { var zi = makeInput('a', 'Zähler, Kästchen ' + (j + 1)); zc.appendChild(zi); groups.a.push(zi); }
            else { s = it.z; var zk = j - (w - s.length); if (zk >= 0) zc.textContent = s[zk]; }
            if (nSlot) { var ni = makeInput('b', 'Nenner, Kästchen ' + (j + 1)); nc.appendChild(ni); groups.b.push(ni); }
            else { s = it.n; var nk = j - (w - s.length); if (nk >= 0) nc.textContent = s[nk]; }
          }
          col += w;
        } else if (it.t === 's') {
          if (spec.neg) {
            var sc = cell(grid, col++, row, 'sign', null, two);
            signBtn = doc.createElement('button'); signBtn.type = 'button'; signBtn.className = 'sign-btn';
            signBtn.setAttribute('aria-label', 'Vorzeichen: plus. Tippen für minus.'); signBtn.dataset.v = '';
            signBtn.title = 'Tippen für ein Minuszeichen';
            signBtn.addEventListener('click', function () {
              var on = signBtn.dataset.v !== '-'; signBtn.dataset.v = on ? '-' : ''; signBtn.textContent = on ? '−' : '';
              signBtn.setAttribute('aria-label', on ? 'Vorzeichen: minus. Tippen für plus.' : 'Vorzeichen: plus. Tippen für minus.');
              if (opts.onChange) opts.onChange();
            });
            sc.appendChild(signBtn);
          }
          if (spec.kind === 'int') {
            for (j = 0; j < spec.cells; j++) { var ic = cell(grid, col++, row, 'slot', null, two); var ii = makeInput('a', 'Ergebnis, Kästchen ' + (j + 1)); ic.appendChild(ii); groups.a.push(ii); }
          } else if (spec.kind === 'dec') {
            for (j = 0; j < spec.intCells; j++) { var dc = cell(grid, col++, row, 'slot' + (j === spec.intCells - 1 ? ' comma' : ''), null, two); var di = makeInput('a', 'Ganze, Kästchen ' + (j + 1)); dc.appendChild(di); groups.a.push(di); }
            for (j = 0; j < spec.decCells; j++) { var ec = cell(grid, col++, row, 'slot', null, two); var ei = makeInput('b', 'Nachkommastelle ' + (j + 1)); ec.appendChild(ei); groups.b.push(ei); }
          } else if (spec.kind === 'frac') {
            if (spec.whole) for (j = 0; j < 2; j++) { var wc = cell(grid, col++, row, 'slot whole', null, true); var wi = makeInput('a', 'Ganze Zahl, Kästchen ' + (j + 1)); wc.appendChild(wi); groups.a.push(wi); }
            for (j = 0; j < spec.cells; j++) {
              var fz = cell(grid, col + j, row, 'num slot'), fn = cell(grid, col + j, row + 1, 'den slot');
              var zi2 = makeInput('b', 'Zähler, Kästchen ' + (j + 1)), ni2 = makeInput('c', 'Nenner, Kästchen ' + (j + 1));
              fz.appendChild(zi2); fn.appendChild(ni2); groups.b.push(zi2); groups.c.push(ni2);
            }
            col += spec.cells;
          }
        }
        if (col > maxCol) maxCol = col;
      });
      row += (two ? 2 : 1) + (li < all.length - 1 ? 1 : 0);
    });
    var rows = row + 1;
    grid.style.gridTemplateRows = 'repeat(' + rows + ', var(--k))';
    grid.style.gridTemplateColumns = 'repeat(' + Math.max(maxCol + 1, maxCols) + ', var(--k))';

    // Tastatur: Ziffer -> nächstes Kästchen, Rücktaste -> vorheriges
    ['a', 'b', 'c'].forEach(function (g) { inputs = inputs.concat(groups[g]); });
    // Reihenfolge für Tab und Weiterspringen: Ganze, Zähler, Nenner bzw. Ganze, Nachkomma
    inputs.forEach(function (inp, idx) {
      inp.addEventListener('input', function () {
        var v = inp.value.replace(/[^0-9]/g, '');
        inp.value = v ? v[v.length - 1] : '';
        if (inp.value) { var grp = groups[inp.dataset.group], k = grp.indexOf(inp); if (k < grp.length - 1) grp[k + 1].focus(); }
        if (opts.onChange) opts.onChange();
      });
      inp.addEventListener('keydown', function (e) {
        var grp = groups[inp.dataset.group], k = grp.indexOf(inp);
        if (e.key === 'Backspace' && !inp.value && k > 0) { e.preventDefault(); grp[k - 1].value = ''; grp[k - 1].focus(); }
        else if (e.key === 'ArrowLeft' && k > 0) { e.preventDefault(); grp[k - 1].focus(); }
        else if (e.key === 'ArrowRight' && k < grp.length - 1) { e.preventDefault(); grp[k + 1].focus(); }
        else if (e.key === 'ArrowDown' && inp.dataset.group === 'b' && groups.c.length) { e.preventDefault(); groups.c[Math.min(k, groups.c.length - 1)].focus(); }
        else if (e.key === 'ArrowUp' && inp.dataset.group === 'c') { e.preventDefault(); groups.b[Math.min(k, groups.b.length - 1)].focus(); }
        else if (e.key === 'Enter' && opts.onEnter) { e.preventDefault(); opts.onEnter(); }
        else if ((e.key === '-' || e.key === '−') && signBtn) { e.preventDefault(); signBtn.click(); }
      });
    });
    return {
      el: sheet,
      inputs: inputs,
      getRaw: function () {
        var val = function (g) { return groups[g].map(function (i) { return i.value; }); };
        return { sign: signBtn ? signBtn.dataset.v : '', a: val('a'), b: val('b'), c: val('c') };
      },
      disable: function () { inputs.forEach(function (i) { i.disabled = true; }); if (signBtn) signBtn.disabled = true; },
      focusFirst: function () {
        var g = spec && spec.kind === 'frac' ? groups.b : inputs;
        var t = g[Math.max(0, g.length - 2)] || inputs[0];
        if (t) t.focus({ preventScroll: true });
      },
      isEmpty: function () { return !inputs.some(function (i) { return i.value; }) && !(signBtn && signBtn.dataset.v); }
    };
  };

  /* Schriftliche Rechnung (Spalten) */
  MU.renderColumn = function (col) {
    var sheet = doc.createElement('div'); sheet.className = 'sheet';
    var grid = doc.createElement('div'); grid.className = 'math'; sheet.appendChild(grid);
    // Ein Komma belegt kein eigenes Kästchen, es sitzt auf der Linie hinter der Ziffer davor.
    var rows = col.rows.map(function (r) {
      var cs = [];
      for (var j = 0; j < r.s.length; j++) { if (r.s[j] === ',' && cs.length) cs[cs.length - 1].comma = true; else cs.push({ ch: r.s[j] }); }
      return { cs: cs, end: r.end, line: r.line };
    });
    var W = col.width || 0;
    rows.forEach(function (r) { W = Math.max(W, (r.end !== undefined ? r.end : r.cs.length - 1) + 1); });
    rows.forEach(function (r, i) {
      var end = r.end !== undefined ? r.end : W - 1, start = end - r.cs.length + 1, map = {};
      // line: true = Strich über die ganze Breite, [von, bis] = nur über diesen Spalten
      if (r.line) for (var k = r.line === true ? 0 : r.line[0]; k <= (r.line === true ? W - 1 : r.line[1]); k++) map[k] = cell(grid, 2 + k, 2 + i, 'rule');
      for (var j = 0; j < r.cs.length; j++) {
        var ch = r.cs[j].ch, c = map[start + j], cls = (/[+−·:=]/.test(ch) ? 'op' : '') + (r.cs[j].comma ? ' comma' : '');
        if (c) { c.textContent = ch; if (cls.trim()) cls.trim().split(' ').forEach(function (x) { c.classList.add(x); }); }
        else cell(grid, 2 + start + j, 2 + i, cls.trim(), esc(ch));
      }
    });
    grid.style.gridTemplateRows = 'repeat(' + (rows.length + 3) + ', var(--k))';
    grid.style.gridTemplateColumns = 'repeat(' + (W + 3) + ', var(--k))';
    return sheet;
  };
})(typeof window !== 'undefined' ? window : globalThis);
