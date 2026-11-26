/* Mathe-Übungsplatz: Einstellungen. Platzhalter werden vor dem Veröffentlichen ersetzt. */
(function (root) {
  'use strict';
  var MU = root.MU = root.MU || {};
  MU.CONFIG = {
    version: '0.6.1',
    versionDate: '26.11.2026',
    // Adresse für Rückmeldungen aus dem Lehrerbereich (Platzhalter)
    feedbackMail: 'feedback@beispiel.invalid',
    // Prüfwert des Zugangsworts für den Lehrerbereich (das Wort selbst steht bewusst nicht im Code)
    teacherHash: 'hd2a748d8'
  };
  /* Einfacher Prüfwert, damit das Zugangswort nicht im Klartext im Code steht.
     Wichtig: Das ist eine Hürde, kein echter Schutz. */
  MU.pwHash = function (s) {
    var h = 2166136261 >>> 0; s = String(s).trim();
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return 'h' + ('00000000' + h.toString(16)).slice(-8);
  };
})(typeof window !== 'undefined' ? window : globalThis);
