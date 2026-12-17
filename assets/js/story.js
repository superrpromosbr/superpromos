/* Gerador de conteúdo do Instagram — usado só no painel. Nada é gerado sem marcar.
   Story (1080x1920), Post do feed (1080x1350) + legenda, e Prompt de vídeo (pessoa apresentando o produto).
   Modelos PROMOÇÃO e CUPOM, com as cores e a logo do @superrpromosbr. O preço vai SOMENTE para as imagens
   (nunca para o site), sempre com data/hora e o aviso "Sujeitos a alteração". */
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
    "#story-modal .sm-caixa{background:#fff;border-radius:20px;max-width:1000px;width:100%;padding:20px}" +
    "#story-modal canvas{width:100%;height:auto;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);background:" + COR.azul + ";display:block}" +
    "#story-modal h3{margin:0 0 4px}" +
    "#story-modal h4{margin:0 0 8px}" +
    "#story-modal .sm-linha{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    "#story-modal .sm-aviso{background:#FFF7E0;border:1px solid #FFE39A;border-radius:12px;padding:10px 12px;font-size:.8rem;margin-top:12px}" +
    "#story-modal .sm-cupom,#story-modal .sm-promo{display:none}" +
    "#story-modal.m-cupom .sm-cupom,#story-modal.m-promo .sm-promo{display:block}" +
    "#story-modal .sm-escolha{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;padding:12px;border:2px dashed var(--cor-destaque,#FFC400);border-radius:14px;background:#FFFBEA;align-items:center}" +
    "#story-modal .sm-escolha label{display:flex;align-items:center;gap:6px;font-weight:800;margin:0;padding:8px 12px;border:2px solid var(--borda,#DFE5F2);border-radius:12px;background:#fff;cursor:pointer}" +
    "#story-modal .sm-escolha input{width:auto;margin:0}" +
    "#story-modal .sm-saidas{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:14px}" +
    "#story-modal .sm-saida{display:none;border:1px solid var(--borda,#DFE5F2);border-radius:16px;padding:12px;background:#F8FAFF}" +
    "#story-modal .sm-saida.on{display:block}" +
    "#story-modal textarea{width:100%;min-height:220px;font-size:.85rem;border-radius:10px;border:1px solid var(--borda,#DFE5F2);padding:10px;font-family:inherit}" +
    "#story-modal .sm-saida .botoes{margin-top:8px}" +
    "@media(max-width:760px){#story-modal .sm-linha{grid-template-columns:1fr}}";
  document.head.appendChild(css);

  var modal = document.createElement("div");
  modal.id = "story-modal";
  modal.innerHTML =
    '<div class="sm-caixa">' +
    '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div><h3 id="sm-titulo">📣 Gerar conteúdo</h3><div class="dica" id="sm-produto"></div></div>' +
    '<button class="btn btn-sec" type="button" id="sm-fechar">Fechar</button></div>' +
    // campos
    '<div class="sm-promo">' +
    '<div class="sm-linha"><div><label>Preço agora *</label><input id="sm-preco" inputmode="decimal" placeholder="284,90"></div>' +
    '<div><label>Preço anterior (“De”)</label><input id="sm-de" inputmode="decimal" placeholder="420,00"></div></div>' +
    '<label>Condição de pagamento</label><select id="sm-forma"><option value="">(não mostrar)</option><option>À VISTA NO PIX</option><option>À VISTA</option><option>NO CARTÃO</option><option>EM ATÉ 10X SEM JUROS</option><option>COM CUPOM</option></select>' +
    "</div>" +
    '<div class="sm-cupom">' +
    '<div class="sm-linha"><div><label>Código *</label><input id="sm-codigo"></div><div><label>Desconto *</label><input id="sm-valor" placeholder="R$ 20 OFF"></div></div>' +
    '<label>Regras</label><input id="sm-regras" placeholder="Compras acima de R$ 99 · válido até 15/12">' +
    "</div>" +
    '<div class="sm-linha"><div><label>Conferido em *</label><input id="sm-quando" placeholder="09/12 às 09h01"></div>' +
    '<div><label>Frase do story</label><input id="sm-frase" value="Corre que acaba rápido!"></div></div>' +
    '<div class="dica" id="sm-origem"></div>' +
    // seleção: nada é gerado sem marcar
    '<div class="sm-escolha"><b style="margin-right:4px">O que gerar?</b>' +
    '<label><input type="checkbox" id="g-story"> 📸 Story</label>' +
    '<label><input type="checkbox" id="g-post"> 🖼️ Post do feed + legenda</label>' +
    '<label><input type="checkbox" id="g-prompt"> 🎬 Prompt de vídeo</label>' +
    '<button class="btn btn-p" type="button" id="g-gerar">✨ Gerar selecionados</button></div>' +
    '<div class="dica" id="sm-msg"></div>' +
    // saídas
    '<div class="sm-saidas">' +
    '<div class="sm-saida" id="s-story"><h4>📸 Story (1080×1920)</h4><canvas id="sm-canvas" width="1080" height="1920"></canvas>' +
    '<div class="botoes"><button class="btn btn-p mini" type="button" data-baixar="sm-canvas">⬇ Baixar</button><button class="btn btn-sec mini" type="button" data-compart="sm-canvas">📲 Compartilhar</button><button class="btn btn-sec mini" type="button" id="sm-link">🔗 Link do sticker</button></div></div>' +
    '<div class="sm-saida" id="s-post"><h4>🖼️ Post do feed (1080×1350)</h4><canvas id="sm-post" width="1080" height="1350"></canvas>' +
    '<div class="botoes"><button class="btn btn-p mini" type="button" data-baixar="sm-post">⬇ Baixar</button><button class="btn btn-sec mini" type="button" data-compart="sm-post">📲 Compartilhar</button></div>' +
    '<label style="margin-top:10px">Legenda</label><textarea id="sm-legenda"></textarea><div class="botoes"><button class="btn btn-sec mini" type="button" data-copiar-de="sm-legenda">📋 Copiar legenda</button></div></div>' +
    '<div class="sm-saida" id="s-prompt"><h4>🎬 Prompt de vídeo</h4><div class="dica">Cole numa IA de vídeo (ex.: Veo, Sora, Kling, HeyGen). Feito para este produto.</div><textarea id="sm-prompt" style="min-height:360px"></textarea>' +
    '<div class="botoes"><button class="btn btn-sec mini" type="button" data-copiar-de="sm-prompt">📋 Copiar prompt</button></div></div>' +
    "</div>" +
    '<div class="sm-aviso"><b>No Instagram:</b> no story, adicione o <b>sticker de link</b>. No feed, use a legenda (o link fica na bio/stories). Use o preço e o “De” que aparecem na loja no momento — eles ficam só nas imagens (com data e hora), nunca no site.</div>' +
    "</div>";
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


  /* ---------- dados de preço ---------- */
  function dadosPreco() {
    var preco = paraNumero($("sm-preco").value), de = paraNumero($("sm-de").value);
    var temDe = !isNaN(de) && !isNaN(preco) && de > preco, pct = 0;
    if (temDe) {
      var api = atual.api;
      pct = (api && api.desconto && soNumero(api.preco) === soNumero($("sm-preco").value)) ? Math.round(api.desconto) : Math.round((1 - preco / de) * 100);
    }
    return { preco: preco, de: de, temDe: temDe, pct: pct };
  }

  /* "De R$" + caixa vermelha do preço + condição de pagamento. Devolve o y onde termina. */
  function blocoPreco(c, yCaixa, d) {
    if (d.temDe) {
      c.font = "800 54px " + FONTE; c.fillStyle = "#C9D6FF";
      var tDe = "De R$ " + fmt(d.de), wd = c.measureText(tDe).width, yd = yCaixa - 44;
      c.fillText(tDe, W / 2, yd);
      c.fillStyle = COR.vermelho; c.fillRect(W / 2 - wd / 2 - 8, yd - 20, wd + 16, 7);
    }
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = COR.amarelo; redondo(c, 72, yCaixa - 8, 936, 266, 50); c.fill(); c.restore();
    c.fillStyle = COR.vermelho; redondo(c, 80, yCaixa, 920, 250, 44); c.fill();
    if (!isNaN(d.preco)) {
      var partes = fmt(d.preco).split(","), inteiro = partes[0], cent = "," + partes[1];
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
    return yFim;
  }
  function avisoPreco() { return "*Preço e disponibilidade de " + ($("sm-quando").value || "") + ". Sujeitos a alteração."; }
  function avisoCupom() { return "*Cupom conferido em " + ($("sm-quando").value || "") + ". Sujeito às regras e à disponibilidade da loja."; }

  /* ingresso com o código do cupom. Devolve o y onde termina. */
  function ingresso(c, ty, th, tamCod) {
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = "#fff"; redondo(c, 110, ty, 860, th, 34); c.fill(); c.restore();
    c.fillStyle = gradFundo(c);
    c.beginPath(); c.arc(110, ty + th / 2, 34, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(970, ty + th / 2, 34, 0, Math.PI * 2); c.fill();
    c.setLineDash([16, 12]); c.strokeStyle = COR.vermelho; c.lineWidth = 5; redondo(c, 160, ty + 22, 760, th - 44, 20); c.stroke(); c.setLineDash([]);
    c.fillStyle = COR.marinho; c.font = "800 30px " + FONTE; c.fillText("USE O CÓDIGO", W / 2, ty + 72);
    var cod = ($("sm-codigo").value.trim() || "CÓDIGO").toUpperCase();
    var tc = caber(c, cod, tamCod, 680, function (t) { return t + "px " + FONTE_NUM; });
    c.fillStyle = COR.vermelho; c.font = tc + "px " + FONTE_NUM; c.fillText(cod, W / 2, ty + 84 + tc * 0.9);
    return ty + th;
  }
  function etiquetaCupom(c, y, tam) {
    c.font = "900 " + tam + "px " + FONTE; var et = "CUPOM DE DESCONTO", we = c.measureText(et).width + 80, h = tam * 1.9;
    c.fillStyle = COR.amarelo; redondo(c, W / 2 - we / 2, y, we, h, h / 2); c.fill();
    c.fillStyle = COR.marinho; c.fillText(et, W / 2, y + h / 2 + tam * 0.36);
    return y + h;
  }
  function valorCupom(c, y, base) {
    var valor = $("sm-valor").value.trim() || "R$ ?? OFF";
    var tv = caber(c, valor, base, 940, function (t) { return t + "px " + FONTE_NUM; });
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 20; c.shadowOffsetY = 8;
    c.fillStyle = COR.amarelo; c.font = tv + "px " + FONTE_NUM; c.fillText(valor, W / 2, y + tv * 0.95); c.restore();
    return y + tv * 0.95;
  }

  /* ---------- STORY 1080x1920 ---------- */
  function storyPromo(c, loja) {
    if (atual.loja === "amazon" && !atual.api) { // Amazon: preço só da API oficial. Sem preço da API, o story sai sem preço.
      cartaoFoto(c, 470, 520, loja);
      var y0 = titulo(c, atual.titulo, 1074, 52, 3, "#fff"), yb = Math.max(1250, y0 + 20);
      c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
      c.fillStyle = COR.amarelo; redondo(c, 72, yb - 8, 936, 236, 50); c.fill(); c.restore();
      c.fillStyle = COR.vermelho; redondo(c, 80, yb, 920, 220, 44); c.fill();
      var t1 = "VEJA O PREÇO", tam = caber(c, t1, 96, 820, function (t) { return t + "px " + FONTE_NUM; });
      c.fillStyle = "#fff"; c.font = tam + "px " + FONTE_NUM; c.fillText(t1, W / 2, yb + 112);
      c.fillStyle = COR.amarelo; c.font = "800 40px " + FONTE; c.fillText("atualizado no link ↓", W / 2, yb + 178);
      rodape(c, yb + 300, "Preço e disponibilidade sujeitos a alteração.");
      return;
    }
    var d = dadosPreco();
    cartaoFoto(c, 470, 470, loja);
    if (d.temDe && d.pct >= 1) selo(c, 912, 868, "-" + d.pct + "%", "OFF");
    var y = titulo(c, atual.titulo, 1024, 52, 3, "#fff");
    var yFim = blocoPreco(c, Math.max(1196, y + (d.temDe ? 74 : 14)), d);
    rodape(c, yFim + 62, avisoPreco());
  }
  function storyCupom(c, loja) {
    var y = etiquetaCupom(c, 476, 38);
    c.fillStyle = "#fff"; c.font = "800 40px " + FONTE; c.fillText(loja.na.toUpperCase(), W / 2, y + 58);
    y = valorCupom(c, y + 78, 150) + 50;
    y = ingresso(c, y, 230, 96) + 66;
    var regras = $("sm-regras").value.trim();
    if (regras) { c.fillStyle = "#fff"; c.font = "700 32px " + FONTE; quebrar(c, regras, 920).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 44; }); y += 10; }
    if (foto) {
      var fh = 300; c.fillStyle = "#fff"; redondo(c, 240, y, 600, fh, 32); c.fill();
      var s = Math.min(540 / foto.width, (fh - 40) / foto.height), fw = foto.width * s, fhh = foto.height * s;
      c.drawImage(foto, 240 + (600 - fw) / 2, y + (fh - fhh) / 2, fw, fhh);
      y += fh + 60;
      y = titulo(c, atual.titulo, y, 40, 2, "#fff");
    } else y = titulo(c, atual.titulo, y + 20, 44, 2, "#fff");
    rodape(c, Math.max(y + 20, 1560), avisoCupom());
  }

  /* ---------- POST DO FEED 1080x1350 ---------- */
  function cabecalhoPost(c, loja) {
    var r = 74, cx = W / 2, cy = 24 + r;
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 24; c.shadowOffsetY = 8;
    c.fillStyle = "#fff"; c.beginPath(); c.arc(cx, cy, r + 7, 0, Math.PI * 2); c.fill(); c.restore();
    if (logo) { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip(); c.drawImage(logo, cx - r, cy - r, r * 2, r * 2); c.restore(); }
    c.fillStyle = "rgba(255,255,255,.92)"; c.font = "500 22px " + FONTE;
    c.fillText(loja.aviso[0], W / 2, 214); c.fillText(loja.aviso[1], W / 2, 242);
  }
  function rodapePost(c, y, aviso) {
    c.fillStyle = "rgba(255,255,255,.9)"; c.font = "600 24px " + FONTE;
    quebrar(c, aviso, 980).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 32; });
    c.fillStyle = COR.amarelo; c.font = "900 36px " + FONTE;
    c.fillText("LINK NOS STORIES E NA BIO", W / 2, Math.min(y + 48, H - 72));
  }
  /* Amazon no feed: sem preço (o post fica para sempre e o preço muda). Chama para os stories / posts fixados. */
  function postAmazonSemPreco(c, loja) {
    cartaoFoto(c, 272, 500, loja);
    var y = titulo(c, atual.titulo, 850, 46, 2, "#fff");
    var yb = Math.max(960, y + 20);
    c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
    c.fillStyle = COR.amarelo; redondo(c, 72, yb - 8, 936, 236, 50); c.fill(); c.restore();
    c.fillStyle = COR.vermelho; redondo(c, 80, yb, 920, 220, 44); c.fill();
    var t1 = "CONFIRA O PREÇO", tam = caber(c, t1, 86, 820, function (t) { return t + "px " + FONTE_NUM; });
    c.fillStyle = "#fff"; c.font = tam + "px " + FONTE_NUM; c.fillText(t1, W / 2, yb + 102);
    c.fillStyle = COR.amarelo; c.font = "800 34px " + FONTE; c.fillText("nos stories ou nos posts fixados", W / 2, yb + 156);
    c.fillStyle = "#fff"; c.font = "600 28px " + FONTE; c.fillText("pelo link disponível", W / 2, yb + 196);
    c.fillStyle = COR.amarelo; c.font = "900 36px " + FONTE;
    c.fillText("LINK NOS STORIES E NA BIO", W / 2, Math.min(yb + 300, H - 72));
  }
  function postPromo(c, loja) {
    if (atual.loja === "amazon") return postAmazonSemPreco(c, loja);
    var d = dadosPreco();
    cartaoFoto(c, 272, 400, loja);
    if (d.temDe && d.pct >= 1) selo(c, 920, 560, "-" + d.pct + "%", "OFF");
    var y = titulo(c, atual.titulo, 735, 44, 2, "#fff");
    var yFim = blocoPreco(c, Math.max(880, y + (d.temDe ? 70 : 10)), d);
    rodapePost(c, yFim + 44, avisoPreco());
  }
  function postCupom(c, loja) {
    var y = etiquetaCupom(c, 276, 34);
    c.fillStyle = "#fff"; c.font = "800 36px " + FONTE; c.fillText(loja.na.toUpperCase(), W / 2, y + 52);
    y = valorCupom(c, y + 70, 130) + 40;
    y = ingresso(c, y, 200, 84) + 56;
    var regras = $("sm-regras").value.trim();
    if (regras) { c.fillStyle = "#fff"; c.font = "700 30px " + FONTE; quebrar(c, regras, 940).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 40; }); y += 6; }
    y = titulo(c, atual.titulo, y + 10, 36, 2, "#fff");
    rodapePost(c, Math.max(y + 10, 1180), avisoCupom());
  }

  /* ---------- textos: legenda e prompt ---------- */
  function nomeCurto(t) {
    var n = String(t || "").split(/\s[|–—-]\s|,|\(/)[0].trim();
    if (n.length > 60) n = n.slice(0, 60).replace(/\s+\S*$/, "");
    return n || String(t || "").slice(0, 60);
  }
  function destaques(t) {
    var r = [], vistos = {};
    function add(x) {
      x = x.trim().replace(/\s+/g, " "); var k = x.toLowerCase();
      if (/^[A-Z0-9][A-Z0-9-]{4,}$/.test(x) && /\d/.test(x) && /[A-Z]/.test(x) && x.indexOf("-") > 0) return; // código de modelo (ex.: AFON-12L-BI)
      if (x && !vistos[k] && x.length <= 45) { vistos[k] = 1; r.push(x); }
    }
    String(t || "").split(/,|\s[|–—-]\s/).slice(1).forEach(function (p) { if (/[a-zà-ú0-9]/i.test(p) && p.trim().split(" ").length <= 7) add(p); });
    (String(t || "").match(/\b\d+(?:[.,]\d+)?\s?(?:GB|TB|ml|mL|L|litros?|W|mAh|kg|g|cm|mm|pol(?:egadas)?|Hz|MP|unidades|peças)\b/gi) || []).forEach(function (m) {
      if (!r.some(function (x) { return x.toLowerCase().indexOf(m.toLowerCase()) >= 0; })) add(m);
    });
    return r.slice(0, 4);
  }
  var PERFIS = {
    "Eletrônicos": { p: "uma pessoa de 25 a 35 anos, estilo casual moderno", c: "uma sala ou home office claro e organizado", a: "tirando o produto da caixa e mostrando em uso", tom: "empolgado", h: "Olha só que achado", tags: "#eletronicos #tecnologia #gadgets" },
    "Celulares": { p: "uma pessoa de 20 a 35 anos, estilo urbano", c: "uma mesa clara com o celular ao lado", a: "conectando e mostrando o produto funcionando com o celular", tom: "prático e animado", h: "Quem vive com o celular na mão precisa ver isso", tags: "#celular #acessorios #smartphone" },
    "Informática": { p: "uma pessoa de 22 a 35 anos, estilo casual", c: "uma mesa de trabalho com notebook", a: "mostrando o produto em uso no computador", tom: "confiante", h: "Pra quem trabalha ou estuda no computador", tags: "#informatica #tecnologia #setup" },
    "Games": { p: "um(a) gamer de 18 a 30 anos, camiseta geek", c: "um setup gamer com luzes RGB ao fundo", a: "mostrando o produto de perto e usando numa partida", tom: "animado e descontraído", h: "Galera gamer, olha isso", tags: "#games #gamer #setupgamer" },
    "Casa e Cozinha": { p: "uma pessoa de 30 a 45 anos, sorridente, roupa casual de casa", c: "uma cozinha ou sala clara e organizada, luz natural", a: "mostrando o produto e usando no dia a dia", tom: "acolhedor e animado", h: "Gente, isso aqui facilita muito a vida", tags: "#casa #cozinha #utilidadesdomesticas" },
    "Beleza": { p: "uma pessoa de 22 a 35 anos, pele bem cuidada, visual natural", c: "uma penteadeira ou banheiro com luz suave", a: "segurando o produto perto do rosto e mostrando a textura/uso", tom: "próximo, como uma amiga indicando", h: "Meninas e meninos, olha esse queridinho", tags: "#beleza #skincare #autocuidado" },
    "Esporte e Lazer": { p: "uma pessoa fitness de 22 a 35 anos, roupa de academia", c: "uma academia ou parque ao ar livre, luz do dia", a: "mostrando o produto e usando no treino", tom: "energético e motivador", h: "Bora treinar com isso aqui", tags: "#fitness #academia #esporte" },
    "Moda": { p: "uma pessoa de 20 a 30 anos, estilosa", c: "um ambiente urbano ou closet bem iluminado", a: "mostrando o produto e como fica no look", tom: "descolado", h: "Achadinho de estilo pra vocês", tags: "#moda #estilo #look" },
    "Bebês": { p: "uma mãe ou pai de 28 a 38 anos, carinhoso(a)", c: "um quarto de bebê aconchegante, luz suave", a: "mostrando o produto com calma e cuidado", tom: "acolhedor e tranquilo", h: "Mamães e papais, olha essa oferta", tags: "#bebe #maternidade #enxoval" },
    "Papelaria": { p: "um(a) estudante de 16 a 25 anos", c: "uma mesa de estudos organizada e colorida", a: "mostrando o produto e usando nos estudos", tom: "leve e divertido", h: "Pra quem ama papelaria", tags: "#papelaria #estudos #organizacao" },
    "Brinquedos": { p: "um pai ou mãe de 28 a 40 anos, alegre", c: "uma sala com tapete e brinquedos, luz natural", a: "mostrando o brinquedo e como funciona", tom: "divertido", h: "Presente garantido pra criançada", tags: "#brinquedos #presente #criancas" },
    "Joias e Relógios": { p: "uma pessoa de 25 a 40 anos, elegante", c: "um fundo neutro e sofisticado, luz suave", a: "mostrando a peça de perto, no pulso ou na mão", tom: "elegante", h: "Olha que peça linda", tags: "#relogio #acessorios #estilo" }
  };
  var PADRAO = { p: "um(a) apresentador(a) simpático(a) de 25 a 35 anos", c: "um ambiente claro e neutro, luz natural", a: "segurando e mostrando o produto de perto", tom: "animado e natural", h: "Olha esse achadinho", tags: "#achadinhos" };
  function perfil() { return PERFIS[atual.categoria] || PADRAO; }
  function linhaPublicidade() {
    return atual.loja === "amazon" ? "#publi Como participante do Programa de Associados da Amazon, sou remunerado pelas compras qualificadas efetuadas."
      : "#publi Link de afiliado " + (LOJAS[atual.loja] || LOJAS.amazon).nome + ": posso receber comissão pelas compras feitas pelo link.";
  }
  function gerarLegenda() {
    var loja = LOJAS[atual.loja] || LOJAS.amazon, nome = nomeCurto(atual.titulo), linhas = [];
    if (atual.tipo === "cupom") {
      linhas.push("🎟️ CUPOM " + ($("sm-valor").value.trim() || "") + " " + loja.na.toUpperCase() + "!");
      linhas.push("🔑 Código: " + ($("sm-codigo").value.trim().toUpperCase() || "—"));
      if ($("sm-regras").value.trim()) linhas.push("📌 " + $("sm-regras").value.trim());
      linhas.push("🛍️ " + nome);
      linhas.push("", "🕒 Conferido em " + ($("sm-quando").value || "") + ". Sujeito às regras e à disponibilidade da loja.");
    } else {
      var d = dadosPreco();
      linhas.push("🔥 " + nome + " " + loja.na + "!", "");
      destaques(atual.titulo).forEach(function (x) { linhas.push("✅ " + x); });
      if (atual.loja === "amazon") {
        linhas.push("", "💰 Confira o preço atualizado nos stories ou nos posts fixados, pelo link disponível.");
      } else {
      if (!isNaN(d.preco)) linhas.push("", "💸 " + (d.temDe ? "De R$ " + fmt(d.de) + " por " : "Por ") + "R$ " + fmt(d.preco) + ($("sm-forma").value ? " " + $("sm-forma").value.toLowerCase() : "") + (d.temDe && d.pct >= 1 ? " (-" + d.pct + "%)" : ""));
      linhas.push("🕒 Preço e disponibilidade de " + ($("sm-quando").value || "") + ". Sujeitos a alteração.");
      }
    }
    linhas.push("👉 Link nos stories e na bio @superrpromosbr", "", linhaPublicidade(), "",
      "#promoção #ofertas #achadinhos #descontos #superrpromosbr " + perfil().tags);
    return linhas.join("\n");
  }
  function gerarPrompt() {
    var pf = perfil(), nome = nomeCurto(atual.titulo), ds = destaques(atual.titulo), cupom = atual.tipo === "cupom";
    var loja = LOJAS[atual.loja] || LOJAS.amazon;
    if (cupom) {
      var val = $("sm-valor").value.trim(), cod = $("sm-codigo").value.trim().toUpperCase();
      return [
        "PROMPT DE VÍDEO — Cupom " + (val || "de desconto") + " " + loja.na,
        "",
        "Formato: vídeo vertical 9:16, 8 a 12 segundos, estilo UGC (parece gravado com celular), luz natural, áudio e fala em português do Brasil.",
        "Apresentador(a): " + pf.p + ", olhando para a câmera, surpreso(a) e animado(a).",
        "Cenário: " + pf.c + ".",
        "Ação: segura o celular, olha para a tela, faz cara de surpresa e vira a tela para a câmera (tela desfocada, sem texto legível). Depois aponta para baixo, como se indicasse o link.",
        "Câmera: plano médio, leve zoom no rosto na hora da surpresa.",
        "",
        "Fala (tom " + pf.tom + "):",
        "\"Gente, saiu cupom " + (val ? "de " + val + " " : "de desconto ") + loja.na + "! " + (nome ? nome + ". " : "") + (cod ? "É só usar o código " + cod + ". " : "") + "Corre lá nos stories do @superrpromosbr que lá tem o link!\"",
        "",
        "Texto na tela: \"CUPOM " + (val || "") + (cod ? " · " + cod : "") + "\" no início e \"Link nos stories 👉 @superrpromosbr\" no final.",
        "Evitar: logotipos de lojas, marcas d'água, textos distorcidos na tela do celular, mãos ou dedos deformados."
      ].join("\n");
    }
    var frase = ds.length ? "Olha só: " + ds.slice(0, 3).join(", ").replace(/, ([^,]*)$/, " e $1") + "." : "É daqueles que todo mundo quer ter.";
    var oferta = "Tá com um preço muito bom hoje!";
    return [
      "PROMPT DE VÍDEO — " + nome,
      "",
      "Formato: vídeo vertical 9:16, 10 a 15 segundos, estilo UGC (parece gravado com celular), luz natural, áudio e fala em português do Brasil.",
      "Apresentador(a): " + pf.p + ", olhando para a câmera, expressões naturais.",
      "Cenário: " + pf.c + ".",
      "Ação: " + pf.a + ". Produto: \"" + atual.titulo + "\". O produto deve aparecer nítido, bem iluminado e de perto por pelo menos 3 segundos" + (ds.length ? ", destacando: " + ds.join("; ") : "") + ".",
      "Câmera: começa em plano médio, faz um close no produto no meio do vídeo e volta para o rosto no final.",
      "",
      "Fala (tom " + pf.tom + "):",
      "\"" + pf.h + "! " + nome + ". " + frase + " " + oferta + " Corre lá nos stories do @superrpromosbr pra conferir!\"",
      "",
      "Texto na tela no final: \"Confira nos stories 👉 @superrpromosbr\".",
      "Evitar: mostrar preço na tela, logotipos de lojas, marcas d'água, textos distorcidos, mãos ou dedos deformados, mudanças na aparência do produto."
    ].join("\n");
  }

  /* ---------- gerar ---------- */
  var gerados = { story: false, post: false, prompt: false };
  function preparar(c) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.setLineDash([]); }
  function desenhar() {
    if (!atual) return;
    var loja = LOJAS[atual.loja] || LOJAS.amazon, cupom = atual.tipo === "cupom", c;
    if (gerados.story) {
      H = 1920; c = $("sm-canvas").getContext("2d"); preparar(c);
      fundo(c); cabecalho(c, loja); if (cupom) storyCupom(c, loja); else storyPromo(c, loja);
    }
    if (gerados.post) {
      H = 1350; c = $("sm-post").getContext("2d"); preparar(c);
      fundo(c); cabecalhoPost(c, loja); if (cupom) postCupom(c, loja); else postPromo(c, loja);
      $("sm-legenda").value = gerarLegenda();
    }
    if (gerados.prompt) $("sm-prompt").value = gerarPrompt();
    H = 1920;
  }
  function mostrarSaidas() {
    $("s-story").classList.toggle("on", gerados.story);
    $("s-post").classList.toggle("on", gerados.post);
    $("s-prompt").classList.toggle("on", gerados.prompt);
  }
  $("g-gerar").onclick = function () {
    var sel = { story: $("g-story").checked, post: $("g-post").checked, prompt: $("g-prompt").checked };
    if (!sel.story && !sel.post && !sel.prompt) { $("sm-msg").innerHTML = '<span class="alerta">Marque o que você quer gerar: Story, Post e/ou Prompt.</span>'; return; }
    if ((sel.story || (sel.post && !semPrecoNoPost())) && !validar()) return;
    $("sm-msg").textContent = "";
    gerados = sel; mostrarSaidas(); desenhar();
    setTimeout(function () { var el = document.querySelector("#story-modal .sm-saida.on"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
  };

  function semPrecoNoPost() { return atual && atual.loja === "amazon" && atual.tipo !== "cupom"; }
  function validar() {
    if (atual.tipo === "cupom") {
      if (!$("sm-codigo").value.trim() || !$("sm-valor").value.trim()) { $("sm-msg").innerHTML = '<span class="alerta">Preencha o código e o desconto do cupom.</span>'; return false; }
    } else if (atual.loja !== "amazon" && isNaN(paraNumero($("sm-preco").value))) { $("sm-msg").innerHTML = '<span class="alerta">Digite o preço que está na loja agora.</span>'; $("sm-preco").focus(); return false; }
    if (!$("sm-quando").value.trim()) { $("sm-msg").innerHTML = '<span class="alerta">Preencha a data e hora em que conferiu.</span>'; return false; }
    return true;
  }
  function nomeArquivo(idCanvas) { return (idCanvas === "sm-post" ? "post-" : "story-") + (atual.id || "oferta") + ".png"; }
  function gerarBlob(idCanvas) { return new Promise(function (ok) { $(idCanvas).toBlob(ok, "image/png"); }); }
  function copiar(texto, msg) {
    if (navigator.clipboard) navigator.clipboard.writeText(texto).then(function () { $("sm-msg").textContent = msg; }, function () { prompt("Copie:", texto); });
    else prompt("Copie:", texto);
  }
  modal.addEventListener("click", function (e) {
    if (e.target === modal) { modal.classList.remove("aberto"); return; }
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b) return;
    var idB = b.getAttribute("data-baixar"), idC = b.getAttribute("data-compart"), idT = b.getAttribute("data-copiar-de");
    if (idB) {
      if (!(idB === "sm-post" && semPrecoNoPost()) && !validar()) return;
      gerarBlob(idB).then(function (blob) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nomeArquivo(idB);
        document.body.appendChild(a); a.click(); a.remove();
      });
    } else if (idC) {
      if (!(idC === "sm-post" && semPrecoNoPost()) && !validar()) return;
      gerarBlob(idC).then(function (blob) {
        var arq = new File([blob], nomeArquivo(idC), { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [arq] })) navigator.share({ files: [arq] }).catch(function () {});
        else { $("sm-msg").textContent = "Este aparelho não compartilha direto. Use “Baixar”."; }
      });
    } else if (idT) copiar($(idT).value, "Copiado ✓");
  });
  $("sm-link").onclick = function () { copiar(atual.link, "Link copiado: " + atual.link); };
  $("sm-fechar").onclick = function () { modal.classList.remove("aberto"); };
  ["sm-preco", "sm-de", "sm-forma", "sm-quando", "sm-frase", "sm-codigo", "sm-valor", "sm-regras"].forEach(function (id) { $(id).addEventListener("input", desenhar); $(id).addEventListener("change", desenhar); });

  /* p = oferta do painel; extra = { loja, link }; gerar = { story, post, prompt } (marcados antes de publicar) */
  function abrir(p, extra, gerar) {
    var cupom = p.tipo === "cupom";
    atual = { id: p.id, titulo: p.titulo || "", categoria: p.categoria || "", tipo: cupom ? "cupom" : "promo", loja: (extra && extra.loja) || "amazon", link: (extra && extra.link) || "", api: null };
    modal.className = "aberto " + (cupom ? "m-cupom" : "m-promo");
    $("sm-titulo").textContent = cupom ? "📣 Gerar conteúdo do cupom" : "📣 Gerar conteúdo da promoção";
    $("sm-produto").textContent = p.titulo + " · " + (LOJAS[atual.loja] || LOJAS.amazon).nome;
    $("sm-preco").value = p.preco ? soNumero(p.preco) : ""; $("sm-de").value = ""; $("sm-forma").value = "";
    var amz = atual.loja === "amazon" && !cupom;
    $("sm-preco").readOnly = amz; $("sm-de").readOnly = amz;
    if (amz) { $("sm-preco").value = ""; $("sm-de").value = ""; }
    $("sm-codigo").value = p.cupom || ""; $("sm-valor").value = p.cupomDesconto || ""; $("sm-regras").value = p.cupomRegras || "";
    $("sm-quando").value = quandoTxt(new Date());
    if (p.precoManual && !cupom) { // preço digitado no painel (Mercado Livre, Shopee, Magalu)
      $("sm-preco").value = String(p.precoManual).replace(".", ","); $("sm-de").value = p.precoManualDe ? String(p.precoManualDe).replace(".", ",") : "";
      if (p.precoManualEm) $("sm-quando").value = quandoTxt(new Date(p.precoManualEm));
    }
    $("sm-origem").textContent = amz ? "Amazon: o preço vem só da API oficial (regra do programa). Buscando…" : (p.precoManual && !cupom) ? "Preço digitado no painel (consultado em " + $("sm-quando").value + "). Confira se ainda está igual na loja." : cupom ? "Confira o cupom na loja antes de postar." : "Digite o preço e o “De” que aparecem na loja agora.";
    $("sm-msg").textContent = "";
    gerar = gerar || {};
    $("g-story").checked = !!gerar.story; $("g-post").checked = !!gerar.post; $("g-prompt").checked = !!gerar.prompt;
    gerados = { story: false, post: false, prompt: false }; mostrarSaidas();
    foto = null; fotoUrl = "";
    modal.scrollTop = 0;
    var auto = !!(gerar.story || gerar.post || gerar.prompt);
    function prontoParaGerar() { if (auto && (!(gerar.story || (gerar.post && !semPrecoNoPost())) || !isNaN(paraNumero($("sm-preco").value)) || cupom || atual.loja === "amazon")) { gerados = { story: !!gerar.story, post: !!gerar.post, prompt: !!gerar.prompt }; mostrarSaidas(); } desenhar(); }
    // Amazon com API: preço, "De" e % vêm sozinhos
    var esperaApi = Promise.resolve();
    if (atual.loja === "amazon" && p.asin) {
      var este = atual;
      esperaApi = fetch("/api/produtos?asins=" + encodeURIComponent(p.asin)).then(function (r) { return r.json(); }).then(function (j) {
        var it = j && j.itens && j.itens[0];
        if (este !== atual || !it) return;
        if (!atual.titulo && it.titulo) atual.titulo = it.titulo;
        var esperaFoto = (it.imagem && !foto) ? carregarFoto(it.imagem) : null;
        if (it.preco && !cupom) {
          atual.api = { preco: it.preco, precoAntigo: it.precoAntigo, desconto: it.desconto };
          $("sm-preco").value = soNumero(it.preco);
          $("sm-de").value = it.precoAntigo ? soNumero(it.precoAntigo) : "";
          $("sm-quando").value = quandoTxt(j.atualizadoEm ? new Date(j.atualizadoEm) : new Date());
          $("sm-origem").textContent = "✓ Preço" + (it.precoAntigo ? ", preço anterior e desconto" : "") + " vieram da API da Amazon (" + $("sm-quando").value + ").";
        }
        if (!it.preco && !cupom) $("sm-origem").textContent = "A API da Amazon não informou preço para este produto agora: o story sai com “Veja o preço no link” (sem preço).";
        return esperaFoto;
      }).catch(function () {});
    }
    Promise.all([fontesProntas(), carregarFoto(p.imagem), carregarLogo(), esperaApi]).then(prontoParaGerar);
    setTimeout(function () { (cupom ? $("sm-codigo") : $("sm-preco")).focus(); }, 100);
  }
  window.StoryGen = { abrir: abrir };
})();
