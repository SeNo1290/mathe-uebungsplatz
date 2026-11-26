/* Mathe-Übungsplatz: Bericht als PDF. Wird vollständig im Browser erzeugt und nicht hochgeladen. */
(function () {
  'use strict';
  var MU = window.MU;
  /* Die PDF-Standardschrift kennt nur westeuropäische Zeichen */
  function pdfText(s) {
    return String(s == null ? '' : s).replace(/−/g, '-').replace(/ /g, ' ').replace(/[≈]/g, '~').replace(/\[([^\]]+)\]/g, '$1').replace(/\*\*/g, '')
      .replace(/[^\x20-\x7E\xA0-\xFF€]/g, '?');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(d) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function fmtTime(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  MU.saveReport = function (S) {
    var JS = window.jspdf && window.jspdf.jsPDF;
    if (!JS) throw new Error('Die PDF-Bibliothek wurde nicht geladen.');
    var doc = new JS({ unit: 'mm', format: 'a4' });
    var W = 210, M = 15, y = 18, ink = [29, 63, 143];
    var end = S.end || new Date(), start = S.start || end;
    var mins = Math.max(1, Math.round((end - start) / 60000));
    var n = S.log.length, ok = S.log.filter(function (e) { return e.status === 'richtig'; }).length;
    var tips = S.log.reduce(function (a, e) { return a + e.tips; }, 0);
    var chapters = S.log.map(function (e) { return 'Klasse ' + e.grade + ', ' + e.chapter; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join('; ');

    function newPageIfNeeded(h) { if (y + h > 282) { doc.addPage(); y = 18; return true; } return false; }

    doc.setTextColor(ink[0], ink[1], ink[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
    doc.text('Mathe-Übungsplatz: Übungsbericht', M, y); y += 9;
    doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    var info = [['Kürzel', S.name], ['Klasse', S.klasse], ['Datum', fmtDate(start)], ['Zeit', fmtTime(start) + ' bis ' + fmtTime(end) + ' Uhr (' + mins + ' Minuten)'], ['Kapitel', chapters]];
    info.forEach(function (r) { doc.setFont('helvetica', 'bold'); doc.text(pdfText(r[0] + ':'), M, y); doc.setFont('helvetica', 'normal'); var w = doc.splitTextToSize(pdfText(r[1]), W - 2 * M - 24); doc.text(w, M + 24, y); y += 6 * w.length; });
    y += 2;
    doc.setFillColor(232, 238, 249); doc.rect(M, y - 5, W - 2 * M, 10, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text(pdfText('Aufgaben: ' + n + '    richtig: ' + ok + (n ? ' (' + Math.round(100 * ok / n) + ' %)' : '') + '    Tipps genutzt: ' + tips), M + 3, y + 1.5);
    y += 12;

    // Tabelle
    var cols = [['Nr.', 8], ['Thema', 44], ['Ergebnis', 29], ['Tipps', 10], ['Einschätzung', 22], ['Eingabe', 21], ['Lösung', 21], ['Aufgaben-ID', 25]];
    function head() {
      doc.setFontSize(8.5); doc.setFont('helvetica', 'bold'); doc.setTextColor(90, 99, 116);
      var x = M; cols.forEach(function (c) { doc.text(pdfText(c[0]), x, y); x += c[1]; });
      y += 2; doc.setDrawColor(200, 208, 220); doc.line(M, y, W - M, y); y += 4.5;
      doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30);
    }
    head();
    S.log.forEach(function (e) {
      var cells = [String(e.nr), e.topic, MU.STATUS_TEXT[e.status], String(e.tips), e.rating || '-', e.given || '-', e.correct, e.id];
      var wrapped = cells.map(function (t, i) { return doc.splitTextToSize(pdfText(t), cols[i][1] - 2); });
      var lines = Math.max.apply(null, wrapped.map(function (w) { return w.length; }));
      var h = lines * 3.8 + (e.comment ? 0 : 0);
      var cm = e.comment ? doc.splitTextToSize(pdfText('Kommentar: ' + e.comment), W - 2 * M - 9) : [];
      if (newPageIfNeeded(h + cm.length * 3.8 + 3)) head();
      var x = M;
      wrapped.forEach(function (w, i) {
        if (i === 2) { var st = e.status; doc.setTextColor(st === 'richtig' ? 31 : st === 'falsch' ? 163 : 120, st === 'richtig' ? 122 : st === 'falsch' ? 50 : 100, st === 'richtig' ? 74 : st === 'falsch' ? 42 : 40); }
        doc.text(w, x, y); doc.setTextColor(30, 30, 30); x += cols[i][1];
      });
      y += h;
      if (cm.length) { doc.setFont('helvetica', 'italic'); doc.text(cm, M + 9, y); doc.setFont('helvetica', 'normal'); y += cm.length * 3.8; }
      doc.setDrawColor(230, 234, 240); doc.line(M, y - 2, W - M, y - 2); y += 2;
    });

    // Maschinenlesbarer Teil für die Auswertung mit KI
    var csv = ['Nr;Aufgaben-ID;Klassenstufe;Kapitel;Thema;Ergebnis;Tipps;Einschaetzung;Eingabe;Loesung;Kommentar'];
    S.log.forEach(function (e) {
      csv.push([e.nr, e.id, e.grade, e.chapter, e.topic, MU.STATUS_TEXT[e.status], e.tips, e.rating || '', e.given || '', e.correct, (e.comment || '').replace(/[;\n\r]/g, ' ')].map(pdfText).join(';'));
    });
    y += 4;
    if (newPageIfNeeded(20)) { /* neue Seite */ }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.text(pdfText('Daten für die Auswertung (Kürzel ' + S.name + ', Klasse ' + S.klasse + ', ' + fmtDate(start) + ')'), M, y); y += 5;
    doc.setFont('courier', 'normal'); doc.setFontSize(7.5); doc.setTextColor(40, 40, 40);
    csv.forEach(function (line) {
      var w = doc.splitTextToSize(line, W - 2 * M);
      if (newPageIfNeeded(w.length * 3.3)) { doc.setFont('courier', 'normal'); doc.setFontSize(7.5); }
      doc.text(w, M, y); y += w.length * 3.3;
    });

    // Fußzeile auf jeder Seite
    var pages = doc.getNumberOfPages();
    for (var p = 1; p <= pages; p++) {
      doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 128, 140);
      doc.text(pdfText('Mathe-Übungsplatz, Version ' + MU.CONFIG.version + '  ·  Seite ' + p + ' von ' + pages), M, 290);
    }
    var safe = String(S.name).replace(/[^A-Za-z0-9ÄÖÜäöüß_-]+/g, '_').slice(0, 20) || 'Bericht';
    var fileName = 'Bericht_' + safe + '_' + start.getFullYear() + '-' + pad(start.getMonth() + 1) + '-' + pad(start.getDate()) + '.pdf';
    // Eine eingebettete Umgebung (etwa die Vorschau in Claude) kann MU.saveFile bereitstellen; sonst normaler Download.
    if (typeof MU.saveFile === 'function') return MU.saveFile(fileName, doc.output('blob'));
    doc.save(fileName);
  };
})();
