/* Gerador de Story do Instagram (1080x1920) — usado só no painel.
   Preço digitado aqui vai SOMENTE para a imagem do story (nunca para o site),
   sempre com data/hora e o aviso "Sujeitos a alteração". */
(function () {
  "use strict";
  var W = 1080, H = 1920;
  var LOJAS = {
    amazon: { nome: "Amazon", aviso: ["Como participante do Programa de Associados da Amazon,", "sou remunerado pelas compras qualificadas efetuadas."] },
    mercadolivre: { nome: "Mercado Livre", aviso: ["Link de afiliado do Mercado Livre: posso receber", "comissão pelas compras feitas pelo link."] }
  };
  var FONTE = '"Inter", "Helvetica Neue", Arial, sans-serif';
  var FONTE_NUM = '"Archivo Black", "Arial Black", Impact, sans-serif';

  function $(id) { return document.getElementById(id); }
  function z(n) { return (n < 10 ? "0" : "") + n; }
  function paraNumero(t) {
    t = String(t || "").replace(/[^\d,.]/g, "");
    if (!t) return NaN;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    else if ((t.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
    return parseFloat(t);
  }
  function fmt(n) { return n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }

  /* ---------- estilos e janela ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#story-modal{position:fixed;inset:0;z-index:9000;background:rgba(10,8,20,.7);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:20px}" +
    "#story-modal.aberto{display:flex}" +
    "#story-modal .sm-caixa{background:#fff;border-radius:20px;max-width:900px;width:100%;padding:20px;display:grid;grid-template-columns:300px 1fr;gap:20px}" +
    "#story-modal canvas{width:100%;height:auto;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.2);background:#FFD60A}" +
    "#story-modal h3{margin:0 0 4px}" +
    "#story-modal .sm-linha{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    "#story-modal .sm-aviso{background:#FFF7E0;border:1px solid #FFE39A;border-radius:12px;padding:10px 12px;font-size:.8rem;margin-top:12px}" +
    "@media(max-width:760px){#story-modal .sm-caixa{grid-template-columns:1fr}#story-modal canvas{max-width:300px;margin:auto;display:block}}";
  document.head.appendChild(css);

  var modal = document.createElement("div");
  modal.id = "story-modal";
  modal.innerHTML =
    '<div class="sm-caixa">' +
    '<div><canvas id="sm-canvas" width="' + W + '" height="' + H + '"></canvas></div>' +
    "<div>" +
    '<h3>📸 Story do Instagram</h3><div class="dica" id="sm-produto"></div>' +
    '<div class="sm-linha"><div><label>Preço agora *</label><input id="sm-preco" inputmode="decimal" placeholder="284,90"></div>' +
    '<div><label>Conferido em</label><input id="sm-quando" placeholder="09/12 às 09h01"></div></div>' +
    '<div class="dica" id="sm-origem"></div>' +
    '<label>Frase</label><input id="sm-frase" value="Corre que acaba rápido!">' +
    '<div class="botoes"><button class="btn btn-p" type="button" id="sm-baixar">⬇ Baixar imagem</button>' +
    '<button class="btn btn-sec" type="button" id="sm-compartilhar">📲 Compartilhar</button>' +
    '<button class="btn btn-sec" type="button" id="sm-link">🔗 Copiar link do sticker</button>' +
    '<button class="btn btn-sec" type="button" id="sm-fechar">Fechar</button></div>' +
    '<div class="dica" id="sm-msg"></div>' +
    '<div class="sm-aviso"><b>No Instagram:</b> publique a imagem e adicione o <b>sticker de link</b> com o link copiado. O preço fica só na imagem (com data e hora), nunca no site.</div>' +
    "</div></div>";
  document.body.appendChild(modal);

  var atual = null, foto = null, fotoUrl = "";

  function carregarFoto(url) {
    if (!url) return Promise.resolve(null);
    if (url === fotoUrl && foto) return Promise.resolve(foto);
    return new Promise(function (ok) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { foto = img; fotoUrl = url; ok(img); };
      img.onerror = function () { ok(null); };
      img.src = "/api/imagem?url=" + encodeURIComponent(url);
    });
  }

  function fontesProntas() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load("800 60px Inter"), document.fonts.load("600 30px Inter"),
      document.fonts.load("400 100px 'Archivo Black'")
    ]).catch(function () {});
  }

  function redondo(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function quebrar(c, texto, larg) {
    var pal = String(texto).split(/\s+/), linhas = [], l = "";
    pal.forEach(function (p) { var t = l ? l + " " + p : p; if (c.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; });
    if (l) linhas.push(l);
    return linhas;
  }

  function desenhar() {
    if (!atual) return;
    var c = $("sm-canvas").getContext("2d"), loja = LOJAS[atual.loja] || LOJAS.amazon;
    // fundo amarelo com raios
    c.fillStyle = "#FFD60A"; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 760); c.fillStyle = "#FFE45C";
    for (var i = 0; i < 24; i += 2) {
      var a1 = i * Math.PI / 12, a2 = (i + 1) * Math.PI / 12;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a1) * 2400, Math.sin(a1) * 2400); c.lineTo(Math.cos(a2) * 2400, Math.sin(a2) * 2400); c.closePath(); c.fill();
    }
    c.restore();
    c.textAlign = "center"; c.textBaseline = "alphabetic";

    // @ do Instagram
    c.font = "800 46px " + FONTE;
    var arroba = "@superrpromosbr", wa = c.measureText(arroba).width + 80;
    c.fillStyle = "#16131F"; redondo(c, W / 2 - wa / 2, 226, wa, 76, 38); c.fill();
    c.fillStyle = "#FFD60A"; c.fillText(arroba, W / 2, 280);

    // aviso de afiliado da loja
    c.fillStyle = "#2A2418"; c.font = "500 27px " + FONTE;
    c.fillText(loja.aviso[0], W / 2, 342); c.fillText(loja.aviso[1], W / 2, 376);

    // cartão branco com a foto
    c.save(); c.shadowColor = "rgba(0,0,0,.12)"; c.shadowBlur = 30; c.shadowOffsetY = 10;
    c.fillStyle = "#fff"; redondo(c, 100, 404, 880, 492, 44); c.fill(); c.restore();
    if (foto) {
      var bx = 150, by = 470, bw = 780, bh = 390, s = Math.min(bw / foto.width, bh / foto.height);
      var fw = foto.width * s, fh = foto.height * s;
      c.drawImage(foto, bx + (bw - fw) / 2, by + (bh - fh) / 2, fw, fh);
    } else { c.font = "140px " + FONTE; c.fillStyle = "#999"; c.fillText("🛍️", W / 2, 700); }
    // selo com o nome da loja
    c.font = "800 30px " + FONTE; var wl = c.measureText(loja.nome).width + 44;
    c.fillStyle = "#16131F"; redondo(c, 130, 430, wl, 52, 26); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(loja.nome, 152, 466); c.textAlign = "center";

    // "De" e % de desconto: SÓ quando vêm da API da Amazon (e o preço não foi alterado à mão)
    var preco = paraNumero($("sm-preco").value), api = atual.api;
    var usarApi = api && api.preco && Math.abs(paraNumero(api.preco) - preco) < 0.005;
    var de = usarApi ? paraNumero(api.precoAntigo) : NaN;
    var temDe = !isNaN(de) && !isNaN(preco) && de > preco;

    // selo de desconto (só com preço "De")
    if (temDe) {
      var pct = (usarApi && api.desconto) ? Math.round(api.desconto) : Math.round((1 - preco / de) * 100);
      c.save(); c.translate(915, 790); c.rotate(-0.12); c.fillStyle = "#16131F"; c.beginPath();
      for (var k = 0; k < 28; k++) { var r = k % 2 ? 112 : 132, ang = k * Math.PI / 14; c[k ? "lineTo" : "moveTo"](Math.cos(ang) * r, Math.sin(ang) * r); }
      c.closePath(); c.fill();
      c.fillStyle = "#FFD60A"; c.font = (pct >= 10 ? "70px " : "80px ") + FONTE_NUM; c.fillText("-" + pct + "%", 0, 12);
      c.font = "800 34px " + FONTE; c.fillText("OFF", 0, 62); c.restore();
    }

    // título
    c.fillStyle = "#16131F";
    var tam = 52, linhas;
    do { c.font = "800 " + tam + "px " + FONTE; linhas = quebrar(c, atual.titulo, 900); tam -= 2; } while (linhas.length > 3 && tam > 34);
    if (linhas.length > 3) { linhas = linhas.slice(0, 3); linhas[2] = linhas[2].replace(/\s*\S*$/, "") + "…"; }
    var y = 975, lh = tam + 14;
    linhas.forEach(function (l) { c.fillText(l, W / 2, y); y += lh; });

    // preço "De"
    var yCaixa = Math.max(1155, y + (temDe ? 70 : 10));
    if (temDe) {
      c.font = "800 56px " + FONTE; c.fillStyle = "#2A2418";
      var tDe = "De R$ " + fmt(de), wd = c.measureText(tDe).width, yd = yCaixa - 46;
      c.fillText(tDe, W / 2, yd);
      c.fillRect(W / 2 - wd / 2 - 8, yd - 20, wd + 16, 6);
    }

    // caixa vermelha do preço
    c.fillStyle = "#E3161E"; redondo(c, 80, yCaixa, 920, 250, 44); c.fill();
    if (!isNaN(preco)) {
      var partes = fmt(preco).split(","), inteiro = partes[0], cent = "," + partes[1];
      c.font = "200px " + FONTE_NUM; var wi = c.measureText(inteiro).width;
      c.font = "86px " + FONTE_NUM; var wc = c.measureText(cent).width;
      c.font = "800 44px " + FONTE; var wr = c.measureText("POR*").width;
      var total = wr + 24 + wi + wc, x0 = W / 2 - total / 2;
      c.fillStyle = "#fff"; c.textAlign = "left";
      c.fillText("POR*", x0, yCaixa + 78); c.font = "800 42px " + FONTE; c.fillText("R$", x0 + wr - c.measureText("R$").width, yCaixa + 192);
      c.font = "200px " + FONTE_NUM; c.fillText(inteiro, x0 + wr + 24, yCaixa + 212);
      c.font = "86px " + FONTE_NUM; c.fillText(cent, x0 + wr + 24 + wi, yCaixa + 112);
      c.textAlign = "center";
    } else { c.fillStyle = "#fff"; c.font = "800 50px " + FONTE; c.fillText("Digite o preço", W / 2, yCaixa + 145); }

    // condição de pagamento: só se a API informar (hoje a API da Amazon não informa)
    var forma = usarApi && api.condicao ? String(api.condicao).toUpperCase() : "", yFim = yCaixa + 250;
    if (forma) {
      c.font = "800 34px " + FONTE; var wf = c.measureText(forma).width + 64;
      c.fillStyle = "#16131F"; redondo(c, W / 2 - wf / 2, yFim - 28, wf, 58, 29); c.fill();
      c.fillStyle = "#FFD60A"; c.fillText(forma, W / 2, yFim + 13);
      yFim += 30;
    }

    // data/hora do preço + frase + chamada
    c.fillStyle = "#2A2418"; c.font = "600 29px " + FONTE;
    c.fillText("*Preço e disponibilidade de " + ($("sm-quando").value || "") + ". Sujeitos a alteração.", W / 2, yFim + 62);
    c.fillStyle = "#16131F"; c.font = "800 44px " + FONTE;
    if ($("sm-frase").value.trim()) c.fillText($("sm-frase").value.trim(), W / 2, yFim + 140);
    c.font = "900 36px " + FONTE;
    if ("letterSpacing" in c) { c.letterSpacing = "10px"; c.fillText("TOQUE NO LINK ↓", W / 2 + 5, yFim + 222); c.letterSpacing = "0px"; }
    else c.fillText("T O Q U E   N O   L I N K  ↓", W / 2, yFim + 222);
  }

  function nomeArquivo() { return "story-" + (atual.id || "oferta") + ".png"; }
  function gerarBlob() { return new Promise(function (ok) { $("sm-canvas").toBlob(ok, "image/png"); }); }

  $("sm-baixar").onclick = function () {
    if (!validar()) return;
    gerarBlob().then(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nomeArquivo();
      document.body.appendChild(a); a.click(); a.remove();
    });
  };
  $("sm-compartilhar").onclick = function () {
    if (!validar()) return;
    gerarBlob().then(function (b) {
      var arq = new File([b], nomeArquivo(), { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) navigator.share({ files: [arq] }).catch(function () {});
      else { $("sm-msg").textContent = "Este aparelho não compartilha direto. Use “Baixar imagem”."; $("sm-baixar").click(); }
    });
  };
  $("sm-link").onclick = function () {
    var l = atual.link;
    if (navigator.clipboard) navigator.clipboard.writeText(l).then(function () { $("sm-msg").textContent = "Link copiado: " + l; }, function () { prompt("Copie:", l); });
    else prompt("Copie:", l);
  };
  $("sm-fechar").onclick = function () { modal.classList.remove("aberto"); };
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("aberto"); });
  ["sm-preco", "sm-quando", "sm-frase"].forEach(function (id) { $(id).addEventListener("input", desenhar); $(id).addEventListener("change", desenhar); });

  function validar() {
    if (isNaN(paraNumero($("sm-preco").value))) { $("sm-msg").innerHTML = '<span class="alerta">Digite o preço que está na loja agora.</span>'; $("sm-preco").focus(); return false; }
    if (!$("sm-quando").value.trim()) { $("sm-msg").innerHTML = '<span class="alerta">Preencha a data e hora em que conferiu o preço.</span>'; return false; }
    return true;
  }

  /* p = oferta do painel; extra = { loja, link } */
  window.StoryGen = {
    abrir: function (p, extra) {
      var d = new Date();
      atual = { id: p.id, titulo: p.titulo || "", loja: (extra && extra.loja) || "amazon", link: (extra && extra.link) || "", api: null };
      $("sm-produto").textContent = p.titulo + " · " + (LOJAS[atual.loja] || LOJAS.amazon).nome;
      $("sm-preco").value = p.preco ? String(p.preco).replace(/[^\d,.]/g, "") : "";
      $("sm-origem").textContent = "Digite o preço que aparece na loja agora.";
      $("sm-quando").value = z(d.getDate()) + "/" + z(d.getMonth() + 1) + " às " + z(d.getHours()) + "h" + z(d.getMinutes());
      $("sm-msg").textContent = "";
      modal.classList.add("aberto"); modal.scrollTop = 0;
      desenhar();
      // Amazon com API liberada: preço, "De" e % vêm sozinhos
      if (atual.loja === "amazon" && p.asin) {
        var este = atual;
        fetch("/api/produtos?asins=" + encodeURIComponent(p.asin)).then(function (r) { return r.json(); }).then(function (j) {
          var it = j && j.itens && j.itens[0];
          if (este !== atual || !it || !it.preco) return;
          atual.api = { preco: it.preco, precoAntigo: it.precoAntigo, desconto: it.desconto, condicao: it.condicao };
          $("sm-preco").value = String(it.preco).replace(/[^\d,.]/g, "");
          var dt = j.atualizadoEm ? new Date(j.atualizadoEm) : new Date();
          $("sm-quando").value = z(dt.getDate()) + "/" + z(dt.getMonth() + 1) + " às " + z(dt.getHours()) + "h" + z(dt.getMinutes());
          $("sm-origem").textContent = "✓ Preço" + (it.precoAntigo ? ", preço “De” e desconto" : "") + " vieram da API da Amazon.";
          if (it.imagem && !foto) carregarFoto(it.imagem).then(desenhar);
          desenhar();
        }).catch(function () {});
      }
      Promise.all([fontesProntas(), carregarFoto(p.imagem)]).then(function (r) {
        if (!r[1]) { foto = null; fotoUrl = ""; if (p.imagem) $("sm-msg").textContent = "Não consegui carregar a foto do produto."; }
        desenhar();
      });
      setTimeout(function () { $("sm-preco").focus(); }, 100);
    }
  };
})();
