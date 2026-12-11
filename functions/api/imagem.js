/*
  Repassa a foto do produto (Amazon / Mercado Livre / Shopee / Magalu) para o gerador de Story do painel.
  O navegador só consegue montar a imagem do story com fotos do próprio site; por isso
  a foto passa por aqui. Nada é guardado: a foto é buscada na loja na hora.
  GET /api/imagem?url=https://m.media-amazon.com/images/I/....jpg
*/
const PERMITIDOS = /^(m\.media-amazon\.com|images-na\.ssl-images-amazon\.com|images-amazon\.com|([a-z0-9-]+\.)*mlstatic\.com|([a-z0-9-]+\.)*susercontent\.com|([a-z0-9-]+\.)*shopee\.com\.br|([a-z0-9-]+\.)*mlcdn\.com\.br|([a-z0-9-]+\.)*magazineluiza\.com\.br)$/i;

export async function onRequestGet({ request }) {
  const alvo = new URL(request.url).searchParams.get("url") || "";
  let u;
  try { u = new URL(alvo); } catch (e) { return new Response("URL inválida", { status: 400 }); }
  if (u.protocol !== "https:" || !PERMITIDOS.test(u.hostname)) return new Response("Endereço não permitido", { status: 403 });
  const r = await fetch(u.toString(), { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow" });
  const tipo = r.headers.get("content-type") || "";
  if (!r.ok || !tipo.startsWith("image/")) return new Response("Imagem não encontrada", { status: 404 });
  return new Response(r.body, {
    headers: { "Content-Type": tipo, "Cache-Control": "private, max-age=3600", "Access-Control-Allow-Origin": "*" }
  });
}
