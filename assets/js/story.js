/* Gerador de Story do Instagram (1080x1920) — usado só no painel.
   Dois modelos: PROMOÇÃO (preço, preço anterior, % e pagamento) e CUPOM (código, desconto e regras).
   Cores e logo do @superrpromosbr. O preço vai SOMENTE para a imagem do story (nunca para o site),
   sempre com data/hora e o aviso "Sujeitos a alteração". */
(function () {
  "use strict";
  var W = 1080, H = 1920;
  var COR = { marinho: "#0A1F5C", azul: "#1450D2", azulClaro: "#2A6BF0", amarelo: "#FFC400", vermelho: "#E52421", verde: "#1FA84A", branco: "#FFFFFF" };
  var LOJAS = {
    amazon: { nome: "Amazon", na: "na Amazon", aviso: ["Como participante do Programa de Associados da Amazon,", "sou remunerado pelas compras qualificadas efetuadas."] },
    mercadolivre: { nome: "Mercado Livre", na: "no Mercado Livre", aviso: ["Link de afiliado do Mercado Livre: posso receber", "comissão pelas compras feitas pelo link."] },
    shopee: { nome: "Shopee", na: "na Shopee", aviso: ["Link de afiliado Shopee: posso receber", "comissão pelas compras feitas pelo link."] },
    magalu: { nome: "Magalu", na: "no Magalu", aviso: ["Sou divulgador do Parceiro Magalu: posso receber", "comissão pelas compras feitas pelo link."] }
  };
  var FONTE = '"Inter", "Helvetica Neue", Arial, sans-serif';
  var FONTE_NUM = '"Archivo Black", "Arial Black", Impact, sans-serif';

  function $(id) { return document.getElementById(id); }
  function z(n) { return (n < 10 ? "0" : "") + n; }
  function quandoTxt(d) { return z(d.getDate()) + "/" + z(d.getMonth() + 1) + " às " + z(d.getHours()) + "h" + z(d.getMinutes()); }
  function paraNumero(t) {
    t = String(t || "").replace(/[^\d,.]/g, "");
    if (!t) return NaN;
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    else if ((t.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(t)) t = t.replace(/\./g, "");
    return parseFloat(t);
  }
  function fmt(n) { return n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function soNumero(t) { return String(t || "").replace(/[^\d,.]/g, ""); }

  /* ---------- estilos e janela ---------- */
  var css = document.createElement("style");
  css.textContent =
    "#story-modal{position:fixed;inset:0;z-index:9000;background:rgba(6,14,40,.75);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:20px}" +
    "#story-modal.aberto{display:flex}" +
    "#story-modal .sm-caixa{background:#fff;border-radius:20px;max-width:900px;width:100%;padding:20px;display:grid;grid-template-columns:300px 1fr;gap:20px}" +
    "#story-modal canvas{width:100%;height:auto;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);background:" + COR.azul + "}" +
    "#story-modal h3{margin:0 0 4px}" +
    "#story-modal .sm-linha{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    "#story-modal .sm-aviso{background:#FFF7E0;border:1px solid #FFE39A;border-radius:12px;padding:10px 12px;font-size:.8rem;margin-top:12px}" +
    "#story-modal .sm-cupom,#story-modal .sm-promo{display:none}" +
    "#story-modal.m-cupom .sm-cupom,#story-modal.m-promo .sm-promo{display:block}" +
    "@media(max-width:760px){#story-modal .sm-caixa{grid-template-columns:1fr}#story-modal canvas{max-width:300px;margin:auto;display:block}}";
  document.head.appendChild(css);

  var modal = document.createElement("div");
  modal.id = "story-modal";
  modal.innerHTML =
    '<div class="sm-caixa">' +
    '<div><canvas id="sm-canvas" width="' + W + '" height="' + H + '"></canvas></div>' +
    "<div>" +
    '<h3 id="sm-titulo">📸 Story do Instagram</h3><div class="dica" id="sm-produto"></div>' +
    // promoção
    '<div class="sm-promo">' +
    '<div class="sm-linha"><div><label>Preço agora *</label><input id="sm-preco" inputmode="decimal" placeholder="284,90"></div>' +
    '<div><label>Preço anterior (“De”)</label><input id="sm-de" inputmode="decimal" placeholder="420,00"></div></div>' +
    '<label>Condição de pagamento</label><select id="sm-forma"><option value="">(não mostrar)</option><option>À VISTA NO PIX</option><option>À VISTA</option><option>NO CARTÃO</option><option>EM ATÉ 10X SEM JUROS</option><option>COM CUPOM</option></select>' +
    "</div>" +
    // cupom
    '<div class="sm-cupom">' +
    '<div class="sm-linha"><div><label>Código *</label><input id="sm-codigo"></div><div><label>Desconto *</label><input id="sm-valor" placeholder="R$ 20 OFF"></div></div>' +
    '<label>Regras</label><input id="sm-regras" placeholder="Compras acima de R$ 99 · válido até 15/12">' +
    "</div>" +
    '<div class="sm-linha"><div><label>Conferido em *</label><input id="sm-quando" placeholder="09/12 às 09h01"></div>' +
    '<div><label>Frase</label><input id="sm-frase" value="Corre que acaba rápido!"></div></div>' +
    '<div class="dica" id="sm-origem"></div>' +
    '<div class="botoes"><button class="btn btn-p" type="button" id="sm-baixar">⬇ Baixar imagem</button>' +
    '<button class="btn btn-sec" type="button" id="sm-compartilhar">📲 Compartilhar</button>' +
    '<button class="btn btn-sec" type="button" id="sm-link">🔗 Copiar link do sticker</button>' +
    '<button class="btn btn-sec" type="button" id="sm-fechar">Fechar</button></div>' +
    '<div class="dica" id="sm-msg"></div>' +
    '<div class="sm-aviso"><b>No Instagram:</b> publique a imagem e adicione o <b>sticker de link</b> com o link copiado. Use o preço e o “De” que aparecem na página da loja no momento — eles ficam só na imagem (com data e hora), nunca no site.</div>' +
    "</div></div>";
  document.body.appendChild(modal);

  var atual = null, foto = null, fotoUrl = "", logo = null;

  function carregarImg(src) {
    return new Promise(function (ok) {
      var img = new Image(); img.crossOrigin = "anonymous";
      img.onload = function () { ok(img); }; img.onerror = function () { ok(null); };
      img.src = src;
    });
  }
  function carregarFoto(url) {
    if (!url) return Promise.resolve(null);
    if (url === fotoUrl && foto) return Promise.resolve(foto);
    return carregarImg("/api/imagem?url=" + encodeURIComponent(url)).then(function (img) { if (img) { foto = img; fotoUrl = url; } return img; });
  }
  function carregarLogo() {
    if (logo) return Promise.resolve(logo);
    return carregarImg("/assets/img/logo.webp").then(function (img) { logo = img; return img; });
  }
  function fontesProntas() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load("800 60px Inter"), document.fonts.load("600 30px Inter"), document.fonts.load("900 36px Inter"),
      document.fonts.load("400 100px 'Archivo Black'")
    ]).catch(function () {});
  }

  /* ---------- utilidades de desenho ---------- */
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
  function caber(c, texto, base, larg, familia) { var t = base; do { c.font = familia(t); t -= 4; } while (c.measureText(texto).width > larg && t > 30); return t + 4; }
  function titulo(c, texto, y, max, maxLinhas, cor) {
    c.fillStyle = cor; var tam = max, linhas;
    do { c.font = "800 " + tam + "px " + FONTE; linhas = quebrar(c, texto, 920); tam -= 2; } while (linhas.length > maxLinhas && tam > 32);
    if (linhas.length > maxLinhas) { linhas = linhas.slice(0, maxLinhas); linhas[maxLinhas - 1] = linhas[maxLinhas - 1].replace(/\s*\S*$/, "") + "…"; }
    var lh = tam + 14; linhas.forEach(function (l) { c.fillText(l, W / 2, y); y += lh; });
    return y;
  }

  function gradFundo(c) {
    var g = c.createRadialGradient(W / 2, 520, 60, W / 2, 900, 1400);
    g.addColorStop(0, COR.azulClaro); g.addColorStop(0.45, COR.azul); g.addColorStop(1, COR.marinho);
    return g;
  }
  function fundo(c) {
    c.fillStyle = gradFundo(c); c.fillRect(0, 0, W, H);
    // raios suaves saindo de trás da logo
    c.save(); c.translate(W / 2, 200); c.fillStyle = "rgba(255,255,255,.055)";
    for (var i = 0; i < 32; i += 2) {
      var a1 = i * Math.PI / 16, a2 = (i + 1) * Math.PI / 16;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a1) * 2600, Math.sin(a1) * 2600); c.lineTo(Math.cos(a2) * 2600, Math.sin(a2) * 2600); c.closePath(); c.fill();
    }
    c.restore();
    // faixa verde e amarela (como a borda da logo)
    c.fillStyle = COR.amarelo; c.fillRect(0, H - 46, W, 16);
    c.fillStyle = COR.verde; c.fillRect(0, H - 30, W, 30);
  }
  function cabecalho(c, loja) {
    var r = 142, cx = W / 2, cy = 66 + r;
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 30; c.shadowOffsetY = 10;
    c.fillStyle = COR.branco; c.beginPath(); c.arc(cx, cy, r + 9, 0, Math.PI * 2); c.fill(); c.restore();
    if (logo) { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip(); c.drawImage(logo, cx - r, cy - r, r * 2, r * 2); c.restore(); }
    else { c.fillStyle = COR.marinho; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); c.fillStyle = COR.amarelo; c.font = "900 40px " + FONTE; c.fillText("SUPER PROMOS", cx, cy + 14); }
    c.fillStyle = "rgba(255,255,255,.92)"; c.font = "500 26px " + FONTE;
    c.fillText(loja.aviso[0], W / 2, 404); c.fillText(loja.aviso[1], W / 2, 436);
  }
  function cartaoFoto(c, y, h, loja) {
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 34; c.shadowOffsetY = 12;
    c.fillStyle = "#fff"; redondo(c, 100, y, 880, h, 44); c.fill(); c.restore();
    if (foto) {
      var bx = 150, by = y + 60, bw = 780, bh = h - 100, s = Math.min(bw / foto.width, bh / foto.height);
      var fw = foto.width * s, fh = foto.height * s;
      c.drawImage(foto, bx + (bw - fw) / 2, by + (bh - fh) / 2, fw, fh);
    } else { c.fillStyle = "#C7D2EE"; c.font = "800 44px " + FONTE; c.fillText(loja.nome, W / 2, y + h / 2 + 14); }
    c.font = "800 30px " + FONTE; var wl = c.measureText(loja.nome).width + 44;
    c.fillStyle = COR.marinho; redondo(c, 130, y + 26, wl, 52, 26); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(loja.nome, 152, y + 62); c.textAlign = "center";
  }
  function selo(c, x, y, linha1, linha2) {
    c.save(); c.translate(x, y); c.rotate(-0.12);
    c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 18; c.fillStyle = COR.amarelo; c.beginPath();
    for (var k = 0; k < 28; k++) { var r = k % 2 ? 114 : 134, ang = k * Math.PI / 14; c[k ? "lineTo" : "moveTo"](Math.cos(ang) * r, Math.sin(ang) * r); }
    c.closePath(); c.fill(); c.shadowColor = "transparent";
    c.fillStyle = COR.vermelho; c.font = (linha1.length > 3 ? "58px " : "72px ") + FONTE_NUM; c.fillText(linha1, 0, 12);
    c.fillStyle = COR.marinho; c.font = "900 34px " + FONTE; c.fillText(linha2, 0, 60); c.restore();
  }
  function rodape(c, y, aviso) {
    c.fillStyle = "rgba(255,255,255,.9)"; c.font = "600 28px " + FONTE;
    quebrar(c, aviso, 960).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 38; });
    var frase = $("sm-frase").value.trim();
    if (frase) { c.fillStyle = COR.amarelo; c.font = "900 46px " + FONTE; c.fillText(frase, W / 2, y + 52); }
    c.fillStyle = "#fff"; c.font = "900 36px " + FONTE;
    var yl = Math.min(y + 128, H - 90);
    if ("letterSpacing" in c) { c.letterSpacing = "10px"; c.fillText("TOQUE NO LINK ↓", W / 2 + 5, yl); c.letterSpacing = "0px"; }
    else c.fillText("T O Q U E   N O   L I N K  ↓", W / 2, yl);
  }

  /* ---------- modelo PROMOÇÃO ---------- */
  function desenharPromo(c, loja) {
    var preco = paraNumero($("sm-preco").value), de = paraNumero($("sm-de").value);
    var temDe = !isNaN(de) && !isNaN(preco) && de > preco;
    cartaoFoto(c, 470, 470, loja);
    if (temDe) {
      var api = atual.api, pct = (api && api.desconto && soNumero(api.preco) === soNumero($("sm-preco").value)) ? Math.round(api.desconto) : Math.round((1 - preco / de) * 100);
      if (pct >= 1) selo(c, 912, 868, "-" + pct + "%", "OFF");
    }
    var y = titulo(c, atual.titulo, 1024, 52, 3, "#fff");
    var yCaixa = Math.max(1196, y + (temDe ? 74 : 14));
    if (temDe) {
      c.font = "800 54px " + FONTE; c.fillStyle = "#C9D6FF";
      var tDe = "De R$ " + fmt(de), wd = c.measureText(tDe).width, yd = yCaixa - 44;
      c.fillText(tDe, W / 2, yd);
      c.fillStyle = COR.vermelho; c.fillRect(W / 2 - wd / 2 - 8, yd - 20, wd + 16, 7);
    }
    // caixa do preço: vermelha com borda amarela
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = COR.amarelo; redondo(c, 72, yCaixa - 8, 936, 266, 50); c.fill(); c.restore();
    c.fillStyle = COR.vermelho; redondo(c, 80, yCaixa, 920, 250, 44); c.fill();
    if (!isNaN(preco)) {
      var partes = fmt(preco).split(","), inteiro = partes[0], cent = "," + partes[1];
      var tamI = caber(c, inteiro, 200, 560, function (t) { return t + "px " + FONTE_NUM; });
      c.font = tamI + "px " + FONTE_NUM; var wi = c.measureText(inteiro).width;
      c.font = Math.round(tamI * 0.43) + "px " + FONTE_NUM; var wc = c.measureText(cent).width;
      c.font = "800 44px " + FONTE; var wr = c.measureText("POR*").width;
      var x0 = W / 2 - (wr + 24 + wi + wc) / 2;
      c.fillStyle = "#fff"; c.textAlign = "left";
      c.fillText("POR*", x0, yCaixa + 78); c.font = "800 42px " + FONTE; c.fillText("R$", x0 + wr - c.measureText("R$").width, yCaixa + 192);
      c.font = tamI + "px " + FONTE_NUM; c.fillText(inteiro, x0 + wr + 24, yCaixa + 212);
      c.fillStyle = COR.amarelo; c.font = Math.round(tamI * 0.43) + "px " + FONTE_NUM; c.fillText(cent, x0 + wr + 24 + wi, yCaixa + 112);
      c.textAlign = "center";
    } else { c.fillStyle = "#fff"; c.font = "800 50px " + FONTE; c.fillText("Digite o preço", W / 2, yCaixa + 145); }
    var forma = $("sm-forma").value, yFim = yCaixa + 258;
    if (forma) {
      c.font = "900 34px " + FONTE; var wf = c.measureText(forma).width + 64;
      c.fillStyle = COR.marinho; redondo(c, W / 2 - wf / 2, yFim - 30, wf, 60, 30); c.fill();
      c.strokeStyle = COR.amarelo; c.lineWidth = 4; c.stroke();
      c.fillStyle = COR.amarelo; c.fillText(forma, W / 2, yFim + 12);
      yFim += 34;
    }
    rodape(c, yFim + 62, "*Preço e disponibilidade de " + ($("sm-quando").value || "") + ". Sujeitos a alteração.");
  }

  /* ---------- modelo CUPOM ---------- */
  function desenharCupom(c, loja) {
    // etiqueta "CUPOM DE DESCONTO"
    c.font = "900 38px " + FONTE; var et = "CUPOM DE DESCONTO", we = c.measureText(et).width + 80;
    c.fillStyle = COR.amarelo; redondo(c, W / 2 - we / 2, 476, we, 72, 36); c.fill();
    c.fillStyle = COR.marinho; c.fillText(et, W / 2, 526);
    c.fillStyle = "#fff"; c.font = "800 40px " + FONTE; c.fillText(loja.na.toUpperCase(), W / 2, 606);
    // valor do cupom
    var valor = $("sm-valor").value.trim() || "R$ ?? OFF";
    var tv = caber(c, valor, 150, 940, function (t) { return t + "px " + FONTE_NUM; });
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 20; c.shadowOffsetY = 8;
    c.fillStyle = COR.amarelo; c.font = tv + "px " + FONTE_NUM; c.fillText(valor, W / 2, 626 + tv * 0.95); c.restore();
    var y = 626 + tv * 0.95 + 50;
    // ingresso com o código
    var ty = y, th = 230;
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = "#fff"; redondo(c, 110, ty, 860, th, 34); c.fill(); c.restore();
    // recortes laterais do ingresso (pintados com o próprio fundo)
    c.fillStyle = gradFundo(c);
    c.beginPath(); c.arc(110, ty + th / 2, 34, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(970, ty + th / 2, 34, 0, Math.PI * 2); c.fill();
    c.setLineDash([16, 12]); c.strokeStyle = COR.vermelho; c.lineWidth = 5; redondo(c, 160, ty + 24, 760, th - 48, 20); c.stroke(); c.setLineDash([]);
    c.fillStyle = COR.marinho; c.font = "800 30px " + FONTE; c.fillText("USE O CÓDIGO", W / 2, ty + 78);
    var cod = ($("sm-codigo").value.trim() || "CÓDIGO").toUpperCase();
    var tc = caber(c, cod, 96, 680, function (t) { return t + "px " + FONTE_NUM; });
    c.fillStyle = COR.vermelho; c.font = tc + "px " + FONTE_NUM; c.fillText(cod, W / 2, ty + 90 + tc * 0.9);
    y = ty + th + 66;
    var regras = $("sm-regras").value.trim();
    if (regras) { c.fillStyle = "#fff"; c.font = "700 32px " + FONTE; quebrar(c, regras, 920).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 44; }); y += 10; }
    // produto (se tiver foto)
    if (foto) {
      var fh = 300; c.fillStyle = "#fff"; redondo(c, 240, y, 600, fh, 32); c.fill();
      var s = Math.min(540 / foto.width, (fh - 40) / foto.height), fw = foto.width * s, fhh = foto.height * s;
      c.drawImage(foto, 240 + (600 - fw) / 2, y + (fh - fhh) / 2, fw, fhh);
      y += fh + 60;
      y = titulo(c, atual.titulo, y, 40, 2, "#fff");
    } else y = titulo(c, atual.titulo, y + 20, 44, 2, "#fff");
    rodape(c, Math.max(y + 20, 1560), "*Cupom conferido em " + ($("sm-quando").value || "") + ". Sujeito às regras e à disponibilidade da loja.");
  }

  function desenhar() {
    if (!atual) return;
    var c = $("sm-canvas").getContext("2d"), loja = LOJAS[atual.loja] || LOJAS.amazon;
    c.textAlign = "center"; c.textBaseline = "alphabetic"; c.setLineDash([]);
    fundo(c); cabecalho(c, loja);
    if (atual.tipo === "cupom") desenharCupom(c, loja); else desenharPromo(c, loja);
  }

  function nomeArquivo() { return "story-" + (atual.id || "oferta") + ".png"; }
  function gerarBlob() { return new Promise(function (ok) { $("sm-canvas").toBlob(ok, "image/png"); }); }
  function validar() {
    if (atual.tipo === "cupom") {
      if (!$("sm-codigo").value.trim() || !$("sm-valor").value.trim()) { $("sm-msg").innerHTML = '<span class="alerta">Preencha o código e o desconto do cupom.</span>'; return false; }
    } else if (isNaN(paraNumero($("sm-preco").value))) { $("sm-msg").innerHTML = '<span class="alerta">Digite o preço que está na loja agora.</span>'; $("sm-preco").focus(); return false; }
    if (!$("sm-quando").value.trim()) { $("sm-msg").innerHTML = '<span class="alerta">Preencha a data e hora em que conferiu.</span>'; return false; }
    return true;
  }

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
  ["sm-preco", "sm-de", "sm-forma", "sm-quando", "sm-frase", "sm-codigo", "sm-valor", "sm-regras"].forEach(function (id) { $(id).addEventListener("input", desenhar); $(id).addEventListener("change", desenhar); });

  /* p = oferta do painel; extra = { loja, link } */
  window.StoryGen = {
    abrir: function (p, extra) {
      var cupom = p.tipo === "cupom";
      atual = { id: p.id, titulo: p.titulo || "", tipo: cupom ? "cupom" : "promo", loja: (extra && extra.loja) || "amazon", link: (extra && extra.link) || "", api: null };
      modal.className = "aberto " + (cupom ? "m-cupom" : "m-promo");
      $("sm-titulo").textContent = cupom ? "🎟️ Story do cupom" : "📸 Story da promoção";
      $("sm-produto").textContent = p.titulo + " · " + (LOJAS[atual.loja] || LOJAS.amazon).nome;
      $("sm-preco").value = p.preco ? soNumero(p.preco) : ""; $("sm-de").value = ""; $("sm-forma").value = "";
      $("sm-codigo").value = p.cupom || ""; $("sm-valor").value = p.cupomDesconto || ""; $("sm-regras").value = p.cupomRegras || "";
      $("sm-quando").value = quandoTxt(new Date());
      $("sm-origem").textContent = cupom ? "Confira o cupom na loja antes de postar." : "Digite o preço e o “De” que aparecem na loja agora.";
      $("sm-msg").textContent = "";
      foto = null; fotoUrl = "";
      modal.scrollTop = 0;
      desenhar();
      // Amazon com API: preço, "De" e % vêm sozinhos
      if (atual.loja === "amazon" && p.asin) {
        var este = atual;
        fetch("/api/produtos?asins=" + encodeURIComponent(p.asin)).then(function (r) { return r.json(); }).then(function (j) {
          var it = j && j.itens && j.itens[0];
          if (este !== atual || !it) return;
          if (it.imagem && !foto) carregarFoto(it.imagem).then(desenhar);
          if (!it.preco || cupom) return;
          atual.api = { preco: it.preco, precoAntigo: it.precoAntigo, desconto: it.desconto };
          $("sm-preco").value = soNumero(it.preco);
          $("sm-de").value = it.precoAntigo ? soNumero(it.precoAntigo) : "";
          $("sm-quando").value = quandoTxt(j.atualizadoEm ? new Date(j.atualizadoEm) : new Date());
          $("sm-origem").textContent = "✓ Preço" + (it.precoAntigo ? ", preço anterior e desconto" : "") + " vieram da API da Amazon (" + $("sm-quando").value + ").";
          desenhar();
        }).catch(function () {});
      }
      Promise.all([fontesProntas(), carregarFoto(p.imagem), carregarLogo()]).then(desenhar);
      setTimeout(function () { (cupom ? $("sm-codigo") : $("sm-preco")).focus(); }, 100);
    }
  };
})();
