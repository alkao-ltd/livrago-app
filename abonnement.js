/* LivraGo : abonnement (patron), tarifs et activation des clients (administrateur) */
(function () {
  var DELAI = "24 heures";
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
    a.href = String(url).replace(/[.\s]+$/, "");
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

  /* Message affiché au client après « Acheter » ou « J'ai payé » */
  function cleAttente() { return "livrago_attente_" + moi.uid; }

  function enAttente() {
    try {
      var o = JSON.parse(localStorage.getItem(cleAttente()));
      return !!o && Date.now() - o.t < 86400000 && o.p === (moi.payeFin || 0);
    } catch (e) {
      return false;
    }
  }

  function noterAttente(msg) {
    try {
      localStorage.setItem(cleAttente(), JSON.stringify({ t: Date.now(), p: moi.payeFin || 0 }));
    } catch (e) {
      e = null;
    }
    montrerAttente(msg);
  }

  function montrerAttente(msg) {
    msg.textContent = "Merci ! Dès que votre paiement est reçu, nous activons votre accès. Nous vous répondrons dans les " + DELAI + ". Vous pouvez fermer l'application et revenir plus tard.";
    msg.style.cssText = "margin-top:10px;padding:12px;border-radius:12px;background:#eceefc;color:#14237a;font-weight:600;";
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
      return;
    }
    var aide = document.createElement("div");
    aide.className = "pos";
    aide.textContent = "Important : payez avec le même e-mail que votre compte LivraGo (" + moi.email + "). Votre accès est activé sous " + DELAI + ". Touchez ensuite « Actualiser mon accès ».";
    box.appendChild(aide);
    var msg = document.createElement("div");
    var paye = document.createElement("button");
    paye.textContent = "✅ J'ai payé";
    paye.onclick = function () { noterAttente(msg); };
    box.appendChild(paye);
    box.appendChild(msg);
    Array.prototype.forEach.call(box.querySelectorAll("a"), function (a) {
      a.addEventListener("click", function () { noterAttente(msg); });
    });
    if (enAttente()) { montrerAttente(msg); }
  }

  function activerClient(inp, mois, boutons, msg) {
    var email = inp.value.trim().toLowerCase();
    if (!email) { dire2(msg, "Écrivez l'e-mail du client.", false); return; }
    if (!navigator.onLine || typeof FB === "undefined" || !FB) { dire2(msg, "Il faut internet.", false); return; }
    if (!confirm("Activer " + mois + " mois pour " + email + " ?")) { return; }
    function bloquer(v) { boutons.forEach(function (b) { b.disabled = v; }); }
    bloquer(true);
    dire2(msg, "Activation...", true);
    var s = FB.s;
    s.getDocs(s.query(s.collection(FB.db, "users"), s.where("email", "==", email))).then(function (res) {
      var uid = null;
      res.forEach(function (d) { if (d.data().role === "patron") { uid = d.id; } });
      if (!uid) { throw new Error("introuvable"); }
      var ref = s.doc(FB.db, "abonnements", uid);
      return s.runTransaction(FB.db, function (tr) {
        return tr.get(ref).then(function (a) {
          var actuel = a.exists() ? Number(a.data().expireLe) || 0 : 0;
          var d = new Date(Math.max(Date.now(), actuel));
          d.setMonth(d.getMonth() + mois);
          tr.set(ref, { expireLe: d.getTime(), formule: mois + "m" }, { merge: true });
          return d;
        });
      });
    }).then(function (fin) {
      bloquer(false);
      inp.value = "";
      dire2(msg, "Activé pour " + email + " jusqu'au " + fin.toLocaleDateString("fr-FR") + ".", true);
    }).catch(function (err) {
      bloquer(false);
      var t = "Erreur. Réessayez.";
      if (err && err.message === "introuvable") { t = "Aucun compte patron avec cet e-mail."; }
      if (err && err.code === "permission-denied") { t = "Accès refusé. Il faut changer les règles Firebase."; }
      dire2(msg, t, false);
    });
  }

  function blocActivation(box) {
    var titre = document.createElement("div");
    titre.textContent = "Activer un client";
    titre.style.cssText = "font-weight:bold;margin-bottom:6px;";
    box.appendChild(titre);
    var inp = champ(box, "E-mail du client (celui de la vente Selar)", "", "email");
    inp.setAttribute("autocapitalize", "off");
    var msg = document.createElement("div");
    msg.className = "msg";
    var boutons = [1, 3].map(function (mois) {
      var b = document.createElement("button");
      b.textContent = "Activer " + mois + " mois";
      b.onclick = function () { activerClient(inp, mois, boutons, msg); };
      box.appendChild(b);
      return b;
    });
    box.appendChild(msg);
  }

  function blocAdmin(box) {
    var t = tarifs || {};
    var titre = document.createElement("div");
    titre.textContent = "Tarifs de l'abonnement (administrateur)";
    titre.style.cssText = "font-weight:bold;";
    box.appendChild(titre);
    var p1 = champ(box, "Prix pour 1 mois (FCFA)", t.price1, "number");
    var b1 = champ(box, "Lien d'achat Selar — 1 mois", t.buy1, "url");
    var p3 = champ(box, "Prix pour 3 mois (FCFA)", t.price3, "number");
    var b3 = champ(box, "Lien d'achat Selar — 3 mois", t.buy3, "url");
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
      etat.textContent = "Votre essai gratuit est terminé. Choisissez une formule ci-dessous, puis payez avec l'e-mail de votre compte.";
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
    if (admin) { blocActivation(box); blocAdmin(box); } else { blocPatron(box); }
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
