// Widerspruch gegen die Reichweitenmessung (Datenschutzseite)
(function () {
  var btn = document.getElementById("optBtn"), st = document.getElementById("optState");
  if (!btn) return;
  var KEY = "parfum-no-analytics";
  function off() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  var signal = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  function show() {
    btn.textContent = off() ? "Reichweitenmessung wieder erlauben" : "Reichweitenmessung deaktivieren";
    st.textContent = off() ? "Deaktiviert – auf diesem Gerät findet keine Messung statt."
      : signal ? "Dein Browser sendet ein Do-Not-Track/GPC-Signal – es findet bereits keine Messung statt."
      : "Aktiv.";
  }
  btn.onclick = function () { try { off() ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, "1"); } catch (e) {} show(); };
  show();
})();
