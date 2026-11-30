// Liga o servidor da app ao Netlify. Compradores e sessão ficam no Netlify Blobs; as chaves, nas variáveis do site.
import { getStore } from '@netlify/blobs';
import { onRequest } from './rotas.mjs';
import { PRODUTO_HOTMART } from './config.mjs';

const loja = () => {
  const s = getStore({ name: 'cozinha-perfeita', consistency: 'strong' });
  return {
    async get(k, t) { const v = await s.get(k, { type: 'json' }); if (!v || (v.ate && v.ate < Date.now())) return null; return t === 'json' ? JSON.parse(v.v) : v.v; },
    async put(k, v, o) { await s.setJSON(k, { v, ate: o?.expirationTtl ? Date.now() + o.expirationTtl * 1000 : 0 }); },
  };
};
let segredo;
async function pegaSegredo() {
  if (segredo) return segredo;
  const s = getStore({ name: 'cozinha-sistema', consistency: 'strong' });
  let v = await s.get('segredo');
  if (!v) { await s.set('segredo', [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join(''), { onlyIfNew: true }); v = await s.get('segredo'); }
  return (segredo = v);
}
export default async (request, context) => {
  try {
    const e = process.env, env = { CLIENTES: loja(), SEGREDO_SESSAO: await pegaSegredo(), PRODUTO_HOTMART, HOTTOK: e.HOTTOK, ANTHROPIC_API_KEY: e.CHAVE_IA, MODELO_IA: e.MODELO_IA, LIMITE_IA: e.LIMITE_IA, IP: context?.ip };
    return await onRequest({ request, env, params: { rota: new URL(request.url).pathname.replace(/^\/cozinha\/api\/?/, '').split('/') } });
  } catch (err) {
    console.error(err?.name, err?.message);
    return new Response('{"erro":"servidor"}', { status: 500, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
};
export const config = { path: '/cozinha/api/*' };
