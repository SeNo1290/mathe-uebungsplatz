/* Mathe-Übungsplatz: Aufgaben für Klasse 5. Jede Aufgabe wird per Zufall erzeugt. */
(function (root) {
  'use strict';
  var MU = root.MU, I = MU.I, L = MU.line, F = MU.F, fi = MU.fmtInt;
  var add = MU.addTopic;
  function intAns(v, neg) { var len = String(Math.abs(v)).length; return { kind: 'int', value: F(v), cells: Math.max(len + 1, 3), neg: !!neg }; }
  function decAns(fr, neg) {
    fr = F(fr); var s = MU.fmtDec(fr).replace('−', '').replace(/\./g, ''); var p = s.split(',');
    return { kind: 'dec', value: fr, intCells: Math.max(p[0].length + 1, 2), decCells: Math.max((p[1] || '').length + 1, 2), neg: !!neg };
  }
  MU.ans = { int: intAns, dec: decAns };
  var PLACES = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];
  var PLACE_DAT = ['Einerstelle', 'Zehnerstelle', 'Hunderterstelle', 'Tausenderstelle', 'Zehntausenderstelle', 'Hunderttausenderstelle', 'Millionenstelle'];

  /* ================= Natürliche Zahlen ================= */
  MU.addChapter(5, 'NZ', 'Natürliche Zahlen');

  add({ grade: 5, ch: 'NZ', sub: 1, name: 'Runden', gen: function (r) {
    var len = r.int(4, 7), n = r.int(Math.pow(10, len - 1), Math.pow(10, len) - 1);
    var p = r.int(1, Math.min(4, len - 1)), u = Math.pow(10, p);
    var dig = Math.floor(n / Math.pow(10, p - 1)) % 10;
    var res = dig >= 5 ? (Math.floor(n / u) + 1) * u : Math.floor(n / u) * u;
    return {
      text: 'Runde ' + fi(n) + ' auf ' + PLACES[p] + '.',
      lines: [L(I.n(n), I.o('≈'), I.s())],
      answer: intAns(res),
      hints: ['Suche die ' + PLACE_DAT[p] + ' und schau dir die Ziffer direkt rechts daneben an.',
        'Die Ziffer rechts neben der ' + PLACE_DAT[p] + ' ist eine ' + dig + '. Bei 0 bis 4 rundest du ab, bei 5 bis 9 rundest du auf.'],
      solution: [{ text: 'Rechts neben der ' + PLACE_DAT[p] + ' steht die Ziffer ' + dig + ', also wird ' + (dig >= 5 ? 'aufgerundet' : 'abgerundet') + '. Alle Stellen rechts davon werden zu 0.', lines: [L(I.n(n), I.o('≈'), I.n(res))] }],
      params: { n: n, p: p }
    };
  } });

  add({ grade: 5, ch: 'NZ', sub: 2, name: 'Stellenwerte', gen: function (r) {
    var n, s, pos, d;
    for (;;) {
      var len = r.int(5, 7);
      n = r.int(Math.pow(10, len - 1), Math.pow(10, len) - 1); s = String(n);
      var cand = [];
      for (var i = 0; i < s.length; i++) { var c = s[i]; if (c !== '0' && s.indexOf(c) === s.lastIndexOf(c)) cand.push(i); }
      if (cand.length) { var idx = r.pick(cand); d = +s[idx]; pos = s.length - 1 - idx; break; }
    }
    var val = d * Math.pow(10, pos);
    return {
      text: 'Welchen Wert hat die Ziffer ' + d + ' in der Zahl ' + fi(n) + '?',
      lines: [L(I.s())],
      answer: intAns(val),
      hints: ['Zähle die Stellen von rechts: Einer, Zehner, Hunderter, Tausender, …',
        'Die ' + d + ' steht an der ' + PLACE_DAT[pos] + '.'],
      solution: [{ text: 'Die ' + d + ' steht an der ' + PLACE_DAT[pos] + '. Ihr Wert ist ' + d + ' · ' + fi(Math.pow(10, pos)) + '.', lines: [L(I.n(d), I.o('·'), I.n(Math.pow(10, pos)), I.o('='), I.n(val))] }],
      params: { n: n, d: d }
    };
  } });

  var ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  MU.toRoman = function (v) { var s = '', parts = []; for (var i = 0; i < ROM.length; i++) while (v >= ROM[i][0]) { s += ROM[i][1]; parts.push(ROM[i][0]); v -= ROM[i][0]; } return { s: s, parts: parts }; };
  add({ grade: 5, ch: 'NZ', sub: 3, name: 'Römische Zahlen', gen: function (r) {
    var v = r.bool() ? r.int(11, 99) : r.int(100, 2100), R = MU.toRoman(v);
    // gleiche Bausteine für den Lösungsweg zusammenfassen (z. B. M + M)
    var sol = L(); R.parts.forEach(function (p, i) { if (i) sol.push(I.o('+')); sol.push(I.n(p)); });
    return {
      text: 'Schreibe die römische Zahl ' + R.s + ' mit unseren Ziffern.',
      lines: [L(I.x(R.s), I.o('='), I.s())],
      answer: intAns(v),
      hints: ['I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000.',
        'Steht ein kleineres Zeichen vor einem größeren, wird es abgezogen: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900.'],
      solution: [{ text: 'Zerlege die Zahl von links nach rechts in Bausteine und addiere.', lines: [L(sol, I.o('='), I.n(v))] }],
      params: { roman: R.s }
    };
  } });

  /* ================= Rechnen mit natürlichen Zahlen ================= */
  MU.addChapter(5, 'RN', 'Rechnen mit natürlichen Zahlen');

  add({ grade: 5, ch: 'RN', sub: 1, name: 'Schriftlich addieren und subtrahieren', gen: function (r) {
    var plus = r.bool(), a = r.int(1000, 99999), b = r.int(100, 9999);
    if (!plus && b > a) { var t = a; a = b; b = t; }
    if (!plus && a === b) a += r.int(1, 99);
    var res = plus ? a + b : a - b, op = plus ? '+' : '−';
    var W = Math.max(String(a).length, String(b).length + 1, String(res).length);
    return {
      text: 'Rechne schriftlich in deinem Heft und trage das Ergebnis ein.',
      lines: [L(I.n(a), I.o(op), I.n(b), I.o('='), I.s())],
      answer: intAns(res),
      hints: ['Schreibe die Zahlen stellengerecht untereinander: Einer unter Einer, Zehner unter Zehner.',
        plus ? 'Beginne bei den Einern. Wird eine Spalte 10 oder mehr, schreibst du den Übertrag in die nächste Spalte.' : 'Beginne bei den Einern. Ist die obere Ziffer zu klein, borgst du dir 10 von der nächsten Stelle.'],
      solution: [{ text: 'Stellengerecht untereinander geschrieben:', col: { rows: [{ s: String(a) }, { s: op + String(b) }, { s: String(res), line: true }], width: W + 1 } },
        { text: '', lines: [L(I.n(a), I.o(op), I.n(b), I.o('='), I.n(res))] }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'RN', sub: 2, name: 'Schriftlich multiplizieren', gen: function (r) {
    var a = r.int(102, 899), b = r.int(12, 98);
    if (b % 10 === 0) b += 3;
    var res = a * b, sb = String(b);
    return {
      text: 'Rechne schriftlich in deinem Heft und trage das Ergebnis ein.',
      lines: [L(I.n(a), I.o('·'), I.n(b), I.o('='), I.s())],
      answer: intAns(res),
      hints: ['Multipliziere ' + a + ' zuerst mit ' + sb[0] + ' und dann mit ' + sb[1] + '.',
        'Schreibe jedes Teilergebnis so, dass es unter der Ziffer endet, mit der du gerade malnimmst. Addiere am Ende die Teilergebnisse.'],
      solution: [{ text: 'Teilergebnisse ' + a + ' · ' + sb[0] + ' = ' + fi(a * +sb[0]) + ' und ' + a + ' · ' + sb[1] + ' = ' + fi(a * +sb[1]) + ', dann addieren:', col: MU.mulCol(a, b) },
        { text: '', lines: [L(I.n(a), I.o('·'), I.n(b), I.o('='), I.n(res))] }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'RN', sub: 3, name: 'Schriftlich dividieren', gen: function (r) {
    var d = r.bool() ? r.int(2, 9) : r.int(11, 25), q = r.int(105, 999), a = q * d, col = MU.longDivCol(a, d);
    return {
      text: 'Rechne schriftlich in deinem Heft und trage das Ergebnis ein. Die Rechnung geht ohne Rest auf.',
      lines: [L(I.n(a), I.o(':'), I.n(d), I.o('='), I.s())],
      answer: intAns(q),
      hints: ['Beginne links: Wie oft passt ' + d + ' in die ersten Ziffern von ' + fi(a) + '?',
        'Schreibe nach jedem Schritt den Rest auf, hole die nächste Ziffer herunter und teile weiter. Zur Probe: Ergebnis · ' + d + ' muss ' + fi(a) + ' ergeben.'],
      solution: [{ text: 'Beginne links: ' + (col.first.length > 1 ? d + ' passt in ' + col.first.slice(0, -1) + ' noch nicht, aber in ' + col.first + '.' : d + ' passt in ' + col.first + '.') + ' Ziehe jeweils ab, hole die nächste Ziffer herunter und teile weiter, bis nichts übrig bleibt:', col: col },
        { text: 'Probe:', lines: [L(I.n(q), I.o('·'), I.n(d), I.o('='), I.n(a))] }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'RN', sub: 4, name: 'Punkt vor Strich und Klammern', gen: function (r) {
    var T = r.int(1, 7), a, b, c, d, task, steps, res;
    var o = I.o, n = I.n;
    if (T === 1) { a = r.int(5, 60); b = r.int(2, 12); c = r.int(2, 12); res = a + b * c;
      task = L(n(a), o('+'), n(b), o('·'), n(c)); steps = [L(o('='), n(a), o('+'), n(b * c)), L(o('='), n(res))];
    } else if (T === 2) { b = r.int(2, 12); c = r.int(2, 12); a = b * c + r.int(1, 60); res = a - b * c;
      task = L(n(a), o('−'), n(b), o('·'), n(c)); steps = [L(o('='), n(a), o('−'), n(b * c)), L(o('='), n(res))];
    } else if (T === 3) { a = r.int(2, 30); b = r.int(2, 30); c = r.int(2, 9); res = (a + b) * c;
      task = L(o('('), n(a), o('+'), n(b), o(')'), o('·'), n(c)); steps = [L(o('='), n(a + b), o('·'), n(c)), L(o('='), n(res))];
    } else if (T === 4) { a = r.int(2, 9); c = r.int(1, 40); b = c + r.int(2, 15); res = a * (b - c);
      task = L(n(a), o('·'), o('('), n(b), o('−'), n(c), o(')')); steps = [L(o('='), n(a), o('·'), n(b - c)), L(o('='), n(res))];
    } else if (T === 5) { b = r.int(2, 12); a = b * r.int(2, 15); c = r.int(2, 50); res = a / b + c;
      task = L(n(a), o(':'), n(b), o('+'), n(c)); steps = [L(o('='), n(a / b), o('+'), n(c)), L(o('='), n(res))];
    } else if (T === 6) { c = r.int(2, 9); var k = r.int(2, 12); b = r.int(1, 40); a = b + c * k; res = k;
      task = L(o('('), n(a), o('−'), n(b), o(')'), o(':'), n(c)); steps = [L(o('='), n(a - b), o(':'), n(c)), L(o('='), n(res))];
    } else { a = r.int(3, 12); b = r.int(3, 12); d = r.int(2, 9); c = d * r.int(1, Math.min(12, Math.floor(a * b / d))); res = a * b - c / d;
      task = L(n(a), o('·'), n(b), o('−'), n(c), o(':'), n(d)); steps = [L(o('='), n(a * b), o('−'), n(c / d)), L(o('='), n(res))];
    }
    return {
      text: 'Berechne. Achte auf die Rechenreihenfolge.',
      lines: [L(task, I.o('='), I.s())],
      answer: intAns(res),
      hints: ['Klammern zuerst, dann Punktrechnung (· und :), dann Strichrechnung (+ und −).',
        T === 3 || T === 4 || T === 6 ? 'Rechne zuerst die Klammer aus.' : 'Rechne zuerst die Punktrechnung aus.'],
      solution: [{ text: 'Schritt für Schritt:', lines: [task].concat(steps) }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'RN', sub: 5, name: 'Potenzen', gen: function (r) {
    var b, e;
    do { b = r.int(2, 10); e = r.int(2, b === 10 ? 6 : b === 2 ? 10 : 5); } while (Math.pow(b, e) > 100000);
    var v = Math.pow(b, e), prod = L();
    for (var i = 0; i < e; i++) { if (i) prod.push(I.o('·')); prod.push(I.n(b)); }
    return {
      text: 'Berechne die Potenz.',
      lines: [L(I.p(b, e), I.o('='), I.s())],
      answer: intAns(v),
      hints: ['Die Hochzahl (Exponent) sagt, wie oft die Grundzahl (Basis) mit sich selbst malgenommen wird.',
        b + ' hoch ' + e + ' bedeutet: ' + e + '-mal die ' + b + ' malnehmen.'],
      solution: [{ text: e + '-mal die ' + b + ' malnehmen:', lines: [L(I.p(b, e), I.o('='), prod), L(I.o('='), I.n(v))] }],
      params: { b: b, e: e }
    };
  } });

  /* ================= Teilbarkeit und Zählen ================= */
  MU.addChapter(5, 'TB', 'Teilbarkeit und kombinatorisches Zählen');

  var RULES = {
    2: 'Eine Zahl ist durch 2 teilbar, wenn ihre letzte Ziffer gerade ist (0, 2, 4, 6, 8).',
    3: 'Eine Zahl ist durch 3 teilbar, wenn ihre Quersumme durch 3 teilbar ist.',
    4: 'Eine Zahl ist durch 4 teilbar, wenn die Zahl aus ihren letzten beiden Ziffern durch 4 teilbar ist.',
    5: 'Eine Zahl ist durch 5 teilbar, wenn ihre letzte Ziffer 0 oder 5 ist.',
    9: 'Eine Zahl ist durch 9 teilbar, wenn ihre Quersumme durch 9 teilbar ist.',
    10: 'Eine Zahl ist durch 10 teilbar, wenn ihre letzte Ziffer 0 ist.'
  };
  function qs(n) { return String(n).split('').reduce(function (s, c) { return s + +c; }, 0); }
  add({ grade: 5, ch: 'TB', sub: 1, name: 'Teilbarkeitsregeln', gen: function (r) {
    var d = r.pick([2, 3, 4, 5, 9, 10]);
    var good = d * r.int(Math.ceil(100 / d), Math.floor(9999 / d)), opts = [good];
    while (opts.length < 4) {
      var x = r.int(100, 9999);
      if (x % d !== 0 && opts.indexOf(x) < 0) opts.push(x);
    }
    opts = r.shuffle(opts);
    var why = d === 3 || d === 9 ? 'Die Quersumme von ' + fi(good) + ' ist ' + qs(good) + ' und durch ' + d + ' teilbar.' :
      d === 4 ? 'Die letzten beiden Ziffern ergeben ' + (good % 100) + ', und ' + (good % 100) + ' ist durch 4 teilbar.' :
      'Die letzte Ziffer von ' + fi(good) + ' ist ' + (good % 10) + '.';
    return {
      text: 'Welche Zahl ist durch ' + d + ' teilbar?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(fi), correct: opts.indexOf(good) },
      hints: [RULES[d], d === 3 || d === 9 ? 'Die Quersumme ist die Summe aller Ziffern, zum Beispiel hat 312 die Quersumme 3 + 1 + 2 = 6.' : 'Prüfe jede Zahl mit dieser Regel.'],
      solution: [{ text: fi(good) + ' ist durch ' + d + ' teilbar. ' + why + ' ' + fi(good) + ' : ' + d + ' = ' + fi(good / d) + '.', lines: [L(I.n(good), I.o(':'), I.n(d), I.o('='), I.n(good / d))] }],
      params: { d: d, opts: opts }
    };
  } });

  function divisors(n) { var a = []; for (var i = 1; i <= n; i++) if (n % i === 0) a.push(i); return a; }
  add({ grade: 5, ch: 'TB', sub: 2, name: 'Größter gemeinsamer Teiler', gen: function (r) {
    var g, x, y;
    do { g = r.int(2, 15); x = r.int(1, 10); y = r.int(2, 12); } while (x === y || MU.gcd(x, y) !== 1 || g * Math.max(x, y) > 150);
    var a = g * x, b = g * y;
    return {
      text: 'Bestimme den größten gemeinsamen Teiler: ggT(' + a + ', ' + b + ').',
      lines: [L(I.x('ggT'), I.o('('), I.n(a), I.x(';'), I.n(b), I.o(')'), I.o('='), I.s())],
      answer: intAns(g),
      hints: ['Schreibe alle Teiler von ' + a + ' und alle Teiler von ' + b + ' auf.',
        'Suche die größte Zahl, die in beiden Teilermengen vorkommt.'],
      solution: [{ text: 'Teiler von ' + a + ': ' + divisors(a).join(', ') + '. Teiler von ' + b + ': ' + divisors(b).join(', ') + '. Der größte gemeinsame Teiler ist ' + g + '.', lines: [] }],
      params: { a: a, b: b }
    };
  } });

  add({ grade: 5, ch: 'TB', sub: 3, name: 'Kleinstes gemeinsames Vielfaches', gen: function (r) {
    var a, b, k;
    do { a = r.int(3, 20); b = r.int(3, 20); k = MU.lcm(a, b); } while (a === b || k / Math.max(a, b) > 8 || k === Math.max(a, b) && r.bool());
    var big = Math.max(a, b), small = Math.min(a, b), mult = [];
    for (var m = big; m <= k; m += big) mult.push(m);
    return {
      text: 'Bestimme das kleinste gemeinsame Vielfache: kgV(' + a + ', ' + b + ').',
      lines: [L(I.x('kgV'), I.o('('), I.n(a), I.x(';'), I.n(b), I.o(')'), I.o('='), I.s())],
      answer: intAns(k),
      hints: ['Schreibe die Vielfachen von ' + big + ' auf: ' + big + ', ' + 2 * big + ', ' + 3 * big + ', …',
        'Suche das erste Vielfache von ' + big + ', das auch durch ' + small + ' teilbar ist.'],
      solution: [{ text: 'Vielfache von ' + big + ': ' + mult.join(', ') + '. Die Zahl ' + k + ' ist als erste auch durch ' + small + ' teilbar.', lines: [L(I.n(k), I.o(':'), I.n(small), I.o('='), I.n(k / small))] }],
      params: { a: a, b: b }
    };
  } });

  var COMBOS = [
    ['Hosen', 'T-Shirts', 'Mützen', 'Wie viele verschiedene Kombinationen aus einer Hose, einem T-Shirt und einer Mütze kann Lena anziehen?', 'Lena hat'],
    ['Vorspeisen', 'Hauptgerichte', 'Nachspeisen', 'Wie viele verschiedene Menüs aus Vorspeise, Hauptgericht und Nachspeise sind möglich?', 'Ein Restaurant bietet'],
    ['Brotsorten', 'Beläge', 'Soßen', 'Wie viele verschiedene Brötchen aus Brot, Belag und Soße kann man bestellen?', 'Ein Imbiss bietet'],
    ['Wege von A nach B', 'Wege von B nach C', 'Wege von C nach D', 'Wie viele verschiedene Wege führen von A über B und C nach D?', 'Es gibt']
  ];
  add({ grade: 5, ch: 'TB', sub: 4, name: 'Kombinationen zählen', gen: function (r) {
    var c = r.pick(COMBOS), three = r.bool(), x = r.int(2, 6), y = r.int(2, 7), z = three ? r.int(2, 5) : 1;
    var parts = c[4] + ' ' + x + ' ' + c[0] + ', ' + y + ' ' + c[1] + (three ? ' und ' + z + ' ' + c[2] : '') + '.';
    var question = three ? c[3] : ({
      'Hosen': 'Wie viele verschiedene Kombinationen aus einer Hose und einem T-Shirt kann Lena anziehen?',
      'Vorspeisen': 'Wie viele verschiedene Menüs aus Vorspeise und Hauptgericht sind möglich?',
      'Brotsorten': 'Wie viele verschiedene Brötchen aus Brot und Belag kann man bestellen?',
      'Wege von A nach B': 'Wie viele verschiedene Wege führen von A über B nach C?'
    })[c[0]];
    if (!three) parts = c[4] + ' ' + x + ' ' + c[0] + ' und ' + y + ' ' + c[1] + '.';
    var res = x * y * z, line = three ? L(I.n(x), I.o('·'), I.n(y), I.o('·'), I.n(z), I.o('='), I.n(res)) : L(I.n(x), I.o('·'), I.n(y), I.o('='), I.n(res));
    return {
      text: parts + ' ' + question,
      lines: [L(I.s())],
      answer: intAns(res),
      hints: ['Zeichne ein Baumdiagramm: Für jede erste Wahl gibt es alle Möglichkeiten der zweiten Wahl.',
        'Du musst die Anzahlen der einzelnen Auswahlmöglichkeiten miteinander malnehmen.'],
      solution: [{ text: 'Zählprinzip: Die Anzahlen werden multipliziert.', lines: [line] }],
      params: { x: x, y: y, z: z }
    };
  } });

  add({ grade: 5, ch: 'TB', sub: 5, name: 'Anordnungen zählen', gen: function (r) {
    var res, text, line = L(), hints;
    if (r.bool()) {
      var n = r.int(3, 6); res = 1;
      for (var i = n; i >= 1; i--) { res *= i; if (i < n) line.push(I.o('·')); line.push(I.n(i)); }
      text = n + ' Kinder stellen sich in einer Reihe auf. Wie viele verschiedene Reihenfolgen gibt es?';
      hints = ['Für den ersten Platz gibt es ' + n + ' Möglichkeiten. Wie viele bleiben für den zweiten Platz?', 'Nimm die Anzahlen der Möglichkeiten für jeden Platz miteinander mal: ' + n + ' · ' + (n - 1) + ' · …'];
    } else {
      var m = r.int(4, 7), digits = [];
      for (var d = 1; d <= m; d++) digits.push(d);
      res = m * (m - 1) * (m - 2);
      line = L(I.n(m), I.o('·'), I.n(m - 1), I.o('·'), I.n(m - 2));
      text = 'Wie viele dreistellige Zahlen kannst du aus den Ziffern ' + digits.slice(0, -1).join(', ') + ' und ' + m + ' bilden, wenn jede Ziffer höchstens einmal vorkommen darf?';
      hints = ['Für die Hunderterstelle gibt es ' + m + ' Möglichkeiten. Wie viele bleiben für die Zehnerstelle?', 'Nimm die Anzahlen für Hunderter, Zehner und Einer miteinander mal.'];
    }
    line.push(I.o('=')); line.push(I.n(res));
    return { text: text, lines: [L(I.s())], answer: intAns(res), hints: hints,
      solution: [{ text: 'Für jeden Platz wird eine Möglichkeit weniger frei. Die Anzahlen werden multipliziert.', lines: [line] }], params: {} };
  } });

  function isPrime(n) { if (n < 2) return false; for (var i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
  function smallestFactor(n) { for (var i = 2; i * i <= n; i++) if (n % i === 0) return i; return n; }
  add({ grade: 5, ch: 'TB', sub: 6, name: 'Primzahlen', gen: function (r) {
    var p; do { p = r.int(23, 149); } while (!isPrime(p));
    var opts = [p];
    while (opts.length < 4) { var x = r.int(21, 149); if (x % 2 === 1 && x % 5 !== 0 && !isPrime(x) && opts.indexOf(x) < 0) opts.push(x); }
    opts = r.shuffle(opts);
    var others = opts.filter(function (x) { return x !== p; }).map(function (x) { var f = smallestFactor(x); return x + ' = ' + f + ' · ' + x / f; });
    return {
      text: 'Welche dieser Zahlen ist eine Primzahl?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(String), correct: opts.indexOf(p) },
      hints: ['Eine Primzahl hat genau zwei Teiler: 1 und sich selbst.', 'Prüfe, ob sich die Zahlen durch 3, 7, 11 oder 13 teilen lassen.'],
      solution: [{ text: p + ' ist nur durch 1 und durch sich selbst teilbar. Die anderen Zahlen lassen sich zerlegen: ' + others.join(', ') + '.', lines: [] }],
      params: { opts: opts }
    };
  } });

  /* ================= Ganze Zahlen ================= */
  MU.addChapter(5, 'GZ', 'Ganze Zahlen');
  function nz(r, lo, hi) { var v; do { v = r.int(lo, hi); } while (v === 0); return v; }

  add({ grade: 5, ch: 'GZ', sub: 1, name: 'Ganze Zahlen addieren und subtrahieren', gen: function (r) {
    var a = nz(r, -25, 25), b = nz(r, -25, 25), plus = r.bool(), res = plus ? a + b : a - b;
    var task = L(I.z(a), I.o(plus ? '+' : '−'), I.z(b));
    var rewrite = plus ? (b < 0 ? L(I.z(a), I.o('−'), I.n(-b)) : null) : (b < 0 ? L(I.z(a), I.o('+'), I.n(-b)) : null);
    var lines = [L(task)];
    if (rewrite) lines.push(L(I.o('='), rewrite));
    lines.push(L(I.o('='), I.zr(res)));
    return {
      text: 'Berechne.',
      lines: [L(task, I.o('='), I.s())],
      answer: intAns(res, true),
      hints: [plus ? 'Eine negative Zahl addieren heißt, ihren Betrag abzuziehen: 5 + (−3) = 5 − 3.' : 'Eine negative Zahl subtrahieren heißt, ihren Betrag zu addieren: 5 − (−3) = 5 + 3.',
        'Denk an die Zahlengerade: + heißt nach rechts, − heißt nach links. Für ein negatives Ergebnis tippe auf das Vorzeichen-Kästchen.'],
      solution: [{ text: 'Vorzeichen zusammenfassen und rechnen:', lines: lines }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'GZ', sub: 2, name: 'Ganze Zahlen multiplizieren und dividieren', gen: function (r) {
    var mul = r.bool(), a = nz(r, -12, 12), b = nz(r, -12, 12), task, res;
    if (mul) { res = a * b; task = L(I.z(a), I.o('·'), I.z(b)); }
    else { res = a; var prod = a * b; task = L(I.z(prod), I.o(':'), I.z(b)); }
    var sameSign = mul ? (a > 0) === (b > 0) : (a * b > 0) === (b > 0);
    return {
      text: 'Berechne.',
      lines: [L(task, I.o('='), I.s())],
      answer: intAns(res, true),
      hints: ['Rechne zuerst mit den Beträgen, also ohne Vorzeichen.',
        'Gleiche Vorzeichen ergeben ein positives Ergebnis, verschiedene Vorzeichen ein negatives.'],
      solution: [{ text: (sameSign ? 'Gleiche Vorzeichen, also ist das Ergebnis positiv.' : 'Verschiedene Vorzeichen, also ist das Ergebnis negativ.'), lines: [L(task, I.o('='), I.zr(res))] }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'GZ', sub: 3, name: 'Temperaturen', gen: function (r) {
    var a, res, text, line, b, how;
    if (r.bool()) {
      a = r.int(-15, -1); b = r.int(a + 2, 15);
      res = b - a;
      text = 'Am Morgen sind es ' + fi(a) + ' °C, am Mittag ' + fi(b) + ' °C. Um wie viel Grad ist es wärmer geworden?';
      line = L(I.z(b), I.o('−'), I.z(a), I.o('='), I.n(res));
      how = 'Den Unterschied berechnest du mit „später minus früher“. Minus eine negative Zahl ist dasselbe wie plus ihren Betrag:';
    } else {
      a = r.int(-12, 10); b = r.int(3, 18); res = a - b;
      if (res >= 0) { a = r.int(-5, 2); res = a - b; }
      text = 'Am Abend sind es ' + fi(a) + ' °C. In der Nacht fällt die Temperatur um ' + b + ' Grad. Wie viel Grad sind es dann?';
      line = L(I.z(a), I.o('−'), I.n(b), I.o('='), I.zr(res));
      how = 'Die Temperatur fällt, also ziehst du ' + b + ' ab. Dabei gehst du auf dem Thermometer unter die 0:';
    }
    return {
      text: text,
      lines: [L(I.s(), I.u('°C'))],
      answer: intAns(res, true),
      hints: ['Zeichne dir ein Thermometer oder eine Zahlengerade.', 'Rechne in Schritten: Zuerst bis 0, dann über die 0 hinaus. Für ein negatives Ergebnis tippe auf das Vorzeichen-Kästchen.'],
      solution: [{ text: how, lines: [L(line, I.u('°C'))] }],
      params: {}
    };
  } });

  add({ grade: 5, ch: 'GZ', sub: 4, name: 'Ganze Zahlen vergleichen', gen: function (r) {
    var opts = [];
    while (opts.length < 4) { var x = r.int(-60, 60); if (opts.indexOf(x) < 0) opts.push(x); }
    if (opts.every(function (x) { return x >= 0; })) opts[0] = -opts[0] || -7;
    var smallest = r.bool(), target = smallest ? Math.min.apply(null, opts) : Math.max.apply(null, opts);
    var sorted = opts.slice().sort(function (p, q) { return p - q; });
    return {
      text: 'Welche Zahl ist ' + (smallest ? 'die kleinste' : 'die größte') + '?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(fi), correct: opts.indexOf(target) },
      hints: ['Stell dir die Zahlen auf der Zahlengeraden vor. Links stehen die kleineren Zahlen.',
        'Bei negativen Zahlen gilt: Je größer der Betrag, desto kleiner die Zahl. −30 ist kleiner als −3.'],
      solution: [{ text: 'Der Größe nach geordnet: ' + sorted.map(fi).join(' < ') + '.', lines: [] }],
      params: { opts: opts, smallest: smallest }
    };
  } });

  /* ================= Geometrische Grundbegriffe ================= */
  MU.addChapter(5, 'GG', 'Geometrische Grundbegriffe');
  var ANG = ['spitzer Winkel', 'rechter Winkel', 'stumpfer Winkel', 'gestreckter Winkel', 'überstumpfer Winkel', 'Vollwinkel'];
  MU.angleType = function (a) { return a < 90 ? 0 : a === 90 ? 1 : a < 180 ? 2 : a === 180 ? 3 : a < 360 ? 4 : 5; };
  add({ grade: 5, ch: 'GG', sub: 1, name: 'Winkelarten', gen: function (r) {
    var k = r.pick([0, 0, 1, 2, 2, 3, 4, 4, 5]);
    var a = [r.int(5, 85), 90, r.int(95, 175), 180, r.int(185, 355), 360][k];
    var others = r.shuffle([0, 1, 2, 3, 4, 5].filter(function (i) { return i !== k; })).slice(0, 3);
    var opts = r.shuffle([k].concat(others));
    return {
      text: 'Ein Winkel ist ' + a + '° groß. Um welche Winkelart handelt es sich?',
      lines: [],
      answer: { kind: 'choice', options: opts.map(function (i) { return ANG[i]; }), correct: opts.indexOf(k) },
      hints: ['Wichtige Grenzen sind 90°, 180° und 360°.',
        'Spitz: kleiner als 90°. Recht: genau 90°. Stumpf: zwischen 90° und 180°. Gestreckt: genau 180°. Überstumpf: zwischen 180° und 360°. Vollwinkel: genau 360°.'],
      solution: [{ text: a + '° ist ' + (k === 0 ? 'kleiner als 90°' : k === 1 ? 'genau 90°' : k === 2 ? 'größer als 90° und kleiner als 180°' : k === 3 ? 'genau 180°' : k === 4 ? 'größer als 180° und kleiner als 360°' : 'genau 360°') + ', also ein ' + ANG[k] + '.', lines: [] }],
      params: { a: a, opts: opts }
    };
  } });

  add({ grade: 5, ch: 'GG', sub: 2, name: 'Winkel ergänzen', gen: function (r) {
    var T = r.pick([[90, 'einem rechten Winkel'], [180, 'einem gestreckten Winkel'], [360, 'einem Vollwinkel']]);
    var a = r.int(5, T[0] - 5);
    return {
      text: 'Die Winkel α und β ergänzen sich zu ' + T[1] + ' (' + T[0] + '°). α ist ' + a + '° groß. Wie groß ist β?',
      lines: [L(I.x('β'), I.o('='), I.s(), I.u('°'))],
      answer: intAns(T[0] - a),
      hints: ['Ein ' + T[1].replace('einem ', '').replace('rechten', 'rechter').replace('gestreckten', 'gestreckter') + ' hat ' + T[0] + '°.',
        'Rechne ' + T[0] + '° − ' + a + '°.'],
      solution: [{ text: 'β ist der Rest, der α zu ' + T[0] + '° ergänzt. Also rechnest du ' + T[0] + '° minus α:', lines: [L(I.x('β'), I.o('='), I.n(T[0]), I.u('°'), I.o('−'), I.n(a), I.u('°'), I.o('='), I.n(T[0] - a), I.u('°'))] }],
      params: { total: T[0], a: a }
    };
  } });

  add({ grade: 5, ch: 'GG', sub: 3, name: 'Winkel an der Uhr', gen: function (r) {
    var res, text, line, hints, how;
    if (r.bool()) {
      var m = 5 * r.int(1, 11); res = 6 * m;
      text = 'Um welchen Winkel dreht sich der Minutenzeiger einer Uhr in ' + m + ' Minuten?';
      line = L(I.n(m), I.o('·'), I.n(6), I.u('°'), I.o('='), I.n(res), I.u('°'));
      how = 'Der Minutenzeiger dreht sich in 60 Minuten um 360°, in einer Minute also um 6°:';
      hints = ['In 60 Minuten dreht sich der Minutenzeiger einmal ganz herum, also um 360°.', 'In einer Minute sind das 360° : 60 = 6°.'];
    } else {
      var h = r.int(1, 11); res = 30 * h;
      text = 'Um welchen Winkel dreht sich der Stundenzeiger einer Uhr in ' + h + (h === 1 ? ' Stunde' : ' Stunden') + '?';
      line = L(I.n(h), I.o('·'), I.n(30), I.u('°'), I.o('='), I.n(res), I.u('°'));
      how = 'Der Stundenzeiger dreht sich in 12 Stunden um 360°, in einer Stunde also um 30°:';
      hints = ['In 12 Stunden dreht sich der Stundenzeiger einmal ganz herum, also um 360°.', 'In einer Stunde sind das 360° : 12 = 30°.'];
    }
    return { text: text, lines: [L(I.s(), I.u('°'))], answer: intAns(res), hints: hints, solution: [{ text: how, lines: [line] }], params: {} };
  } });

  /* ================= Größen, Flächen und Körper ================= */
  MU.addChapter(5, 'GF', 'Größen, Flächen und Körper');
  // Einheitenketten: [Einheit, Faktor zur nächstgrößeren]
  var CHAINS = {
    len: [['mm', 10], ['cm', 10], ['dm', 10], ['m', 1000], ['km', 0]],
    mass: [['g', 1000], ['kg', 1000], ['t', 0]],
    time: [['s', 60], ['min', 60], ['h', 24], ['d', 0]],
    area: [['mm²', 100], ['cm²', 100], ['dm²', 100], ['m²', 100], ['a', 100], ['ha', 0]]
  };
  MU.CHAINS = CHAINS;
  function convTask(r, chain, maxSteps) {
    var i = r.int(0, chain.length - 2), steps = r.int(1, Math.min(maxSteps, chain.length - 1 - i)), j = i + steps;
    var f = 1; for (var k = i; k < j; k++) f *= chain[k][1];
    var bigToSmall = r.bool(), from, to, v, res;
    if (bigToSmall) { v = r.int(2, 99); if (f >= 1000 && r.bool()) v = r.int(2, 20); res = v * f; from = chain[j][0]; to = chain[i][0]; }
    else { res = r.int(2, 99); v = res * f; from = chain[i][0]; to = chain[j][0]; }
    return { v: v, res: res, from: from, to: to, f: f, bigToSmall: bigToSmall };
  }
  function convHint(c) {
    return c.bigToSmall ? 'Von der größeren zur kleineren Einheit wird die Zahl größer: Rechne mal ' + fi(c.f) + '.' : 'Von der kleineren zur größeren Einheit wird die Zahl kleiner: Rechne geteilt durch ' + fi(c.f) + '.';
  }
  function convFactors(chain, from, to) {
    var names = chain.map(function (x) { return x[0]; }), a = names.indexOf(from), b = names.indexOf(to), lo = Math.min(a, b), hi = Math.max(a, b), parts = [];
    for (var k = lo; k < hi; k++) parts.push('1 ' + chain[k + 1][0] + ' = ' + fi(chain[k][1]) + ' ' + chain[k][0]);
    return parts.join(', ');
  }
  function addConv(sub, name, kinds) {
    add({ grade: 5, ch: 'GF', sub: sub, name: name, gen: function (r) {
      var key = r.pick(kinds), chain = CHAINS[key], c = convTask(r, chain, key === 'area' ? 2 : 2);
      return {
        text: 'Rechne in die angegebene Einheit um.',
        lines: [L(I.n(c.v), I.u(c.from), I.o('='), I.s(), I.u(c.to))],
        answer: intAns(c.res),
        hints: ['Umrechnung: ' + convFactors(chain, c.from, c.to) + '.', convHint(c)],
        solution: [{ text: 'Umrechnungszahl ' + fi(c.f) + ':', lines: [L(I.n(c.v), I.u(c.from), I.o('='), I.n(c.res), I.u(c.to))] }],
        params: { key: key, v: c.v, from: c.from, to: c.to }
      };
    } });
  }
  addConv(1, 'Längen umrechnen', ['len']);
  addConv(2, 'Gewichte und Zeiten umrechnen', ['mass', 'time']);
  addConv(3, 'Flächeneinheiten umrechnen', ['area']);

  add({ grade: 5, ch: 'GF', sub: 4, name: 'Rechteck: Umfang und Flächeninhalt', gen: function (r) {
    var a = r.int(3, 25), b = r.int(2, 20), unit = r.pick(['cm', 'm', 'mm', 'dm']), area = r.bool();
    if (a === b) a++;
    var res = area ? a * b : 2 * (a + b);
    return {
      text: 'Ein Rechteck ist ' + a + ' ' + unit + ' lang und ' + b + ' ' + unit + ' breit. Berechne ' + (area ? 'seinen Flächeninhalt A.' : 'seinen Umfang u.'),
      lines: [L(I.x(area ? 'A' : 'u'), I.o('='), I.s(), I.u(area ? unit + '²' : unit))],
      answer: intAns(res),
      hints: [area ? 'Flächeninhalt des Rechtecks: A = Länge · Breite.' : 'Der Umfang ist die Länge des Randes: u = 2 · Länge + 2 · Breite.',
        area ? 'Die Einheit beim Flächeninhalt ist ' + unit + '².' : 'Rechne 2 · ' + a + ' ' + unit + ' + 2 · ' + b + ' ' + unit + '.'],
      solution: [{ text: area ? 'Flächeninhalt = Länge · Breite:' : 'Umfang = alle vier Seiten zusammen, also 2 · Länge + 2 · Breite:', lines: area ? [L(I.x('A'), I.o('='), I.n(a), I.u(unit), I.o('·'), I.n(b), I.u(unit), I.o('='), I.n(res), I.u(unit + '²'))] :
        [L(I.x('u'), I.o('='), I.n(2), I.o('·'), I.n(a), I.u(unit), I.o('+'), I.n(2), I.o('·'), I.n(b), I.u(unit)), L(I.o('='), I.n(res), I.u(unit))] }],
      params: { a: a, b: b, area: area }
    };
  } });

  add({ grade: 5, ch: 'GF', sub: 5, name: 'Volumen des Quaders', gen: function (r) {
    var a = r.int(2, 15), b = r.int(2, 12), c = r.int(2, 10), unit = r.pick(['cm', 'm', 'dm']);
    var res = a * b * c;
    return {
      text: 'Ein Quader ist ' + a + ' ' + unit + ' lang, ' + b + ' ' + unit + ' breit und ' + c + ' ' + unit + ' hoch. Berechne sein Volumen V.',
      lines: [L(I.x('V'), I.o('='), I.s(), I.u(unit + '³'))],
      answer: intAns(res),
      hints: ['Volumen des Quaders: V = Länge · Breite · Höhe.', 'Rechne zuerst ' + a + ' · ' + b + ' = ' + a * b + ' und nimm das Ergebnis mal ' + c + '.'],
      solution: [{ text: 'Volumen = Länge · Breite · Höhe:', lines: [L(I.x('V'), I.o('='), I.n(a), I.o('·'), I.n(b), I.o('·'), I.n(c), I.u(unit + '³'), I.o('='), I.n(res), I.u(unit + '³'))] }],
      params: { a: a, b: b, c: c }
    };
  } });

  var SHOP = [['Ein Heft', 'Hefte'], ['Ein Bleistift', 'Bleistifte'], ['Eine Brezel', 'Brezeln'], ['Ein Eis', 'Eis'], ['Ein Radiergummi', 'Radiergummis'], ['Eine Busfahrkarte', 'Busfahrkarten']];
  add({ grade: 5, ch: 'GF', sub: 6, name: 'Rechnen mit Geld', gen: function (r) {
    var item = r.pick(SHOP), cents = r.int(5, 79) * 5, k = r.int(2, 9), tot = cents * k;
    var price = F(cents, 100), total = F(tot, 100);
    return {
      text: item[0] + ' kostet ' + MU.fmtDec(price, 2) + ' €. Wie viel kosten ' + k + ' ' + item[1] + '?',
      lines: [L(I.s(), I.u('€'))],
      answer: decAns(total),
      hints: ['Rechne in Cent: ' + MU.fmtDec(price, 2) + ' € = ' + cents + ' ct.', 'Rechne ' + k + ' · ' + cents + ' ct und wandle das Ergebnis wieder in Euro um: 100 ct = 1 €.'],
      solution: [{ text: 'In Cent gerechnet: ' + k + ' · ' + cents + ' ct = ' + fi(tot) + ' ct = ' + MU.fmtDec(total, 2) + ' €.', lines: [L(I.n(k), I.o('·'), I.d(price, 2), I.u('€'), I.o('='), I.d(total, 2), I.u('€'))] }],
      params: { cents: cents, k: k }
    };
  } });
})(typeof window !== 'undefined' ? window : globalThis);
