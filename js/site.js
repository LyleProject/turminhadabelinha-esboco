/* Petshop Turminha da Belinha — comportamento da página (sem dependências) */
(function () {
  "use strict";
  var raiz = document.documentElement;
  var poucoMovimento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ano do rodapé ---------- */
  var ano = document.querySelector("[data-ano]");
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Animações ao rolar ---------- */
  var revelar = [].slice.call(document.querySelectorAll("[data-rev]"));
  if (poucoMovimento || !("IntersectionObserver" in window)) {
    revelar.forEach(function (el) { el.classList.add("visivel"); });
  } else {
    var obs = new IntersectionObserver(function (itens) {
      itens.forEach(function (item) {
        if (!item.isIntersecting) return;
        var el = item.target, irmaos = el.parentNode ? [].slice.call(el.parentNode.children).filter(function (f) { return f.hasAttribute("data-rev"); }) : [];
        var pos = irmaos.indexOf(el);
        el.style.setProperty("--atraso", Math.min(Math.max(pos, 0), 5) * 70 + "ms");
        el.classList.add("visivel");
        obs.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revelar.forEach(function (el) { obs.observe(el); });
  }

  /* ---------- Carrosséis ---------- */
  [].slice.call(document.querySelectorAll("[data-carrossel]")).forEach(function (car) {
    var trilho = car.querySelector(".carrossel__trilho");
    var itens = [].slice.call(trilho.children);
    var caixaPontos = car.querySelector("[data-pontos]");
    var ant = car.querySelector("[data-ant]"), prox = car.querySelector("[data-prox]");
    var atual = 0, marcado = 0;

    var pontos = itens.map(function (item, i) {
      item.setAttribute("role", "group");
      item.setAttribute("aria-roledescription", "slide");
      item.setAttribute("aria-label", (i + 1) + " de " + itens.length);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "carrossel__ponto";
      b.setAttribute("aria-label", "Ir para o item " + (i + 1) + " de " + itens.length);
      b.addEventListener("click", function () { ir(i); });
      caixaPontos.appendChild(b);
      return b;
    });

    function centro(el) { return el.offsetLeft - trilho.offsetLeft + el.offsetWidth / 2; }
    function marcar(i) {
      atual = i;
      pontos.forEach(function (p, n) { if (n === atual) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current"); });
      ant.disabled = atual === 0;
      prox.disabled = atual === itens.length - 1;
    }
    function ir(i) {
      i = Math.max(0, Math.min(itens.length - 1, i));
      marcar(i);
      trilho.scrollTo({ left: centro(itens[i]) - trilho.clientWidth / 2, behavior: poucoMovimento ? "auto" : "smooth" });
    }
    function atualizar() {
      var meio = trilho.scrollLeft + trilho.clientWidth / 2, melhor = 0, menor = Infinity;
      itens.forEach(function (item, i) { var d = Math.abs(centro(item) - meio); if (d < menor) { menor = d; melhor = i; } });
      if (trilho.scrollLeft <= 2) melhor = 0;
      if (trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 2) melhor = itens.length - 1;
      marcar(melhor);
    }
    trilho.addEventListener("scroll", function () { clearTimeout(marcado); marcado = setTimeout(atualizar, 90); }, { passive: true });
    window.addEventListener("resize", atualizar);
    ant.addEventListener("click", function () { ir(atual - 1); });
    prox.addEventListener("click", function () { ir(atual + 1); });
    trilho.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); ir(atual + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); ir(atual - 1); }
    });
    atualizar();
  });

  /* ---------- Céu do topo: neve (Natal) e fogos dourados (Ano Novo) ---------- */
  var tela = document.querySelector(".hero__ceu");
  var hero = document.querySelector(".hero");
  var ceu = (function () {
    if (!tela || !tela.getContext) return { trocar: function () {} };
    var ctx = tela.getContext("2d"), L = 0, A = 0, dpr = 1, modo = "normal", visivel = true, rodando = false, quadro = 0, ultimo = 0;
    var flocos = [], fogos = [], confetes = [], proximoFogo = 0;
    var selo = document.createElement("canvas"); // floco macio pré-desenhado
    selo.width = selo.height = 64;
    (function () {
      var c = selo.getContext("2d"), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    })();
    var OURO = ["#FFF3C4", "#F6DC84", "#F0C651", "#FFFFFF", "#FFD98A"];

    function medir() {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      L = Math.max(1, Math.round(r.width)); A = Math.max(1, Math.round(r.height));
      tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function novoFloco(noTopo) {
      var z = Math.random(); // profundidade: 0 longe, 1 perto
      var grande = Math.random() < 0.07;
      return {
        x: Math.random() * L, y: noTopo ? -12 : Math.random() * A,
        r: grande ? 7 + Math.random() * 6 : 1.4 + z * 3.4,
        vy: grande ? 46 + Math.random() * 20 : 16 + z * 44,
        amp: 8 + Math.random() * 22, fase: Math.random() * 6.28, vf: 0.5 + Math.random() * 0.9,
        a: grande ? 0.2 + Math.random() * 0.14 : 0.55 + z * 0.4
      };
    }
    function semear() {
      flocos = []; fogos = []; confetes = [];
      if (modo === "natal") {
        var n = Math.max(46, Math.min(170, Math.round(L * A / 5200)));
        for (var i = 0; i < n; i++) flocos.push(novoFloco(false));
      } else if (modo === "ano-novo") {
        var m = Math.max(22, Math.min(80, Math.round(L / 14)));
        for (var j = 0; j < m; j++) confetes.push(novoConfete(false));
        proximoFogo = 0.3;
      }
    }
    function novoConfete(noTopo) {
      return {
        x: Math.random() * L, y: noTopo ? -10 : Math.random() * A, w: 4 + Math.random() * 5, h: 2 + Math.random() * 3,
        vy: 22 + Math.random() * 38, vx: -10 + Math.random() * 20, rot: Math.random() * 6.28, vr: -3 + Math.random() * 6,
        cor: OURO[(Math.random() * OURO.length) | 0], fase: Math.random() * 6.28, a: 0.65 + Math.random() * 0.35
      };
    }
    function estourar() {
      var cx = L * (0.1 + Math.random() * 0.8), cy = A * (0.1 + Math.random() * 0.34);
      var n = L < 600 ? 34 : 52, forca = (L < 600 ? 80 : 120) + Math.random() * 60, cor = OURO[(Math.random() * 3) | 0];
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * 6.283 + Math.random() * 0.12, v = forca * (0.55 + Math.random() * 0.5);
        fogos.push({ x: cx, y: cy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vida: 0, dur: 1.1 + Math.random() * 0.7, cor: Math.random() < 0.25 ? "#FFFFFF" : cor });
      }
    }
    function desenhar(dt, t) {
      ctx.clearRect(0, 0, L, A);
      var i, f;
      if (modo === "natal") {
        for (i = 0; i < flocos.length; i++) {
          f = flocos[i];
          f.y += f.vy * dt; f.fase += f.vf * dt;
          var x = f.x + Math.sin(f.fase) * f.amp + Math.sin(t * 0.25) * 14;
          if (f.y - f.r > A) { flocos[i] = novoFloco(true); continue; }
          ctx.globalAlpha = f.a;
          ctx.drawImage(selo, x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        }
        ctx.globalAlpha = 1;
      } else if (modo === "ano-novo") {
        proximoFogo -= dt;
        if (proximoFogo <= 0) { estourar(); proximoFogo = 1.3 + Math.random() * 1.5; }
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (i = fogos.length - 1; i >= 0; i--) {
          f = fogos[i];
          f.vida += dt;
          if (f.vida >= f.dur) { fogos.splice(i, 1); continue; }
          f.vx *= 0.975; f.vy = f.vy * 0.975 + 46 * dt;
          f.x += f.vx * dt; f.y += f.vy * dt;
          var k = 1 - f.vida / f.dur;
          ctx.globalAlpha = Math.min(1, k * 1.4);
          ctx.strokeStyle = f.cor; ctx.lineWidth = 1 + k * 1.6;
          ctx.beginPath(); ctx.moveTo(f.x - f.vx * 0.07, f.y - f.vy * 0.07); ctx.lineTo(f.x, f.y); ctx.stroke();
          if (k < 0.45 && Math.random() < 0.3) { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(f.x - 1, f.y - 1, 2, 2); }
        }
        ctx.globalCompositeOperation = "source-over";
        for (i = 0; i < confetes.length; i++) {
          f = confetes[i];
          f.y += f.vy * dt; f.x += (f.vx + Math.sin(f.fase + t) * 12) * dt; f.rot += f.vr * dt;
          if (f.y > A + 12) { confetes[i] = novoConfete(true); continue; }
          ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
          ctx.globalAlpha = f.a * (0.55 + 0.45 * Math.abs(Math.cos(f.rot * 1.7)));
          ctx.fillStyle = f.cor; ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    }
    function passo(agora) {
      if (!rodando) return;
      var dt = Math.min(0.05, (agora - ultimo) / 1000 || 0.016); ultimo = agora;
      desenhar(dt, agora / 1000);
      quadro = requestAnimationFrame(passo);
    }
    function ligar() {
      var deve = modo !== "normal" && visivel && !document.hidden && !poucoMovimento;
      if (deve && !rodando) { rodando = true; ultimo = performance.now(); quadro = requestAnimationFrame(passo); }
      else if (!deve && rodando) { rodando = false; cancelAnimationFrame(quadro); }
    }
    function trocar(novo) {
      modo = novo;
      rodando = false; cancelAnimationFrame(quadro);
      if (modo === "normal") { ctx.clearRect(0, 0, L, A); return; }
      medir(); semear();
      if (poucoMovimento) { desenhar(0, 0); return; } // cena parada, sem animação
      ligar();
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visivel = e[0].isIntersecting; ligar(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener("visibilitychange", ligar);
    var espera;
    window.addEventListener("resize", function () {
      clearTimeout(espera);
      espera = setTimeout(function () { if (modo === "normal") return; var l = L; medir(); if (Math.abs(l - L) > 40) semear(); if (poucoMovimento) desenhar(0, 0); }, 180);
    });
    return { trocar: trocar };
  })();

  /* ---------- Versões de época + seletor "Prévia" ---------- */
  var previa = document.querySelector("[data-previa]");
  var metaCor = document.querySelector('meta[name="theme-color"]');
  var CORES = { natal: "#B91C2B", "ano-novo": "#0B1A44", normal: "#7FD8F0" };
  function aplicarTema(tema, mexerNaUrl) {
    raiz.setAttribute("data-tema", tema);
    if (metaCor) metaCor.setAttribute("content", CORES[tema] || CORES.normal);
    if (previa) {
      [].slice.call(previa.querySelectorAll("[data-tema-alvo]")).forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-tema-alvo") === tema ? "true" : "false");
      });
    }
    if (mexerNaUrl && window.history && history.replaceState) {
      try { var u = new URL(location.href); u.searchParams.set("tema", tema); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) {}
    }
    // espera o layout da nova versão antes de medir o céu
    requestAnimationFrame(function () { ceu.trocar(tema); });
  }
  if (previa) {
    var botao = previa.querySelector(".previa__botao"), opcoes = previa.querySelector(".previa__opcoes");
    function abrir(sim) { opcoes.hidden = !sim; botao.setAttribute("aria-expanded", sim ? "true" : "false"); }
    botao.addEventListener("click", function () { abrir(opcoes.hidden); });
    opcoes.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-tema-alvo]") : null;
      if (!b) return;
      aplicarTema(b.getAttribute("data-tema-alvo"), true);
      abrir(false);
    });
    document.addEventListener("click", function (e) { if (!previa.contains(e.target)) abrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !opcoes.hidden) { abrir(false); botao.focus(); } });
  }
  aplicarTema(raiz.getAttribute("data-tema") || "normal", false);
})();
