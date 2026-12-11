/*
  CONEXÃO COM A API OFICIAL DA AMAZON (Creators API)
  ---------------------------------------------------
  Só é usada no "Modo API". Roda no servidor da Cloudflare Pages
  (Pages Functions) — suas chaves NUNCA aparecem para o visitante.

  Configure na Cloudflare: seu projeto > Settings > Variables and Secrets
    CREATORS_CLIENT_ID      -> Credential ID gerado em Associados > Ferramentas > Creators API
    CREATORS_CLIENT_SECRET  -> Credential Secret (marque como "Secret")
    AMAZON_TAG              -> zerumigo0d-20 (opcional; esse já é o padrão)

  Rotas:
    GET /api/produtos?status=1         -> diz se as chaves estão configuradas
    GET /api/produtos?asins=B0X,B0Y    -> dados de até 10 produtos (título, imagem, preço, link)
    GET /api/produtos?teste=1          -> testa de verdade a conexão com a Amazon (sem cache)
    GET /api/produtos?resolver=URL     -> descobre o código (ASIN) de um link curto link.amazon / amzn.to

  Regras seguidas: preço guardado no máximo 30 min (a Amazon permite até 1h), imagem nunca é
  copiada — o site sempre mostra o endereço que a API devolve.
*/
const API_URL = "https://creatorsapi.amazon/catalog/v1/getItems";
const MARKETPLACE = "www.amazon.com.br";
const CACHE_SEGUNDOS = 1800; // 30 min: preço sempre com menos de 1h

let tokenCache = { valor: null, expira: 0, versao: "" };

// Credenciais novas (versão 3.1, Login with Amazon) e antigas (2.1, Cognito) — ambas da região NA, que inclui o Brasil.
// Se CREATORS_VERSION não for informado, tenta 3.1 e, se a Amazon recusar, tenta 2.1.
async function tokenV3(id, segredo) {
  const r = await fetch("https://api.amazon.com/auth/o2/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "client_credentials", client_id: id, client_secret: segredo, scope: "creatorsapi::default" })
  });
  return { ok: r.ok, status: r.status, texto: await r.text() };
}
async function tokenV2(id, segredo) {
  const r = await fetch("https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "Authorization": "Basic " + btoa(id + ":" + segredo) },
    body: "grant_type=client_credentials&scope=creatorsapi/default"
  });
  return { ok: r.ok, status: r.status, texto: await r.text() };
}
async function pegarToken(env) {
  if (tokenCache.valor && Date.now() < tokenCache.expira) return tokenCache;
  const id = String(env.CREATORS_CLIENT_ID || "").trim(), segredo = String(env.CREATORS_CLIENT_SECRET || "").trim();
  const pedida = String(env.CREATORS_VERSION || "").trim();
  const ordem = pedida.startsWith("2") ? ["2.1"] : pedida.startsWith("3") ? ["3.1"] : ["3.1", "2.1"];
  let ultimo = null;
  for (const v of ordem) {
    const r = v === "2.1" ? await tokenV2(id, segredo) : await tokenV3(id, segredo);
    if (r.ok) {
      const j = JSON.parse(r.texto);
      tokenCache = { valor: j.access_token, versao: v, expira: Date.now() + ((j.expires_in || 3600) - 120) * 1000 };
      return tokenCache;
    }
    ultimo = r;
  }
  throw new Error("Falha ao autenticar na Amazon (" + ultimo.status + "): " + ultimo.texto.slice(0, 300));
}

// A resposta pode vir como itemsResult.items / itemResults.items / ItemsResult.Items: procura a lista de itens com ASIN
function acharItens(j) {
  const diretos = [j.itemsResult, j.itemResults, j.ItemsResult].filter(Boolean).map((x) => x.items || x.Items).find(Array.isArray);
  if (diretos) return diretos;
  let achado = [];
  (function busca(o, n) {
    if (!o || typeof o !== "object" || n > 4 || achado.length) return;
    for (const v of Object.values(o)) {
      if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && (v[0].asin || v[0].ASIN)) { achado = v; return; }
      busca(v, n + 1);
    }
  })(j, 0);
  return achado;
}
function simplificar(item) {
  const listing = (((item.offersV2 || {}).listings) || [])[0] || {};
  const preco = listing.price || {};
  const money = preco.money || {};
  const base = (preco.savingBasis || {}).money || {};
  const savings = preco.savings || {};
  const img = ((item.images || {}).primary || {});
  const listas = ((item.offersV2 || {}).listings) || [];
  return {
    asin: item.asin,
    titulo: ((item.itemInfo || {}).title || {}).displayValue || "",
    imagem: (img.large || img.medium || img.small || {}).url || "",
    preco: money.displayAmount || "",
    precoValor: typeof money.amount === "number" ? money.amount : null,
    precoAntigo: base.displayAmount || "",
    precoAntigoValor: typeof base.amount === "number" ? base.amount : null,
    desconto: savings.percentage || 0,
    temOferta: listas.length > 0, // false = a Amazon não tem oferta ativa (sem estoque / sem vendedor em destaque)
    link: item.detailPageURL || ""
  };
}

function json(dados, status, cacheSeg) {
  return new Response(JSON.stringify(dados), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheSeg ? "public, max-age=300, s-maxage=" + cacheSeg : "no-store"
    }
  });
}

function asinDeUrl(u) {
  const m = String(u || "").match(/\/(?:dp|gp\/product|gp\/aw\/d|product)\/([A-Z0-9]{10})/i);
  return m ? m[1].toUpperCase() : "";
}
// Segue os redirecionamentos de um link curto da Amazon (só domínios da Amazon) até achar o ASIN
async function resolver(link, passos) {
  passos = passos || [];
  let atual = link;
  for (let i = 0; i < 5; i++) {
    let u;
    try { u = new URL(atual); } catch (e) { return ""; }
    if (!/(^|\.)(link\.amazon|amzlinks\.in|amzn\.to|amazon\.com\.br|a\.co)$/i.test(u.hostname)) return "";
    const achado = asinDeUrl(u.pathname);
    if (achado) return achado;
    const r = await fetch(u.toString(), { method: "GET", redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (SuperPromosBR link checker)" } });
    const prox = r.headers.get("location");
    passos.push(r.status + " " + u.hostname + " -> " + String(prox || "").slice(0, 120));
    if (!prox) {
      // alguns links curtos respondem com uma página que contém o endereço do produto
      const corpo = (await r.text()).slice(0, 50000);
      const m = corpo.match(/amazon\.com\.br\/[^"'\s<>]*?\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      return m ? m[1].toUpperCase() : "";
    }
    atual = new URL(prox, u).toString();
  }
  return asinDeUrl(atual);
}
function erroAmigavel(status, texto) {
  if (/AssociateNotEligible|NotEligible/i.test(texto)) return "Sua conta ainda não foi liberada pela Amazon para a API (exige 10 vendas qualificadas nos últimos 30 dias; a análise pode levar até 48h).";
  if (status === 401 || /invalid_client|Unauthorized/i.test(texto)) return "Chaves recusadas pela Amazon. Confira CREATORS_CLIENT_ID e CREATORS_CLIENT_SECRET na Cloudflare.";
  return "A Amazon recusou o pedido (" + status + ").";
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const configurado = !!(env.CREATORS_CLIENT_ID && env.CREATORS_CLIENT_SECRET);

  if (url.searchParams.get("status")) return json({ configurado });
  if (url.searchParams.get("resolver")) {
    const passos = [];
    try { const asin = await resolver(url.searchParams.get("resolver"), passos); return json({ asin, passos }); }
    catch (e) { return json({ asin: "", erro: String(e.message || e) }); }
  }
  if (!configurado) return json({ erro: "API não configurada. Adicione CREATORS_CLIENT_ID e CREATORS_CLIENT_SECRET na Cloudflare." }, 503);

  // busca por palavras (usada no painel para sugerir produtos): ?buscar=fone+bluetooth
  if (url.searchParams.get("buscar")) {
    const q = url.searchParams.get("buscar").slice(0, 80);
    const cacheB = caches.default, chaveB = new Request(url.origin + "/api/produtos?v=1&buscar=" + encodeURIComponent(q.toLowerCase()));
    const hit = await cacheB.match(chaveB);
    if (hit) return hit;
    try {
      const r = await buscarAmazon(env, q);
      if (r.erroAmazon) return json(r.erroAmazon, 200);
      const resp = json({ atualizadoEm: new Date().toISOString(), itens: r.itens, erros: r.erros }, 200, CACHE_SEGUNDOS);
      if (r.itens.length) context.waitUntil(cacheB.put(chaveB, resp.clone()));
      return resp;
    } catch (e) { return json({ erro: String(e.message || e) }, 500); }
  }

  const teste = !!url.searchParams.get("teste");
  const asins = (teste ? "B0DXR7GNWJ" : (url.searchParams.get("asins") || ""))
    .split(",").map((s) => s.trim().toUpperCase()).filter((s) => /^[A-Z0-9]{10}$/.test(s));
  const unicos = [...new Set(asins)].slice(0, 10);
  if (!unicos.length) return json({ erro: "Informe ?asins=CODIGO (até 10, separados por vírgula)." }, 400);

  // cache na borda da Cloudflare (economiza chamadas à Amazon)
  const cache = caches.default;
  const chave = new Request(url.origin + "/api/produtos?v=2&asins=" + unicos.sort().join(","));
  const emCache = teste ? null : await cache.match(chave);
  if (emCache) return emCache;

  try {
    const res = await consultarAmazon(env, unicos);
    if (res.erroAmazon) return json(res.erroAmazon, 200); // 200: a Cloudflare troca respostas 502 pela página de erro dela
    const itens = res.itens;
    if (teste) return json({ ok: itens.length > 0, exemplo: itens[0] || null, erros: res.erros });
    const resp = json({ atualizadoEm: new Date().toISOString(), itens, erros: res.erros }, 200, CACHE_SEGUNDOS);
    if (itens.length) context.waitUntil(cache.put(chave, resp.clone()));
    return resp;
  } catch (e) {
    const m = String(e.message || e);
    return json({ erro: /autenticar/.test(m) ? erroAmigavel(401, m) : m, detalhe: m.slice(0, 300) }, 500);
  }
}

/* Consulta até 10 ASINs na Creators API. Usado por /api/produtos e /api/precos. */
export async function consultarAmazon(env, unicos) {
    const tk = await pegarToken(env);
    const tag = env.AMAZON_TAG || "superrpromosbr-20"; // ID de rastreamento do site
    const r = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + tk.valor + (tk.versao === "2.1" ? ", Version 2.1" : ""),
        "Content-Type": "application/json",
        "x-marketplace": MARKETPLACE
      },
      body: JSON.stringify({
        itemIds: unicos,
        itemIdType: "ASIN",
        marketplace: MARKETPLACE,
        partnerTag: tag,
        resources: ["itemInfo.title", "images.primary.large", "offersV2.listings.price"]
      })
    });
    const texto = await r.text();
    if (!r.ok) return { erroAmazon: { erro: erroAmigavel(r.status, texto), statusAmazon: r.status, detalhe: texto.slice(0, 500) } };
    const j = JSON.parse(texto);
    return { itens: acharItens(j).map(simplificar), erros: j.errors || [] };
}

/* Busca por palavras na Creators API (searchItems): até 10 resultados. */
export async function buscarAmazon(env, palavras) {
  const tk = await pegarToken(env);
  const tag = env.AMAZON_TAG || "superrpromosbr-20";
  const r = await fetch(API_URL.replace("getItems", "searchItems"), {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + tk.valor + (tk.versao === "2.1" ? ", Version 2.1" : ""),
      "Content-Type": "application/json",
      "x-marketplace": MARKETPLACE
    },
    body: JSON.stringify({
      keywords: palavras,
      marketplace: MARKETPLACE,
      partnerTag: tag,
      itemCount: 10,
      resources: ["itemInfo.title", "images.primary.large", "offersV2.listings.price"]
    })
  });
  const texto = await r.text();
  if (!r.ok) return { erroAmazon: { erro: erroAmigavel(r.status, texto), statusAmazon: r.status, detalhe: texto.slice(0, 500) } };
  const j = JSON.parse(texto);
  return { itens: acharItens(j).map(simplificar), erros: j.errors || [] };
}
