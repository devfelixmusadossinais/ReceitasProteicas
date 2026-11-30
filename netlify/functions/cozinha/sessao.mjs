// Sessão assinada (HMAC). Nada de palavras-passe: entra-se com o e-mail da compra.
const enc = new TextEncoder();
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const chave = (env) => crypto.subtle.importKey('raw', enc.encode(env.SEGREDO_SESSAO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
export const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
export const normaliza = (e) => String(e || '').trim().toLowerCase();
export async function idDe(email) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(normaliza(email)))); }
export async function cria(env, id) {
  const p = b64(enc.encode(JSON.stringify({ id, exp: Date.now() + 180 * 864e5 })));
  return p + '.' + b64(await crypto.subtle.sign('HMAC', await chave(env), enc.encode(p)));
}
export const cookie = (v, s = 180 * 86400) => `cp_sessao=${v}; Path=/cozinha/; HttpOnly; Secure; SameSite=Lax; Max-Age=${s}`;
export async function le(req, env) {
  if (!env.SEGREDO_SESSAO || !env.CLIENTES) return null;
  const m = /(?:^|;\s*)cp_sessao=([^;]+)/.exec(req.headers.get('cookie') || ''); if (!m) return null;
  try {
    const [p, a] = m[1].split('.');
    if (!(await crypto.subtle.verify('HMAC', await chave(env), un64(a), enc.encode(p)))) return null;
    const d = JSON.parse(new TextDecoder().decode(un64(p)));
    if (d.exp < Date.now()) return null;
    const c = await env.CLIENTES.get('c:' + d.id, 'json');
    return c && c.ativo ? d.id : null;
  } catch { return null; }
}
// Contador simples por janela: trava abusos sem guardar dados pessoais.
export async function conta(env, k, limite, seg) {
  const n = Number(await env.CLIENTES.get(k)) || 0;
  if (n >= limite) return false;
  await env.CLIENTES.put(k, String(n + 1), { expirationTtl: seg }); return true;
}
