/*
  Lista de preços para programas de monitoramento (radar de preços).
  GET /api/precos            -> JSON com todas as ofertas publicadas no site e o preço atual
  GET /api/precos?formato=csv -> a mesma lista em CSV (abre no Excel / Google Planilhas)

  - Amazon: preço consultado na API oficial (Creators API) na hora, com data/hora da consulta.
    A resposta fica guardada na Cloudflare por no máximo 30 minutos (a Amazon permite até 1 hora).
  - Mercado Livre, Shopee e Magalu: não têm API de preço ligada ao site -> preco = null.
  - Nada é gravado no site: quem consulta (ex.: o radar) guarda o histórico no próprio banco de dados.
*/
import { consultarAmazon } from "./produtos.js";

const CACHE_SEGUNDOS = 1800;

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const csv = (url.searchParams.get("formato") || "").toLowerCase() === "csv";

  const cache = caches.default;
  const chave = new Request(url.origin + "/api/precos?v=1" + (csv ? "&formato=csv" : ""));
  const emCache = await cache.match(chave);
  if (emCache) return emCache;

  const bruto = await env.OFERTAS.get("produtos");
  const ofertas = (bruto ? JSON.parse(bruto) : []).filter((p) => !p.oculto);
  const agora = new Date().toISOString();
  const site = url.origin;

  // consulta a Amazon em lotes de 10
  const asins = [...new Set(ofertas.filter((p) => p.asin && (p.loja || "amazon") === "amazon").map((p) => p.asin))];
  const daAmazon = {}, erros = [];
  let erroGeral = "";
  if (env.CREATORS_CLIENT_ID && env.CREATORS_CLIENT_SECRET) {
    for (let i = 0; i < asins.length; i += 10) {
      try {
        const r = await consultarAmazon(env, asins.slice(i, i + 10));
        if (r.erroAmazon) { erroGeral = r.erroAmazon.erro; break; }
        r.itens.forEach((it) => { daAmazon[it.asin] = it; });
        (r.erros || []).forEach((e) => erros.push(e.message || String(e)));
      } catch (e) { erroGeral = String(e.message || e); break; }
    }
  } else erroGeral = "API da Amazon não configurada";

  const itens = ofertas.map((p) => {
    const loja = p.loja || "amazon";
    const base = {
      id: p.id, titulo: p.titulo, loja, categoria: p.categoria || "",
      asin: p.asin || null,
      pagina: site + "/p/" + encodeURIComponent(p.id),
      postadoEm: p.data || null,
      tipo: p.tipo === "cupom" ? "cupom" : "oferta",
      cupom: p.cupom || null
    };
    if (loja !== "amazon" && p.precoManual && p.precoManualEm) return Object.assign(base, { preco: parseFloat(p.precoManual), precoTexto: "R$ " + String(p.precoManual).replace(".", ","), precoAntigo: p.precoManualDe ? parseFloat(p.precoManualDe) : null, desconto: p.precoManualDe ? Math.round((1 - p.precoManual / p.precoManualDe) * 100) : 0, disponivel: true, consultadoEm: p.precoManualEm, motivo: "preço digitado no painel (consultado na loja)" });
    if (loja !== "amazon") return Object.assign(base, { preco: null, precoTexto: "", precoAntigo: null, desconto: 0, disponivel: null, consultadoEm: null, motivo: "loja sem API de preço" });
    const it = p.asin ? daAmazon[p.asin] : null;
    if (!it) return Object.assign(base, { preco: null, precoTexto: "", precoAntigo: null, desconto: 0, disponivel: null, consultadoEm: null, motivo: !p.asin ? "oferta sem código do produto (ASIN)" : (erroGeral || "a Amazon não retornou este produto") });
    return Object.assign(base, {
      preco: it.precoValor, precoTexto: it.preco, precoAntigo: it.precoAntigoValor, desconto: it.desconto || 0,
      disponivel: !!it.preco, consultadoEm: agora,
      linkLoja: it.link || null,
      motivo: it.preco ? "" : (it.temOferta ? "a Amazon não informou o preço" : "sem oferta ativa na Amazon agora (sem estoque ou sem vendedor em destaque)")
    });
  });

  const corpo = {
    atualizadoEm: agora,
    fonte: "Super Promos BR — preços da Amazon pela Creators API",
    aviso: "Preços válidos na data/hora de consulta (consultadoEm) e sujeitos a alteração.",
    total: itens.length,
    comPreco: itens.filter((i) => i.preco !== null).length,
    erro: erroGeral || undefined,
    erros: erros.length ? erros : undefined,
    itens
  };

  let resp;
  if (csv) {
    const cols = ["id", "titulo", "loja", "asin", "preco", "precoAntigo", "desconto", "disponivel", "consultadoEm", "pagina", "motivo"];
    const esc = (v) => { v = v === null || v === undefined ? "" : String(v); return /[";\n,]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const linhas = [cols.join(";")].concat(itens.map((i) => cols.map((c) => esc(c === "preco" || c === "precoAntigo" ? (i[c] === null ? "" : String(i[c]).replace(".", ",")) : i[c])).join(";")));
    resp = new Response("﻿" + linhas.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'inline; filename="precos-superpromos.csv"' } });
  } else {
    resp = new Response(JSON.stringify(corpo, null, 1), { headers: { "Content-Type": "application/json; charset=utf-8" } });
  }
  resp.headers.set("Cache-Control", "public, max-age=300, s-maxage=" + CACHE_SEGUNDOS);
  resp.headers.set("Access-Control-Allow-Origin", "*");
  if (!erroGeral) context.waitUntil(cache.put(chave, resp.clone()));
  return resp;
}
