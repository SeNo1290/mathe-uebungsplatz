/* Mathe-Übungsplatz: Eingaben auswerten und mit der exakten Lösung vergleichen. */
(function (root) {
  'use strict';
  var MU = root.MU;
  var F = MU.F;

  /* Ziffern aus einer Reihe von Kästchen lesen. Ergebnis: {ok, digits, msg} */
  function readDigits(cells, required) {
    cells = (cells || []).map(function (c) { return String(c || '').trim(); });
    var first = -1, last = -1;
    for (var i = 0; i < cells.length; i++) if (cells[i] !== '') { if (first < 0) first = i; last = i; }
    if (first < 0) return required ? { ok: false, empty: true } : { ok: true, digits: '' };
    var s = '';
    for (var j = first; j <= last; j++) {
      if (cells[j] === '') return { ok: false, msg: 'Zwischen deinen Ziffern ist ein Kästchen frei geblieben.' };
      if (!/^\d$/.test(cells[j])) return { ok: false, msg: 'In jedes Kästchen gehört genau eine Ziffer.' };
      s += cells[j];
    }
    if (s.length > 1 && s[0] === '0') return { ok: false, msg: 'Eine Zahl beginnt nicht mit einer Null. Lass das Kästchen leer.' };
    return { ok: true, digits: s };
  }

  /* raw: {sign:'-'|'', a:[], b:[], c:[], choice:Number} */
  MU.checkAnswer = function (spec, raw) {
    raw = raw || {};
    var neg = raw.sign === '-';
    if (spec.kind === 'choice') {
      if (raw.choice === undefined || raw.choice === null) return { status: 'leer', msg: 'Wähle eine Antwort aus.' };
      var okc = raw.choice === spec.correct;
      return { status: okc ? 'richtig' : 'falsch', given: MU.plain(spec.options[raw.choice]) };
    }
    if (spec.kind === 'int') {
      var d = readDigits(raw.a, true);
      if (d.empty) return { status: 'leer', msg: 'Trage dein Ergebnis in die Kästchen ein.' };
      if (!d.ok) return { status: 'ungueltig', msg: d.msg };
      var v = F(parseInt(d.digits, 10)); if (neg) v = v.neg();
      if (neg && v.n === 0) return { status: 'ungueltig', msg: 'Null hat kein Vorzeichen.' };
      return { status: v.eq(spec.value) ? 'richtig' : 'falsch', given: (neg ? '−' : '') + d.digits, value: v };
    }
    if (spec.kind === 'dec') {
      var ip = readDigits(raw.a, false), dp = readDigits2(raw.b);
      if (ip.ok && ip.digits === '' && dp.ok && dp.digits === '') return { status: 'leer', msg: 'Trage dein Ergebnis in die Kästchen ein.' };
      if (!ip.ok) return { status: 'ungueltig', msg: ip.msg };
      if (!dp.ok) return { status: 'ungueltig', msg: dp.msg };
      if (ip.digits === '') return { status: 'ungueltig', msg: 'Vor dem Komma fehlt eine Ziffer. Schreibe zum Beispiel 0,5 statt ,5.' };
      var str = ip.digits + (dp.digits ? ',' + dp.digits : '');
      var dv = MU.fracFromDec(str); if (neg) dv = dv.neg();
      return { status: dv.eq(spec.value) ? 'richtig' : 'falsch', given: (neg ? '−' : '') + str, value: dv };
    }
    if (spec.kind === 'frac') {
      var w = readDigits(raw.a, false), z = readDigits(raw.b, false), n = readDigits(raw.c, false);
      if (!w.ok) return { status: 'ungueltig', msg: w.msg };
      if (!z.ok) return { status: 'ungueltig', msg: z.msg };
      if (!n.ok) return { status: 'ungueltig', msg: n.msg };
      if (w.digits === '' && z.digits === '' && n.digits === '') return { status: 'leer', msg: 'Trage dein Ergebnis in die Kästchen ein.' };
      var given;
      var val;
      if (z.digits === '' && n.digits === '') {
        val = F(parseInt(w.digits, 10)); given = w.digits;
      } else {
        if (z.digits === '' || n.digits === '') return { status: 'ungueltig', msg: 'Ein Bruch braucht einen Zähler und einen Nenner.' };
        var zi = parseInt(z.digits, 10), ni = parseInt(n.digits, 10);
        if (ni === 0) return { status: 'ungueltig', msg: 'Der Nenner darf nicht 0 sein.' };
        val = F(zi, ni);
        given = z.digits + '/' + n.digits;
        if (w.digits !== '') { val = val.add(parseInt(w.digits, 10)); given = w.digits + ' ' + given; }
      }
      if (neg) { val = val.neg(); given = '−' + given; }
      if (!val.eq(spec.value)) return { status: 'falsch', given: given, value: val };
      // Wert stimmt, jetzt die Form prüfen
      if (z.digits !== '') {
        var zz = parseInt(z.digits, 10), nn = parseInt(n.digits, 10);
        if (MU.gcd(zz, nn) !== 1) return { status: 'nicht-gekuerzt', given: given, value: val, msg: 'Der Wert stimmt, aber der Bruch ist noch nicht vollständig gekürzt.' };
        if (w.digits !== '' && zz >= nn) return { status: 'falsch', given: given, value: val, form: true, msg: 'Bei einer gemischten Zahl muss der Bruchteil kleiner als 1 sein.' };
        if (spec.mode === 'improper' && w.digits !== '') return { status: 'falsch', given: given, value: val, form: true, msg: 'Gefragt war ein unechter Bruch, keine gemischte Zahl.' };
      }
      return { status: 'richtig', given: given, value: val };
    }
    throw new Error('Unbekannte Antwortart ' + spec.kind);
  };
  /* Nachkommastellen: führende Nullen sind erlaubt (0,05) */
  function readDigits2(cells) {
    cells = (cells || []).map(function (c) { return String(c || '').trim(); });
    var first = -1, last = -1;
    for (var i = 0; i < cells.length; i++) if (cells[i] !== '') { if (first < 0) first = i; last = i; }
    if (first < 0) return { ok: true, digits: '' };
    if (first > 0) return { ok: false, msg: 'Schreibe die Nachkommastellen direkt hinter das Komma.' };
    var s = '';
    for (var j = first; j <= last; j++) {
      if (cells[j] === '') return { ok: false, msg: 'Zwischen deinen Ziffern ist ein Kästchen frei geblieben.' };
      if (!/^\d$/.test(cells[j])) return { ok: false, msg: 'In jedes Kästchen gehört genau eine Ziffer.' };
      s += cells[j];
    }
    return { ok: true, digits: s };
  }

  /* Die richtige Antwort als Text */
  MU.answerText = function (spec) {
    if (spec.kind === 'choice') return MU.plain(spec.options[spec.correct]);
    var v = spec.value;
    if (spec.kind === 'int') return MU.fmtInt(v.n);
    if (spec.kind === 'dec') return MU.fmtDec(v);
    if (spec.kind === 'frac') {
      if (v.isInt()) return MU.fmtInt(v.n);
      var neg = v.n < 0, a = Math.abs(v.n);
      var s = a + '/' + v.d;
      if (spec.mode !== 'improper' && a > v.d) s += ' oder ' + Math.floor(a / v.d) + ' ' + (a % v.d) + '/' + v.d;
      return (neg ? '−' : '') + s;
    }
    return String(v);
  };
  /* Fließtext ohne Auszeichnung: [3/4] -> 3/4 */
  MU.plain = function (s) { return String(s).replace(/\[([^\]]+)\]/g, '$1').replace(/\*\*/g, ''); };
})(typeof window !== 'undefined' ? window : globalThis);
