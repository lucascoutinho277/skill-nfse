(function () {
  "use strict";
  var C = window.CONFIG, KEY = "consentimento-cookies", VALIDADE = 180 * 864e5;
  var $ = function (s) { return document.querySelector(s); };
  var todos = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var aVenda = /^https:\/\/pay\.kiwify\.com\.br\/\w+/.test(C.linkCompra);

  todos("[data-preco]").forEach(function (e) { e.textContent = C.preco; });
  todos("[data-link]").forEach(function (a) { a.href = C[a.dataset.link]; });

  /* ---------- Botões de compra: levam a origem da visita (utm_*) até a Kiwify ---------- */
  var ORIGEM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck"];
  var visita = new URLSearchParams(location.search);

  // Sem o link da Kiwify, os botões mostram "Em breve" e não levam a lugar nenhum.
  if (!aVenda) todos("[data-comprar]").forEach(function (a) {
    a.textContent = "Em breve"; a.removeAttribute("href"); a.setAttribute("role", "link"); a.setAttribute("aria-disabled", "true");
  });

  function linkCompra() {
    var url = new URL(C.linkCompra);
    ORIGEM.forEach(function (k) { if (visita.get(k)) url.searchParams.set(k, visita.get(k)); });
    // O código do clique no anúncio só segue com o aceite dos cookies.
    if (escolha() === "aceito" && visita.get("fbclid")) url.searchParams.set("fbclid", visita.get("fbclid"));
    return url.toString();
  }
  function atualizaBotoes() {
    if (aVenda) todos("[data-comprar]").forEach(function (a) { a.href = linkCompra(); });
  }
  todos("[data-comprar]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      if (!aVenda) { ev.preventDefault(); return; }
      if (window.fbq && escolha() === "aceito") window.fbq("trackSingle", C.pixel, "AddToCart", produto);
    });
  });

  /* ---------- Cookies e pixel da Meta: nada é carregado antes do aceite ----------
     Daqui saem PageView, ViewContent e AddToCart. InitiateCheckout e Purchase vêm do
     pixel do checkout da Kiwify; enviá-los daqui contaria tudo duas vezes. */
  var produto = { content_name: "Skill de NFS-e", content_type: "product", content_ids: ["skill-nfse"],
                  value: Number(C.preco.replace(",", ".")), currency: "BRL" };
  var memoria = null, carregado = false;

  function escolha() {
    var c = memoria;
    try { c = JSON.parse(localStorage.getItem(KEY)) || memoria; } catch (e) { /* armazenamento bloqueado */ }
    return c && Date.now() - c.em < VALIDADE ? c.escolha : null;
  }
  function carregaPixel() {
    if (!aVenda || !C.pixel) return;
    if (carregado) { window.fbq("consent", "grant"); return; }
    carregado = true;
    var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    window._fbq = window._fbq || f;
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
    var s = document.createElement("script");
    s.async = true; s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
    f("set", "autoConfig", false, C.pixel);
    f("init", C.pixel);
    f("trackSingle", C.pixel, "PageView");
    f("trackSingle", C.pixel, "ViewContent", produto);
  }
  function decide(valor) {
    memoria = { v: 1, escolha: valor, em: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(memoria)); } catch (e) { /* vale só nesta visita */ }
    if (valor === "aceito") carregaPixel();
    else if (carregado) {
      window.fbq("consent", "revoke");
      ["_fbp", "_fbc"].forEach(function (n) {
        var fim = n + "=; max-age=0; path=/", partes = location.hostname.split(".");
        document.cookie = fim;
        for (var i = 0; i < partes.length - 1; i++) document.cookie = fim + "; domain=." + partes.slice(i).join(".");
      });
    }
    atualizaBotoes();
    $("#cookies").hidden = true;
    barra();
  }
  $("#aceitar").addEventListener("click", function () { decide("aceito"); });
  $("#recusar").addEventListener("click", function () { decide("recusado"); });
  $("#preferencias").addEventListener("click", function () { $("#cookies").hidden = false; barra(); $("#aceitar").focus(); });
  $("#cookies").hidden = !!escolha();
  if (escolha() === "aceito") carregaPixel();
  atualizaBotoes();

  /* ---------- Barra de compra no celular: some quando já há um botão na tela ---------- */
  var visiveis = new Set();
  function barra() { $("#barra").hidden = visiveis.size > 0 || !$("#cookies").hidden; }
  if ("IntersectionObserver" in window) {
    var olho = new IntersectionObserver(function (es) {
      es.forEach(function (e) { visiveis[e.isIntersecting ? "add" : "delete"](e.target); });
      barra();
    });
    todos("main [data-comprar]").forEach(function (a) { olho.observe(a); });
  }

  /* ---------- Demonstração ---------- */
  var v = $("#demo"), b = $("#pausa");
  function rotulo() { b.textContent = v.paused ? "Ver a demonstração" : "Pausar"; }
  b.addEventListener("click", function () { if (v.paused) v.play().catch(function () {}); else v.pause(); });
  v.addEventListener("play", rotulo);
  v.addEventListener("pause", rotulo);
  // As quatro etapas acompanham o vídeo e também levam até cada parte dele.
  var etapas = todos("[data-tempo]");
  function marca() {
    var atual = etapas.filter(function (e) { return v.currentTime >= Number(e.dataset.tempo) - 0.05; }).pop();
    etapas.forEach(function (e) {
      e.classList.toggle("atual", e === atual);
      if (e === atual) e.setAttribute("aria-current", "step"); else e.removeAttribute("aria-current");
    });
  }
  etapas.forEach(function (e) {
    e.addEventListener("click", function () { v.currentTime = Number(e.dataset.tempo); v.play().catch(function () {}); });
  });
  v.addEventListener("timeupdate", marca);
  v.addEventListener("seeked", marca);
  marca();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(rotulo);
  rotulo();
})();
