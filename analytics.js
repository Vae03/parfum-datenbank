// Vercel Web Analytics + Speed Insights (cookielos, keine Speicherung auf dem Gerät).
// Wird NICHT geladen, wenn der Browser "Do Not Track" oder "Global Privacy Control"
// sendet oder wenn auf /datenschutz widersprochen wurde.
(function () {
  var optOut = false;
  try { optOut = localStorage.getItem("parfum-no-analytics") === "1"; } catch (e) {}
  if (optOut || navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.si = window.si || function () { (window.siq = window.siq || []).push(arguments); };
  ["/_vercel/insights/script.js", "/_vercel/speed-insights/script.js"].forEach(function (src) {
    var s = document.createElement("script"); s.src = src; s.defer = true; document.head.appendChild(s);
  });
})();
