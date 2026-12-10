/* LivraGo : section Abonnement (patron) + tarifs modifiables (administrateur) */
(function () {
  var WORKER_URL = "https://livrago-activa.alkaolimited.workers.dev";
  var tarifs = null;
  var chargeEnCours = false;
  var obs = null;

  function fcfa(n) {
    return Number(n || 0).toLocaleString("fr-FR") + " FCFA";
  }

  function dire2(m, texte, ok) {
    m.textContent = texte;
    m.style.color = ok ? "#2e7d32" : "#c62828";
  }

  function chargerTarifs(suite) {
    if (tarifs) { suite(); return; }
    if (typeof FB === "undefined" || !FB || chargeEnCours) { return; }
    chargeEnCours = true;
    FB.s.getDoc(FB.s.doc(FB.db, "settings", "tarifs")).then(function (s) {
      tarifs = s.exists() ? s.data() : {};
      chargeEnCours = false;
      suite();
    }, function () {
      chargeEnCours = false;
      tarifs = {};
      suite();
    });
  }

  function lien(texte, url, secondaire) {
    var a = document.createElement("a");
    a.textContent = texte;
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.style.cssText = "display:block;text-align:center;padding:12px;margin-top:6px;border-radius:6px;font-size:16px;text-decoration:none;box-sizing:border-box;" +
      (secondaire ? "background:#fff;color:#1e88e5;border:2px solid #1e88e5;" : "background:#1e88e5;color:#fff;");
    return a;
  }

  function champ(box, etiquette, valeur, type) {
    var l = document.createElement("div");
    l.textContent = etiquette;
    l.style.cssText = "font-size:14px;margin-top:6px;";
    box.appendChild(l);
    var i = document.createElement("input");
    i.type = type || "text";
    if (type === "number") { i.setAttribute("inputmode", "numeric"); }
    i.value = valeur === undefined || valeur === null ? "" : valeur;
    box.appendChild(i);
    return i;
  }

  function activer(inp, bouton, msg) {
    var code = inp.value.trim();
    if (!code) { dire2(msg, "Entrez votre code de licence.", false); return; }
    if (!navigator.onLine || typeof FB === "undefined" || !FB || !FB.auth.currentUser) {
      dire2(msg, "Il faut internet.", false);
      return;
    }
    bouton.disabled = true;
    dire2(msg, "Vérification...", true);
    FB.auth.currentUser.getIdToken().then(function (tok) {
      return fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code, idToken: tok })
      });
    }).then(function (r) {
      return r.json().then(function (d) { return { ok: r.ok, d: d }; }, function () { return { ok: r.ok, d: {} }; });
    }).then(function (x) {
      bouton.disabled = false;
      if (x.ok && x.d && x.d.ok) {
        dire2(msg, "Abonnement activé ! " + x.d.months + " mois ajouté(s).", true);
        setTimeout(function () { chargerProfil(); }, 1500);
      } else {
        dire2(msg, (x.d && x.d.error) || "Une erreur est survenue. Réessayez.", false);
      }
    }).catch(function () {
      bouton.disabled = false;
      dire2(msg, "Erreur de réseau. Réessayez.", false);
    });
  }

  function blocPatron(box) {
    var titre = document.createElement("div");
    titre.textContent = "Acheter ou renouveler l'abonnement";
    titre.style.cssText = "font-weight:bold;";
    box.appendChild(titre);
    var t = tarifs || {};
    var un = t.price1 && t.buy1;
    var trois = t.price3 && t.buy3;
    if (un) { box.appendChild(lien("Acheter 1 mois — " + fcfa(t.price1), t.buy1, false)); }
    if (trois) { box.appendChild(lien("Acheter 3 mois — " + fcfa(t.price3), t.buy3, true)); }
    if (!un && !trois) {
      var p = document.createElement("div");
      p.className = "pos";
      p.textContent = tarifs ? "Les tarifs seront bientôt disponibles." : "Chargement des tarifs...";
      box.appendChild(p);
    }
    var aide = document.createElement("div");
    aide.className = "pos";
    aide.textContent = "Après le paiement, vous recevez un code de licence par e-mail. Collez-le ici.";
    box.appendChild(aide);
    var inp = document.createElement("input");
    inp.placeholder = "Collez votre code de licence";
    inp.setAttribute("autocapitalize", "off");
    inp.setAttribute("autocomplete", "off");
    box.appendChild(inp);
    var b = document.createElement("button");
    b.textContent = "Activer";
    var msg = document.createElement("div");
    msg.className = "msg";
    b.onclick = function () { activer(inp, b, msg); };
    box.appendChild(b);
    box.appendChild(msg);
  }

  function blocAdmin(box) {
    var t = tarifs || {};
    var titre = document.createElement("div");
    titre.textContent = "Tarifs de l'abonnement (administrateur)";
    titre.style.cssText = "font-weight:bold;";
    box.appendChild(titre);
    var p1 = champ(box, "Prix pour 1 mois (FCFA)", t.price1, "number");
    var b1 = champ(box, "Lien d'achat Chariow — 1 mois", t.buy1, "url");
    var p3 = champ(box, "Prix pour 3 mois (FCFA)", t.price3, "number");
    var b3 = champ(box, "Lien d'achat Chariow — 3 mois", t.buy3, "url");
    var es = champ(box, "Jours d'essai gratuit", t.essai === undefined ? 7 : t.essai, "number");
    var b = document.createElement("button");
    b.textContent = "Enregistrer les tarifs";
    var msg = document.createElement("div");
    msg.className = "msg";
    b.onclick = function () {
      var data = {
        price1: Number(p1.value) || 0,
        buy1: b1.value.trim(),
        price3: Number(p3.value) || 0,
        buy3: b3.value.trim(),
        essai: Number(es.value) || 0
      };
      b.disabled = true;
      FB.s.setDoc(FB.s.doc(FB.db, "settings", "tarifs"), data, { merge: true }).then(function () {
        tarifs = data;
        essai = data.essai;
        b.disabled = false;
        dire2(msg, "Tarifs enregistrés.", true);
      }, function (err) {
        b.disabled = false;
        dire2(msg, err && err.code === "permission-denied" ? "Accès refusé. Il faut publier les règles Firebase." : "Erreur. Réessayez.", false);
      });
    };
    box.appendChild(b);
    box.appendChild(msg);
  }

  function ajuster() {
    var t = document.getElementById("tableau");
    if (!t || typeof moi === "undefined" || !moi) { return; }
    var etat = t.querySelector(".etat");
    if (etat && etat.textContent.indexOf("sera ajouté à l'étape 4") >= 0) {
      etat.textContent = "Votre essai gratuit est terminé. Choisissez une formule ci-dessous, payez, puis entrez le code reçu par e-mail.";
    }
    if (t.querySelector("#abonBox") || !etat) { return; }
    var admin = moi.email === ADMIN;
    if (!admin && moi.role !== "patron") { return; }
    var box = document.createElement("div");
    box.id = "abonBox";
    box.style.cssText = "margin-top:10px;padding-top:8px;border-top:1px solid #ddd;";
    if (!tarifs) {
      chargerTarifs(function () {
        var ancien = document.getElementById("abonBox");
        if (ancien && ancien.parentNode) { ancien.parentNode.removeChild(ancien); }
        ajuster();
      });
    }
    if (admin) { blocAdmin(box); } else { blocPatron(box); }
    t.insertBefore(box, etat.nextSibling);
  }

  function surveiller() {
    var t = document.getElementById("tableau");
    if (!t) { return; }
    obs.observe(t, { childList: true });
  }

  function demarrer() {
    obs = new MutationObserver(function () {
      obs.disconnect();
      try { ajuster(); } catch (e) { e = null; }
      surveiller();
    });
    surveiller();
    try { ajuster(); } catch (e) { e = null; }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarrer);
  } else {
    demarrer();
  }
})();



