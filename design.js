/* LivraGo : nouveau design vert et blanc */
(function () {
  var css = `
body{font-family:system-ui,Roboto,sans-serif;background:#f3f8f4;color:#1f2a22;padding:0 14px 30px;font-size:16px}
h1{display:flex;align-items:center;gap:10px;background:linear-gradient(135deg,#1b5e20,#2e9e44);color:#fff;margin:0 -14px 16px;padding:18px 16px;font-size:26px;border-radius:0 0 22px 22px;box-shadow:0 4px 14px rgba(27,94,32,.25)}
h1::before{content:"";width:42px;height:42px;border-radius:12px;background:#fff url(logo-vert-192.png) center/cover}
input,select{width:100%;box-sizing:border-box;padding:14px;margin-bottom:10px;font-size:16px;background:#fff;border:1.5px solid #cfe3d3;border-radius:12px;outline:0}
input:focus,select:focus{border-color:#2e7d32;box-shadow:0 0 0 3px rgba(46,125,50,.15)}
button{min-height:50px;padding:12px 16px;font-size:16px;font-weight:600;border-radius:12px;background:#2e7d32;color:#fff;border:2px solid #2e7d32}
button:active{transform:scale(.98)}
button:disabled{opacity:.5}
.vert{background:#1b5e20;border-color:#1b5e20}
.gris{background:#fff;color:#1b5e20;border-color:#2e7d32}
.rouge{background:#fff;color:#c62828;border-color:#ef9a9a}
#connexion,#roleBox,#liaisonBox,#tableau,#dashboard,#apropos,#sauvegarde,#reglage,.client{background:#fff;border:0;border-radius:18px;padding:16px;margin-bottom:14px;box-shadow:0 2px 12px rgba(20,60,30,.08)}
#connexion h2,#roleBox h2,#liaisonBox h2,#dashboard h2,#apropos h2,#apropos h3{color:#1b5e20}
#astuce,#installzone{background:#e8f5e9;border:0;border-radius:14px;padding:12px}
.code{background:#e8f5e9;border:2px dashed #2e7d32;border-radius:14px;text-align:center;padding:12px;color:#1b5e20}
.etat{color:#1b5e20}
#resume{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:none;border:0;padding:0;margin-bottom:14px}
#resume>div{background:#fff;border-radius:14px;padding:12px 6px;text-align:center;box-shadow:0 2px 12px rgba(20,60,30,.08);overflow-wrap:anywhere}
#resume b{display:block;font-size:17px;color:#1b5e20}
#resume small{display:block;font-size:12px;color:#5f6f63}
#resume>.detailmode{grid-column:1/-1;order:1;margin:0;text-align:left;padding:8px 12px}
.client{margin:12px 0 0}
.client.livre{background:#e8f5e9}
.nomclient{font-size:18px;font-weight:700;color:#1b5e20}
.boutons{gap:8px;margin-top:8px}
.boutons button{min-height:46px;font-size:14px}
#abonBox a{background:#2e7d32!important;color:#fff!important;border:2px solid #2e7d32!important;border-radius:12px!important;font-weight:600}
#resumeDb,.ligneJour{background:#f3f8f4}
#menubas{display:none;position:fixed;left:0;right:0;bottom:0;background:#fff;box-shadow:0 -2px 14px rgba(0,0,0,.12);z-index:10}
#menubas button{flex:1;background:#fff;color:#6b7b6f;border:0;border-top:4px solid transparent;border-radius:0;min-height:62px;font-size:13px}
#menubas button.actif{color:#1b5e20;border-top-color:#2e7d32;background:#f1f8f2}
body.menu{padding-bottom:90px}
body.menu #menubas{display:flex}
body.tab-clients #tableau,body.tab-clients #sauvegarde,body.tab-clients #reglage,body.tab-clients #partage,body.tab-clients #astuce{display:none!important}
body.tab-chauffeur #app,body.tab-chauffeur #partage,body.tab-chauffeur #astuce,body.tab-chauffeur #tableau>:not([data-ch]){display:none!important}
body.tab-reglages #app>:not(#sauvegarde):not(#reglage),body.tab-reglages #tableau>[data-ch]{display:none!important}
`;
  var tab = "clients";

  function id(x) { return document.getElementById(x); }

  function menu() {
    var ok = id("app").style.display !== "none";
    var c = document.body.classList;
    c.toggle("menu", ok);
    ["clients", "chauffeur", "reglages"].forEach(function (n) {
      c.toggle("tab-" + n, ok && tab === n);
      id("m-" + n).classList.toggle("actif", tab === n);
    });
  }

  function trier() {
    var chauffeur = false;
    Array.prototype.forEach.call(id("tableau").children, function (e, i) {
      var t = e.textContent;
      if (i > 0 && /^(Votre code de liaison|Votre compte est lié)/.test(t)) { chauffeur = true; }
      if (/^Se déconnecter|^Actualiser mon accès/.test(t)) { chauffeur = false; }
      var oui = chauffeur && e.id !== "abonBox" && e.id !== "syncinfo";
      if (oui) { e.setAttribute("data-ch", "1"); } else { e.removeAttribute("data-ch"); }
    });
  }

  function cases() {
    Array.prototype.forEach.call(id("resume").children, function (d) {
      if (d.className || d.querySelector("b")) { return; }
      var p = d.textContent.split(" : ");
      if (p.length < 2) { return; }
      var nom = p[0].replace("Livraisons faites", "Livraisons").replace("Argent encaissé", "Encaissé").replace("Reste à encaisser", "Reste");
      d.textContent = "";
      var b = document.createElement("b");
      b.textContent = p[1];
      var s = document.createElement("small");
      s.textContent = nom;
      d.appendChild(b);
      d.appendChild(s);
    });
  }

  function fiches() {
    Array.prototype.forEach.call(document.querySelectorAll("#liste .client"), function (c) {
      var d = c.firstElementChild;
      if (!d || d.querySelector(".nomclient")) { return; }
      var p = d.textContent.split(" | ");
      if (p.length !== 5) { return; }
      d.textContent = "";
      ["", "📍 ", "📞 ", "📦 ", "💰 "].forEach(function (icone, i) {
        var l = document.createElement("div");
        if (i === 0) { l.className = "nomclient"; }
        l.textContent = icone + p[i];
        d.appendChild(l);
      });
    });
  }

  function suivre(cible, action, options) {
    new MutationObserver(action).observe(id(cible), options || { childList: true });
    action();
  }

  function demarrer() {
    var s = document.createElement("style");
    s.textContent = css;
    document.head.appendChild(s);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) { m.content = "#1b5e20"; }

    var barre = document.createElement("nav");
    barre.id = "menubas";
    [["clients", "👥", "Clients"], ["chauffeur", "🚚", "Chauffeur"], ["reglages", "⚙️", "Réglages"]].forEach(function (x) {
      var b = document.createElement("button");
      b.id = "m-" + x[0];
      b.innerHTML = x[1] + "<br>" + x[2];
      b.onclick = function () { tab = x[0]; menu(); window.scrollTo(0, 0); };
      barre.appendChild(b);
    });
    document.body.appendChild(barre);

    suivre("app", menu, { attributes: true, attributeFilter: ["style"] });
    suivre("tableau", trier);
    suivre("resume", cases);
    suivre("liste", fiches);
  }

  if (document.readyState === "complete") { demarrer(); }
  else { document.addEventListener("DOMContentLoaded", demarrer); }
})();
