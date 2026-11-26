/* Mathe-Übungsplatz: Aufgaben für Klasse 6. Jede Aufgabe wird per Zufall erzeugt. */
(function (root) {
  'use strict';
  var MU = root.MU, I = MU.I, L = MU.line, F = MU.F, fi = MU.fmtInt, fd = MU.fmtDec;
  var add = MU.addTopic, intAns = MU.ans.int, decAns = MU.ans.dec;
  function fracAns(fr, mode) {
    fr = F(fr); var w = Math.max(String(Math.abs(fr.n)).length, String(fr.d).length);
    return { kind: 'frac', value: fr, mode: mode || 'reduced', cells: Math.max(w + 1, 2), whole: mode !== 'improper', neg: false };
  }
  /* Bruch als Rasterelement */
  function f(fr) { fr = F(fr); return I.f(String(fr.n), String(fr.d)); }
  /* Ergebnis-Kette: unechter Bruch -> gemischte Zahl */
  function tail(fr) {
    fr = F(fr); var out = [];
    if (fr.isInt()) return out;
    if (fr.n > fr.d) out.push(I.o('='), I.m(Math.floor(fr.n / fr.d), fr.n % fr.d, fr.d));
    return out;
  }
  var PARTS = { 2: 'Halbe', 3: 'Drittel', 4: 'Viertel', 5: 'Fünftel', 6: 'Sechstel', 7: 'Siebtel', 8: 'Achtel', 9: 'Neuntel', 10: 'Zehntel', 11: 'Elftel', 12: 'Zwölftel' };
  function oneOf(d) { return d === 2 ? 'Die Hälfte' : 'Ein ' + PARTS[d]; }
  function fracWord(fr) { fr = F(fr); return '[' + fr.n + '/' + fr.d + ']'; }
  function properFrac(r, maxD) { var d = r.int(2, maxD), n = r.int(1, d - 1); return F(n, d); }

  /* ================= Brüche ================= */
  MU.addChapter(6, 'BR', 'Brüche');

  add({ grade: 6, ch: 'BR', sub: 1, name: 'Brüche kürzen', gen: function (r) {
    var x, y, k;
    do { y = r.int(2, 12); x = r.int(1, y - 1); } while (MU.gcd(x, y) !== 1);
    k = r.int(2, 12);
    return {
      text: 'Kürze den Bruch vollständig.',
      lines: [L(I.f(String(x * k), String(y * k)), I.o('='), I.s())],
      answer: fracAns(F(x, y)),
      hints: ['Suche eine Zahl, durch die sich Zähler und Nenner beide teilen lassen.',
        'Am schnellsten geht es mit dem größten gemeinsamen Teiler von ' + x * k + ' und ' + y * k + '.'],
      solution: [{ text: 'Der ggT von ' + x * k + ' und ' + y * k + ' ist ' + k + '. Teile Zähler und Nenner durch ' + k + '.', lines: [L(I.f(String(x * k), String(y * k)), I.o('='), I.f(x + '', y + ''))] }],
      params: { z: x * k, n: y * k }
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 2, name: 'Brüche erweitern', gen: function (r) {
    var x, y; do { y = r.int(2, 12); x = r.int(1, y - 1); } while (MU.gcd(x, y) !== 1);
    var k = r.int(2, 12), N = y * k;
    return {
      text: 'Erweitere den Bruch auf den Nenner ' + N + '. Trage den Zähler ein.',
      lines: [L(I.f(x + '', y + ''), I.o('='), I.f(I.s(), String(N)))],
      answer: intAns(x * k),
      hints: ['Mit welcher Zahl musst du ' + y + ' malnehmen, um ' + N + ' zu erhalten?',
        'Der Nenner wird mit ' + k + ' malgenommen. Dann musst du auch den Zähler mit ' + k + ' malnehmen.'],
      solution: [{ text: 'Zähler und Nenner werden mit ' + k + ' malgenommen.', lines: [L(I.f(x + '', y + ''), I.o('='), I.f(x + '·' + k, y + '·' + k), I.o('='), I.f(String(x * k), String(N)))] }],
      params: { x: x, y: y, N: N }
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 3, name: 'Brüche addieren und subtrahieren', gen: function (r) {
    var a, b, plus = r.bool(), res;
    for (;;) {
      a = properFrac(r, 12); b = properFrac(r, 12);
      if (a.d === b.d && r.next() < 0.7) continue; // meist ungleichnamig
      res = plus ? a.add(b) : a.sub(b);
      if (res.n > 0 && !res.isInt()) break;
    }
    var H = MU.lcm(a.d, b.d), az = a.n * H / a.d, bz = b.n * H / b.d, sz = plus ? az + bz : az - bz, op = plus ? '+' : '−';
    var lines = [L(f(a), I.o(op), f(b))];
    if (a.d !== H || b.d !== H) lines[0] = lines[0].concat([I.o('='), I.f(String(az), String(H)), I.o(op), I.f(String(bz), String(H))]);
    var l2 = [I.o('='), I.f(String(sz), String(H))];
    if (res.d !== H) l2.push(I.o('='), f(res));
    lines.push(L(l2, tail(res)));
    return {
      text: 'Berechne und kürze das Ergebnis so weit wie möglich. Du darfst einen unechten Bruch oder eine gemischte Zahl eintragen.',
      lines: [L(f(a), I.o(op), f(b), I.o('='), I.s())],
      answer: fracAns(res),
      hints: ['Bringe beide Brüche auf einen gemeinsamen Nenner (Hauptnenner).',
        'Der Hauptnenner ist ' + H + '. Erweitere beide Brüche auf ' + H + ' und ' + (plus ? 'addiere' : 'subtrahiere') + ' dann nur die Zähler.'],
      solution: [{ text: 'Hauptnenner ' + H + ':', lines: lines }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 4, name: 'Brüche multiplizieren', gen: function (r) {
    var a = properFrac(r, 10), b = r.next() < 0.25 ? F(r.int(2, 9)) : properFrac(r, 10), res = a.mul(b);
    var bItem = b.isInt() ? I.n(b.n) : f(b);
    var mid = I.f(a.n + '·' + b.n, b.isInt() ? String(a.d) : a.d + '·' + b.d);
    var raw = F(a.n * b.n, a.d * b.d);
    var l = L(f(a), I.o('·'), bItem, I.o('='), mid, I.o('='), I.f(String(a.n * b.n), String(a.d * b.d)));
    var lines = [l];
    if (!(raw.n === a.n * b.n && raw.d === a.d * b.d) || res.n > res.d) {
      var l2 = L(); if (res.d !== a.d * b.d) l2.push(I.o('='), res.isInt() ? I.n(res.n) : f(res));
      if (!res.isInt()) l2 = l2.concat(tail(res));
      if (l2.length) lines.push(l2);
    }
    return {
      text: 'Berechne und kürze das Ergebnis so weit wie möglich.',
      lines: [L(f(a), I.o('·'), bItem, I.o('='), I.s())],
      answer: fracAns(res),
      hints: [b.isInt() ? 'Einen Bruch mit einer natürlichen Zahl multiplizierst du, indem du nur den Zähler malnimmst.' : 'Zähler mal Zähler und Nenner mal Nenner.',
        'Du kannst vor dem Ausrechnen kürzen. Das macht die Zahlen kleiner.'],
      solution: [{ text: b.isInt() ? 'Den Zähler mit ' + b.n + ' malnehmen, der Nenner bleibt:' : 'Zähler mal Zähler und Nenner mal Nenner:', lines: lines }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 5, name: 'Brüche dividieren', gen: function (r) {
    var a = properFrac(r, 10), b = r.next() < 0.25 ? F(r.int(2, 9)) : properFrac(r, 10);
    while (a.eq(b)) b = properFrac(r, 10);
    var res = a.div(b);
    var bItem = b.isInt() ? I.n(b.n) : f(b), inv = F(b.d, b.n);
    var l = L(f(a), I.o(':'), bItem, I.o('='), f(a), I.o('·'), I.f(String(b.d), String(b.n)), I.o('='), I.f(String(a.n * b.d), String(a.d * b.n)));
    var lines = [l], l2 = L();
    if (res.d !== a.d * b.n || res.n !== a.n * b.d) l2.push(I.o('='), res.isInt() ? I.n(res.n) : f(res));
    if (!res.isInt()) l2 = l2.concat(tail(res));
    if (l2.length) lines.push(l2);
    return {
      text: 'Berechne und kürze das Ergebnis so weit wie möglich.',
      lines: [L(f(a), I.o(':'), bItem, I.o('='), I.s())],
      answer: fracAns(res),
      hints: ['Durch einen Bruch teilst du, indem du mit seinem Kehrwert malnimmst.',
        'Der Kehrwert von ' + (b.isInt() ? b.n : fracWord(b)) + ' ist ' + fracWord(inv) + '.'],
      solution: [{ text: 'Mit dem Kehrwert malnehmen:', lines: lines }],
      params: {}
    };
  } });

  var GOODS = [['kg', 'Kartoffeln'], ['m', 'Stoff'], ['€', 'Taschengeld'], ['min', 'Fahrzeit'], ['l', 'Saft'], ['km', 'Wanderweg']];
  add({ grade: 6, ch: 'BR', sub: 6, name: 'Bruchteile von Größen', gen: function (r) {
    var a = properFrac(r, 10), g = r.pick(GOODS), whole = a.d * r.int(2, 15), res = a.mul(whole).n;
    return {
      text: 'Berechne ' + fracWord(a) + ' von ' + whole + ' ' + g[0] + '.',
      lines: [L(f(a), I.o('·'), I.n(whole), I.u(g[0]), I.o('='), I.s(), I.u(g[0]))],
      answer: intAns(res),
      hints: ['Teile zuerst durch den Nenner ' + a.d + '.', oneOf(a.d) + ' von ' + whole + ' ' + g[0] + ' ' + (a.d === 2 ? 'sind ' : 'ist ') + whole / a.d + ' ' + g[0] + (a.n > 1 ? '. Nimm das mit ' + a.n + ' mal.' : '.')],
      solution: [{ text: whole + ' ' + g[0] + ' : ' + a.d + ' = ' + whole / a.d + ' ' + g[0] + ', dann mal ' + a.n + '.', lines: [L(f(a), I.o('·'), I.n(whole), I.u(g[0]), I.o('='), I.n(res), I.u(g[0]))] }],
      params: { a: a.toString(), whole: whole }
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 7, name: 'Gemischte Zahlen umwandeln', gen: function (r) {
    var w = r.int(1, 9), p = properFrac(r, 12); while (MU.gcd(p.n, p.d) !== 1) p = properFrac(r, 12);
    var res = p.add(w);
    return {
      text: 'Schreibe die gemischte Zahl als unechten Bruch.',
      lines: [L(I.m(w, p.n, p.d), I.o('='), I.s())],
      answer: fracAns(res, 'improper'),
      hints: ['Die ganze Zahl ' + w + (w === 1 ? ' ist ' : ' sind ') + w * p.d + ' ' + PARTS[p.d] + '.', 'Rechne ' + w + ' · ' + p.d + ' + ' + p.n + ' für den neuen Zähler. Der Nenner bleibt ' + p.d + '.'],
      solution: [{ text: w + ' · ' + p.d + ' + ' + p.n + ' = ' + res.n + '.', lines: [L(I.m(w, p.n, p.d), I.o('='), I.f(String(w * p.d), String(p.d)), I.o('+'), I.f(String(p.n), String(p.d)), I.o('='), I.f(String(res.n), String(res.d)))] }],
      params: { w: w, z: p.n, n: p.d }
    };
  } });

  add({ grade: 6, ch: 'BR', sub: 8, name: 'Brüche vergleichen', gen: function (r) {
    var opts = [], vals = [];
    while (opts.length < 4) { var q = properFrac(r, 12); if (!vals.some(function (v) { return v.eq(q); })) { vals.push(q); opts.push(q); } }
    var big = r.bool(), best = 0;
    for (var i = 1; i < 4; i++) if (big ? vals[i].cmp(vals[best]) > 0 : vals[i].cmp(vals[best]) < 0) best = i;
    var H = vals.reduce(function (h, v) { return MU.lcm(h, v.d); }, 1);
    var ex = vals.map(function (v) { return fracWord(v) + ' = [' + (v.n * H / v.d) + '/' + H + ']'; }).join(', ');
    return {
      text: 'Welcher Bruch ist ' + (big ? 'am größten' : 'am kleinsten') + '?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(fracWord), correct: best },
      hints: ['Bringe die Brüche auf einen gemeinsamen Nenner und vergleiche dann die Zähler.', 'Ein gemeinsamer Nenner ist ' + H + '.'],
      solution: [{ text: 'Auf den Nenner ' + H + ' gebracht: ' + ex + '. ' + (big ? 'Am größten' : 'Am kleinsten') + ' ist ' + fracWord(vals[best]) + '.', lines: [] }],
      params: { vals: vals.map(String), big: big }
    };
  } });

  /* ================= Dezimalzahlen ================= */
  MU.addChapter(6, 'DZ', 'Dezimalzahlen und rationale Zahlen');
  var DENOMS = [2, 4, 5, 8, 10, 20, 25, 50];

  add({ grade: 6, ch: 'DZ', sub: 1, name: 'Bruch in Dezimalzahl umwandeln', gen: function (r) {
    var d = r.pick(DENOMS), n; do { n = r.int(1, 2 * d - 1); } while (MU.gcd(n, d) !== 1 && d !== 10 || n % d === 0);
    var v = F(n, d), k = MU.decPlaces(v), P = Math.pow(10, k);
    var lines = [L(I.f(String(n), String(d)), I.o('='), I.f(String(n * P / d), String(P)), I.o('='), I.d(v))];
    if (d === P) lines = [L(I.f(String(n), String(d)), I.o('='), I.d(v))];
    return {
      text: 'Schreibe den Bruch als Dezimalzahl.',
      lines: [L(I.f(String(n), String(d)), I.o('='), I.s())],
      answer: decAns(v),
      hints: ['Erweitere den Bruch so, dass im Nenner 10, 100 oder 1000 steht.', d === P ? 'Der Nenner ist schon ' + P + '.' : 'Erweitere auf den Nenner ' + P + ': Nimm Zähler und Nenner mit ' + P / d + ' mal.'],
      solution: [{ text: d === P ? 'Der Nenner ' + P + ' gibt die Stellen nach dem Komma an.' : 'Auf den Nenner ' + P + ' erweitern:', lines: lines }],
      params: { n: n, d: d }
    };
  } });

  add({ grade: 6, ch: 'DZ', sub: 2, name: 'Dezimalzahl in Bruch umwandeln', gen: function (r) {
    var d = r.pick([2, 4, 5, 8, 20, 25, 50]), n; do { n = r.int(1, d - 1); } while (MU.gcd(n, d) !== 1);
    if (r.next() < 0.3) n += d * r.int(1, 3);
    var v = F(n, d), k = MU.decPlaces(v), P = Math.pow(10, k), z = n * P / d;
    return {
      text: 'Schreibe die Dezimalzahl als vollständig gekürzten Bruch. Du darfst auch eine gemischte Zahl eintragen.',
      lines: [L(I.d(v), I.o('='), I.s())],
      answer: fracAns(v),
      hints: ['Die Anzahl der Nachkommastellen sagt dir den Nenner: eine Stelle bedeutet Zehntel, zwei Stellen Hundertstel, drei Stellen Tausendstel.',
        'Schreibe zuerst ' + fd(v) + ' = [' + z + '/' + P + '] und kürze dann.'],
      solution: [{ text: 'Als ' + (P === 10 ? 'Zehntel' : P === 100 ? 'Hundertstel' : 'Tausendstel') + ' schreiben und kürzen:', lines: [L(I.d(v), I.o('='), I.f(String(z), String(P)), I.o('='), f(v), tail(v))] }],
      params: { v: fd(v) }
    };
  } });

  add({ grade: 6, ch: 'DZ', sub: 3, name: 'Dezimalzahlen runden', gen: function (r) {
    var places = r.int(3, 4), P = Math.pow(10, places), x = r.int(P + 1, 99 * P);
    while (x % 10 === 0) x++;
    var to = r.int(1, places - 1), step = Math.pow(10, places - to);
    var next = Math.floor(x / Math.pow(10, places - to - 1)) % 10;
    var rounded = (Math.floor(x / step) + (next >= 5 ? 1 : 0)) * step;
    var v = F(x, P), res = F(rounded, P);
    return {
      text: 'Runde ' + fd(v) + ' auf ' + (to === 1 ? 'Zehntel' : to === 2 ? 'Hundertstel' : 'Tausendstel') + ' (' + to + (to === 1 ? ' Stelle' : ' Stellen') + ' nach dem Komma).',
      lines: [L(I.d(v), I.o('≈'), I.s())],
      answer: decAns(res),
      hints: ['Schau dir die Ziffer an der ' + (to + 1) + '. Stelle nach dem Komma an.', 'Diese Ziffer ist eine ' + next + '. Bei 0 bis 4 rundest du ab, bei 5 bis 9 rundest du auf.'],
      solution: [{ text: 'Die ' + (to + 1) + '. Nachkommastelle ist eine ' + next + ', also wird ' + (next >= 5 ? 'aufgerundet' : 'abgerundet') + '.', lines: [L(I.d(v), I.o('≈'), I.d(res, to))] }],
      params: { v: fd(v), to: to }
    };
  } });

  add({ grade: 6, ch: 'DZ', sub: 4, name: 'Dezimalzahlen vergleichen', gen: function (r) {
    var base = r.int(0, 9), opts = [], seen = {};
    while (opts.length < 4) {
      var pl = r.int(1, 3), P = Math.pow(10, pl), v = F(base * P + r.int(1, P - 1), P);
      if (r.next() < 0.2) v = F(r.int(1, 9), 100).add(base);
      var key = v.toString(); if (seen[key]) continue; seen[key] = 1; opts.push(v);
    }
    var big = r.bool(), best = 0;
    for (var i = 1; i < 4; i++) if (big ? opts[i].cmp(opts[best]) > 0 : opts[i].cmp(opts[best]) < 0) best = i;
    var sorted = opts.slice().sort(function (a, b) { return a.cmp(b); });
    return {
      text: 'Welche Zahl ist ' + (big ? 'die größte' : 'die kleinste') + '?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(function (v) { return fd(v); }), correct: best },
      hints: ['Vergleiche Stelle für Stelle von links: zuerst die Einer, dann die Zehntel, dann die Hundertstel.', 'Hänge Nullen an, damit alle Zahlen gleich viele Nachkommastellen haben: 0,5 = 0,500.'],
      solution: [{ text: 'Der Größe nach geordnet: ' + sorted.map(function (v) { return fd(v); }).join(' < ') + '.', lines: [] }],
      params: { opts: opts.map(String), big: big }
    };
  } });

  /* ================= Rechnen mit rationalen Zahlen ================= */
  MU.addChapter(6, 'RR', 'Rechnen mit rationalen Zahlen');
  function rdec(r, lo, hi, places) { var P = Math.pow(10, places); var x; do { x = r.int(lo * P, hi * P); } while (x % 10 === 0 && places > 0); return F(x, P); }

  add({ grade: 6, ch: 'RR', sub: 1, name: 'Dezimalzahlen addieren und subtrahieren', gen: function (r) {
    var a = rdec(r, 1, 99, r.int(1, 2)), b = rdec(r, 0, 50, r.int(1, 3)), plus = r.bool();
    if (!plus && b.cmp(a) > 0) { var t = a; a = b; b = t; }
    if (!plus && a.eq(b)) a = a.add(1);
    var res = plus ? a.add(b) : a.sub(b), op = plus ? '+' : '−';
    var pm = Math.max(MU.decPlaces(a), MU.decPlaces(b));
    var cl = function (x) { return MU.plainDec(x, pm).replace(',', '').length; }, wd = 1 + Math.max(cl(a), cl(b) + 1, cl(res));
    return {
      text: 'Rechne schriftlich in deinem Heft und trage das Ergebnis ein.',
      lines: [L(I.d(a), I.o(op), I.d(b), I.o('='), I.s())],
      answer: decAns(res),
      hints: ['Schreibe die Zahlen so untereinander, dass Komma unter Komma steht.', 'Fülle fehlende Nachkommastellen mit Nullen auf, z. B. ' + fd(a) + ' = ' + fd(a, Math.max(MU.decPlaces(a), MU.decPlaces(b))) + '.'],
      solution: [{ text: 'Komma unter Komma, fehlende Stellen mit Nullen auffüllen:', col: { rows: [{ s: MU.plainDec(a, pm) }, { s: op + MU.plainDec(b, pm) }, { s: MU.plainDec(res, pm), line: true }], width: wd } },
        { text: '', lines: [L(I.d(a), I.o(op), I.d(b), I.o('='), I.d(res))] }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'RR', sub: 2, name: 'Dezimalzahlen multiplizieren', gen: function (r) {
    var a = rdec(r, 0, 30, r.int(1, 2)), b = r.bool() ? F(r.int(2, 9)) : rdec(r, 0, 9, 1);
    if (a.n === 0) a = F(13, 10);
    var res = a.mul(b), pa = MU.decPlaces(a), pb = MU.decPlaces(b);
    var ai = a.n * Math.pow(10, pa) / a.d, bi = b.n * Math.pow(10, pb) / b.d;
    return {
      text: 'Berechne.',
      lines: [L(I.q(a), I.o('·'), I.q(b), I.o('='), I.s())],
      answer: decAns(res),
      hints: ['Rechne zuerst ohne Komma: ' + ai + ' · ' + bi + '.', 'Das Ergebnis hat so viele Nachkommastellen wie beide Faktoren zusammen, hier ' + (pa + pb) + '.'],
      solution: [{ text: 'Zuerst ohne Komma schriftlich rechnen:', col: Object.assign(MU.mulCol(ai, bi), { scale: pa + pb }) },
        { text: 'Die Faktoren haben zusammen ' + (pa + pb) + (pa + pb === 1 ? ' Nachkommastelle' : ' Nachkommastellen') + ', also bekommt auch das Ergebnis ' + (pa + pb) + ':', lines: [L(I.q(a), I.o('·'), I.q(b), I.o('='), I.q(res, pa + pb))] }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'RR', sub: 3, name: 'Dezimalzahlen dividieren', gen: function (r) {
    var d = r.int(2, 9), q = rdec(r, 0, 20, r.int(1, 2)); if (q.n === 0) q = F(7, 10);
    var a = q.mul(d), col = MU.longDivCol(a, d);
    return {
      text: 'Berechne.',
      lines: [L(I.q(a), I.o(':'), I.n(d), I.o('='), I.s())],
      answer: decAns(q),
      hints: ['Teile wie bei natürlichen Zahlen.', 'Wenn du beim Teilen das Komma überschreitest, setzt du auch im Ergebnis das Komma.'],
      solution: [{ text: (col.zeros ? 'Hänge Nullen an: ' + MU.fmtNum(a) + ' = ' + col.padded + '. ' : '') + 'Teile wie bei natürlichen Zahlen. Sobald du die erste Ziffer nach dem Komma herunterholst, setzt du im Ergebnis das Komma:', col: col },
        { text: 'Probe: ' + fd(q) + ' · ' + d + ' = ' + MU.fmtNum(a) + '.', lines: [L(I.q(a), I.o(':'), I.n(d), I.o('='), I.q(q))] }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'RR', sub: 4, name: 'Mit 10, 100 und 1000 multiplizieren und dividieren', gen: function (r) {
    var P = r.pick([10, 100, 1000]), mul = r.bool(), a = rdec(r, 0, 99, r.int(1, 3)); if (a.n === 0) a = F(37, 10);
    var res = mul ? a.mul(P) : a.div(P), z = String(P).length - 1;
    return {
      text: 'Berechne.',
      lines: [L(I.q(a), I.o(mul ? '·' : ':'), I.n(P), I.o('='), I.s())],
      answer: decAns(res),
      hints: ['Bei ' + (mul ? '· ' : ': ') + P + ' verschiebt sich das Komma um ' + z + (z === 1 ? ' Stelle' : ' Stellen') + '.', mul ? 'Beim Malnehmen wird die Zahl größer: Das Komma rückt nach rechts.' : 'Beim Teilen wird die Zahl kleiner: Das Komma rückt nach links.'],
      solution: [{ text: 'Komma um ' + z + (z === 1 ? ' Stelle' : ' Stellen') + ' nach ' + (mul ? 'rechts' : 'links') + ' verschieben:', lines: [L(I.q(a), I.o(mul ? '·' : ':'), I.n(P), I.o('='), I.q(res))] }],
      params: {}
    };
  } });

  add({ grade: 6, ch: 'RR', sub: 5, name: 'Mit negativen Dezimalzahlen rechnen', gen: function (r) {
    var a, b;
    do { a = rdec(r, -20, 20, 1); b = rdec(r, -20, 20, 1); } while (a.n === 0 || b.n === 0 || (a.n > 0 && b.n > 0));
    var plus = r.bool(), res = plus ? a.add(b) : a.sub(b);
    var task = L(I.q(a), I.o(plus ? '+' : '−'), I.q(b));
    return {
      text: 'Berechne. Für ein negatives Ergebnis tippe auf das Vorzeichen-Kästchen.',
      lines: [L(task, I.o('='), I.s())],
      answer: decAns(res, true),
      hints: [plus ? 'Eine negative Zahl addieren heißt, ihren Betrag abzuziehen.' : 'Eine negative Zahl subtrahieren heißt, ihren Betrag zu addieren.', 'Stell dir die Zahlengerade vor und rechne in Schritten über die 0.'],
      solution: [{ text: (plus ? (b.n < 0 ? 'Plus eine negative Zahl heißt: ihren Betrag abziehen. ' : '') : (b.n < 0 ? 'Minus eine negative Zahl heißt: ihren Betrag addieren. ' : '')) + 'Rechne auf der Zahlengeraden in Schritten über die 0:', lines: [L(task, I.o('='), I.qr(res))] }],
      params: {}
    };
  } });

  /* ================= Prozentrechnung und Daten ================= */
  MU.addChapter(6, 'PD', 'Prozentrechnung und Daten');
  var PCTS = [5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 15, 12];

  add({ grade: 6, ch: 'PD', sub: 1, name: 'Prozentwert berechnen', gen: function (r) {
    var p = r.pick(PCTS), G = r.int(2, 60) * r.pick([10, 20, 5]), unit = r.pick(['€', 'kg', 'm', 'l']);
    var W = F(p, 100).mul(G);
    return {
      text: 'Berechne ' + p + ' % von ' + fi(G) + ' ' + unit + '.',
      lines: [L(I.f(String(p), '100'), I.o('·'), I.n(G), I.u(unit), I.o('='), I.s(), I.u(unit))],
      answer: decAns(W),
      hints: ['1 % ist der hundertste Teil: ' + fi(G) + ' ' + unit + ' : 100 = ' + MU.fmtNum(F(G, 100)) + ' ' + unit + '.', 'Nimm den Wert für 1 % mit ' + p + ' mal.'],
      solution: [{ text: 'Prozentwert = Prozentsatz · Grundwert:', lines: [L(I.f(String(p), '100'), I.o('·'), I.n(G), I.u(unit), I.o('='), I.q(W), I.u(unit))] }],
      params: { p: p, G: G }
    };
  } });

  var CONTEXT = [['Schülerinnen und Schülern', 'kommen {W} mit dem Rad zur Schule'], ['Losen', 'sind {W} Gewinne'], ['Äpfeln', 'sind {W} rot'], ['Fragen', 'hat Mia {W} richtig beantwortet']];
  add({ grade: 6, ch: 'PD', sub: 2, name: 'Prozentsatz berechnen', gen: function (r) {
    var p = r.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90]), G = r.pick([20, 40, 60, 80, 100, 120, 200, 400, 500]);
    if ((p * G) % 100 !== 0) G = 20 * r.int(1, 10);
    while ((p * G) % 100 !== 0) G += 20;
    var W = p * G / 100, c = r.pick(CONTEXT);
    return {
      text: 'Von ' + G + ' ' + c[0] + ' ' + c[1].replace('{W}', W) + '. Wie viel Prozent sind das?',
      lines: [L(I.f(String(W), String(G)), I.o('='), I.s(), I.u('%'))],
      answer: intAns(p),
      hints: ['Prozentsatz = Prozentwert : Grundwert. Hier: ' + W + ' von ' + G + '.', 'Erweitere oder kürze den Bruch [' + W + '/' + G + '] so, dass im Nenner 100 steht.'],
      solution: [{ text: 'Auf den Nenner 100 bringen:', lines: [L(I.f(String(W), String(G)), I.o('='), I.f(String(p), '100'), I.o('='), I.n(p), I.u('%'))] }],
      params: { W: W, G: G }
    };
  } });

  add({ grade: 6, ch: 'PD', sub: 3, name: 'Grundwert berechnen', gen: function (r) {
    var p = r.pick([5, 10, 20, 25, 40, 50]), G = r.int(2, 40) * 20, W = p * G / 100, unit = r.pick(['€', 'kg', 'km']);
    return {
      text: p + ' % sind ' + fi(W) + ' ' + unit + '. Wie viel sind 100 %?',
      lines: [L(I.x('G'), I.o('='), I.s(), I.u(unit))],
      answer: intAns(G),
      hints: ['Rechne zuerst aus, wie viel 1 % ist: ' + fi(W) + ' ' + unit + ' : ' + p + '.', 'Nimm den Wert für 1 % mit 100 mal.'],
      solution: [{ text: 'Dreisatz: ' + p + ' % entsprechen ' + fi(W) + ' ' + unit + ', 1 % entspricht ' + MU.fmtNum(F(W, p)) + ' ' + unit + ', 100 % entsprechen ' + fi(G) + ' ' + unit + '.', lines: [L(I.n(W), I.u(unit), I.o(':'), I.n(p), I.o('·'), I.n(100), I.o('='), I.n(G), I.u(unit))] }],
      params: { p: p, W: W }
    };
  } });

  add({ grade: 6, ch: 'PD', sub: 4, name: 'Brüche als Prozent', gen: function (r) {
    var d = r.pick([2, 4, 5, 10, 20, 25, 50]), n; do { n = r.int(1, d - 1); } while (MU.gcd(n, d) !== 1);
    var p = n * 100 / d;
    return {
      text: 'Gib den Bruch in Prozent an.',
      lines: [L(I.f(String(n), String(d)), I.o('='), I.s(), I.u('%'))],
      answer: intAns(p),
      hints: ['Prozent bedeutet Hundertstel.', 'Erweitere den Bruch auf den Nenner 100: Nimm Zähler und Nenner mit ' + 100 / d + ' mal.'],
      solution: [{ text: 'Auf Hundertstel erweitern:', lines: [L(I.f(String(n), String(d)), I.o('='), I.f(String(p), '100'), I.o('='), I.n(p), I.u('%'))] }],
      params: { n: n, d: d }
    };
  } });

  add({ grade: 6, ch: 'PD', sub: 5, name: 'Mittelwert berechnen', gen: function (r) {
    var k = r.int(4, 6), vals = [], sum;
    do { vals = []; for (var i = 0; i < k; i++) vals.push(r.int(22, 45)); sum = vals.reduce(function (a, b) { return a + b; }, 0); } while (MU.decPlaces(F(sum, k)) < 0 || MU.decPlaces(F(sum, k)) > 1);
    var mean = F(sum, k), sumLine = L(I.o('('));
    vals.forEach(function (v, j) { if (j) sumLine.push(I.o('+')); sumLine.push(I.n(v)); });
    sumLine.push(I.o(')'), I.o(':'), I.n(k));
    return {
      text: 'Bei einem Weitsprung-Training springt Tom ' + vals.map(fi).join(', ').replace(/, ([^,]*)$/, ' und $1') + ' Dezimeter. Berechne den Mittelwert (Durchschnitt).',
      lines: [L(I.s(), I.u('dm'))],
      answer: decAns(mean),
      hints: ['Addiere alle Werte und teile die Summe durch die Anzahl der Werte.', 'Die Summe ist ' + sum + ', die Anzahl ist ' + k + '.'],
      solution: [{ text: 'Alle Werte addieren und durch die Anzahl der Werte (' + k + ') teilen:', lines: [sumLine, L(I.o('='), I.n(sum), I.o(':'), I.n(k)), L(I.o('='), I.q(mean), I.u('dm'))] }],
      params: { vals: vals }
    };
  } });

  add({ grade: 6, ch: 'PD', sub: 6, name: 'Median und Spannweite', gen: function (r) {
    var k = r.pick([5, 7]), vals = []; for (var i = 0; i < k; i++) vals.push(r.int(2, 60));
    var sorted = vals.slice().sort(function (a, b) { return a - b; }), median = r.bool(), res = median ? sorted[(k - 1) / 2] : sorted[k - 1] - sorted[0];
    return {
      text: 'Gegeben sind die Werte ' + vals.join(', ').replace(/, ([^,]*)$/, ' und $1') + '. Bestimme ' + (median ? 'den Median (Zentralwert).' : 'die Spannweite.'),
      lines: [L(I.s())],
      answer: intAns(res),
      hints: [median ? 'Ordne die Werte zuerst der Größe nach.' : 'Die Spannweite ist der Abstand zwischen dem größten und dem kleinsten Wert.',
        median ? 'Bei ' + k + ' Werten ist der Median der ' + (k + 1) / 2 + '. Wert in der geordneten Liste.' : 'Rechne größter Wert minus kleinster Wert.'],
      solution: [{ text: 'Geordnet: ' + sorted.join(', ') + '. ' + (median ? 'Der mittlere Wert ist ' + res + '.' : 'Größter Wert ' + sorted[k - 1] + ', kleinster Wert ' + sorted[0] + '.'), lines: median ? [] : [L(I.n(sorted[k - 1]), I.o('−'), I.n(sorted[0]), I.o('='), I.n(res))] }],
      params: { vals: vals, median: median }
    };
  } });

  /* ================= Flächeninhalt ================= */
  MU.addChapter(6, 'FI', 'Flächeninhalt');

  add({ grade: 6, ch: 'FI', sub: 1, name: 'Parallelogramm', gen: function (r) {
    var g = r.bool() ? F(r.int(3, 20)) : rdec(r, 2, 15, 1), h = F(r.int(2, 15)), unit = r.pick(['cm', 'm']), A = g.mul(h);
    return {
      text: 'Ein Parallelogramm hat die Grundseite g = ' + MU.fmtNum(g) + ' ' + unit + ' und die Höhe h = ' + fi(h.n) + ' ' + unit + '. Berechne den Flächeninhalt A.',
      lines: [L(I.x('A'), I.o('='), I.s(), I.u(unit + '²'))],
      answer: decAns(A),
      hints: ['Ein Parallelogramm lässt sich zu einem Rechteck umlegen. Deshalb gilt A = g · h.', 'Rechne ' + MU.fmtNum(g) + ' · ' + h.n + '.'],
      solution: [{ text: 'Flächeninhalt = Grundseite · Höhe:', lines: [L(I.x('A'), I.o('='), I.q(g), I.u(unit), I.o('·'), I.q(h), I.u(unit), I.o('='), I.q(A), I.u(unit + '²'))] }],
      params: { g: g.toString(), h: h.toString() }
    };
  } });

  add({ grade: 6, ch: 'FI', sub: 2, name: 'Dreieck', gen: function (r) {
    var g = F(r.int(3, 20)), h = F(r.int(2, 16)), unit = r.pick(['cm', 'm']), A = g.mul(h).div(2);
    return {
      text: 'Ein Dreieck hat die Grundseite g = ' + g.n + ' ' + unit + ' und die zugehörige Höhe h = ' + h.n + ' ' + unit + '. Berechne den Flächeninhalt A.',
      lines: [L(I.x('A'), I.o('='), I.s(), I.u(unit + '²'))],
      answer: decAns(A),
      hints: ['Zwei gleiche Dreiecke ergeben zusammen ein Parallelogramm. Deshalb gilt A = g · h : 2.', 'Rechne zuerst ' + g.n + ' · ' + h.n + ' = ' + g.n * h.n + ' und teile dann durch 2.'],
      solution: [{ text: 'Flächeninhalt = Grundseite · Höhe : 2:', lines: [L(I.x('A'), I.o('='), I.n(g.n), I.o('·'), I.n(h.n), I.o(':'), I.n(2), I.o('='), I.q(A), I.u(unit + '²'))] }],
      params: { g: g.n, h: h.n }
    };
  } });

  add({ grade: 6, ch: 'FI', sub: 3, name: 'Flächeneinheiten mit Komma', gen: function (r) {
    var chain = MU.CHAINS.area.slice(0, 4), i = r.int(0, 2), big = chain[i + 1][0], small = chain[i][0];
    var v = rdec(r, 1, 30, r.int(1, 2)), bigToSmall = r.bool(), res, from, to;
    if (bigToSmall) { res = v.mul(100); from = big; to = small; } else { var w = F(r.int(15, 9999)); v = w; res = w.div(100); from = small; to = big; }
    return {
      text: 'Rechne in die angegebene Einheit um.',
      lines: [L(I.q(v), I.u(from), I.o('='), I.s(), I.u(to))],
      answer: decAns(res),
      hints: ['Bei Flächeneinheiten ist die Umrechnungszahl 100: 1 ' + big + ' = 100 ' + small + '.', bigToSmall ? 'Zur kleineren Einheit: mal 100, das Komma rückt 2 Stellen nach rechts.' : 'Zur größeren Einheit: geteilt durch 100, das Komma rückt 2 Stellen nach links.'],
      solution: [{ text: 'Komma um 2 Stellen nach ' + (bigToSmall ? 'rechts' : 'links') + ' verschieben:', lines: [L(I.q(v), I.u(from), I.o('='), I.q(res), I.u(to))] }],
      params: { v: v.toString(), from: from, to: to }
    };
  } });

  add({ grade: 6, ch: 'FI', sub: 4, name: 'Fehlende Seite im Rechteck', gen: function (r) {
    var a = r.int(3, 20), b = r.int(2, 20), unit = r.pick(['cm', 'm']), A = a * b;
    return {
      text: 'Ein Rechteck hat den Flächeninhalt A = ' + fi(A) + ' ' + unit + '². Eine Seite ist a = ' + a + ' ' + unit + ' lang. Wie lang ist die andere Seite b?',
      lines: [L(I.x('b'), I.o('='), I.s(), I.u(unit))],
      answer: intAns(b),
      hints: ['Es gilt A = a · b.', 'Rechne umgekehrt: b = A : a = ' + fi(A) + ' : ' + a + '.'],
      solution: [{ text: 'Aus A = a · b folgt umgekehrt b = A : a:', lines: [L(I.x('b'), I.o('='), I.n(A), I.o(':'), I.n(a), I.o('='), I.n(b), I.u(unit))] }],
      params: { A: A, a: a }
    };
  } });

  /* ================= Volumen und Oberfläche ================= */
  MU.addChapter(6, 'VO', 'Volumen und Oberfläche');

  add({ grade: 6, ch: 'VO', sub: 1, name: 'Würfel', gen: function (r) {
    var a = r.int(2, 12), unit = r.pick(['cm', 'm', 'dm']), vol = r.bool(), res = vol ? a * a * a : 6 * a * a;
    return {
      text: 'Ein Würfel hat die Kantenlänge a = ' + a + ' ' + unit + '. Berechne ' + (vol ? 'sein Volumen V.' : 'seine Oberfläche O.'),
      lines: [L(I.x(vol ? 'V' : 'O'), I.o('='), I.s(), I.u(unit + (vol ? '³' : '²')))],
      answer: intAns(res),
      hints: [vol ? 'Volumen des Würfels: V = a · a · a.' : 'Ein Würfel hat 6 gleiche quadratische Flächen.', vol ? 'Rechne ' + a + ' · ' + a + ' · ' + a + '.' : 'Eine Fläche hat ' + a + ' · ' + a + ' = ' + a * a + ' ' + unit + '². Nimm das mal 6.'],
      solution: [{ text: vol ? 'Volumen = Kante · Kante · Kante:' : 'Der Würfel hat 6 gleiche Quadrate, jedes hat Kante · Kante:', lines: [vol ? L(I.x('V'), I.o('='), I.n(a), I.o('·'), I.n(a), I.o('·'), I.n(a), I.o('='), I.n(res), I.u(unit + '³')) : L(I.x('O'), I.o('='), I.n(6), I.o('·'), I.n(a), I.o('·'), I.n(a), I.o('='), I.n(res), I.u(unit + '²'))] }],
      params: { a: a, vol: vol }
    };
  } });

  add({ grade: 6, ch: 'VO', sub: 2, name: 'Oberfläche des Quaders', gen: function (r) {
    var a = r.int(2, 12), b = r.int(2, 10), c = r.int(2, 9), unit = r.pick(['cm', 'm', 'dm']);
    var res = 2 * (a * b + a * c + b * c);
    return {
      text: 'Ein Quader ist a = ' + a + ' ' + unit + ' lang, b = ' + b + ' ' + unit + ' breit und c = ' + c + ' ' + unit + ' hoch. Berechne seine Oberfläche O.',
      lines: [L(I.x('O'), I.o('='), I.s(), I.u(unit + '²'))],
      answer: intAns(res),
      hints: ['Ein Quader hat 6 Flächen, von denen je zwei gleich groß sind.', 'O = 2 · (a · b + a · c + b · c).'],
      solution: [{ text: 'Je zwei gegenüberliegende Flächen sind gleich groß. Die drei verschiedenen Flächen sind a · b = ' + a + ' · ' + b + ' = ' + a * b + ', a · c = ' + a + ' · ' + c + ' = ' + a * c + ' und b · c = ' + b + ' · ' + c + ' = ' + b * c + ' (in ' + unit + '²). Jede kommt zweimal vor:', lines: [L(I.x('O'), I.o('='), I.n(2), I.o('·'), I.o('('), I.n(a * b), I.o('+'), I.n(a * c), I.o('+'), I.n(b * c), I.o(')')), L(I.o('='), I.n(2), I.o('·'), I.n(a * b + a * c + b * c)), L(I.o('='), I.n(res), I.u(unit + '²'))] }],
      params: { a: a, b: b, c: c }
    };
  } });

  // Volumeneinheiten mit Faktor zur nächstgrößeren Einheit
  var VOL = [['ml', 1000, 'l'], ['cm³', 1000, 'dm³'], ['dm³', 1000, 'm³'], ['l', 1, 'dm³'], ['ml', 1, 'cm³']];
  add({ grade: 6, ch: 'VO', sub: 3, name: 'Volumeneinheiten umrechnen', gen: function (r) {
    var c = r.pick(VOL.slice(0, 3)), small = c[0], big = c[2], bigToSmall = r.bool(), v, res, from, to;
    if (bigToSmall) { v = rdec(r, 1, 20, r.int(0, 2)); if (v.n === 0) v = F(3); res = v.mul(1000); from = big; to = small; }
    else { v = F(r.int(50, 20000)); res = v.div(1000); from = small; to = big; }
    return {
      text: 'Rechne in die angegebene Einheit um.',
      lines: [L(I.q(v), I.u(from), I.o('='), I.s(), I.u(to))],
      answer: decAns(res),
      hints: ['1 ' + big + ' = 1000 ' + small + '. Außerdem gilt 1 l = 1 dm³ und 1 ml = 1 cm³.', bigToSmall ? 'Zur kleineren Einheit: mal 1000, das Komma rückt 3 Stellen nach rechts.' : 'Zur größeren Einheit: geteilt durch 1000, das Komma rückt 3 Stellen nach links.'],
      solution: [{ text: 'Umrechnungszahl 1000:', lines: [L(I.q(v), I.u(from), I.o('='), I.q(res), I.u(to))] }],
      params: { v: v.toString(), from: from, to: to }
    };
  } });

  add({ grade: 6, ch: 'VO', sub: 4, name: 'Fehlende Kante im Quader', gen: function (r) {
    var a = r.int(2, 12), b = r.int(2, 10), c = r.int(2, 10), unit = r.pick(['cm', 'm']), V = a * b * c;
    return {
      text: 'Ein Quader hat das Volumen V = ' + fi(V) + ' ' + unit + '³. Er ist a = ' + a + ' ' + unit + ' lang und b = ' + b + ' ' + unit + ' breit. Wie hoch ist er?',
      lines: [L(I.x('c'), I.o('='), I.s(), I.u(unit))],
      answer: intAns(c),
      hints: ['Es gilt V = a · b · c. Die Grundfläche ist a · b = ' + a * b + ' ' + unit + '².', 'Teile das Volumen durch die Grundfläche: ' + fi(V) + ' : ' + a * b + '.'],
      solution: [{ text: 'Aus V = a · b · c folgt: Höhe = Volumen : Grundfläche (a · b):', lines: [L(I.x('c'), I.o('='), I.n(V), I.o(':'), I.o('('), I.n(a), I.o('·'), I.n(b), I.o(')'), I.o('='), I.n(V), I.o(':'), I.n(a * b)), L(I.o('='), I.n(c), I.u(unit))] }],
      params: { V: V, a: a, b: b }
    };
  } });
})(typeof window !== 'undefined' ? window : globalThis);
