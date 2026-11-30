import Anthropic from '@anthropic-ai/sdk';
import receitas from './dados/receitas.json';
import livros from './dados/livros.json';
import aulas from './dados/aulas.json';
import novidades from './dados/novidades.json';
import { json, normaliza, idDe, cria, cookie, le, conta } from './sessao.mjs';
import { PROMPT } from './prompt.mjs';
import { procura } from './procura.mjs';

export async function onRequest({ request, env, params }) {
  const rota = [].concat(params.rota || []).join('/'), post = request.method === 'POST';
  if (!env.CLIENTES || !env.SEGREDO_SESSAO) return json({ erro: 'configurar' }, 503);

  // Hotmart avisa aqui cada compra e cada devolução. Só aceita com o hottok certo e só o produto da app.
  if (rota === 'hotmart' && post) {
    if (!env.HOTTOK || request.headers.get('x-hotmart-hottok') !== env.HOTTOK) return json({ erro: 'negado' }, 401);
    const b = await request.json().catch(() => null), d = b?.data;
    if (!env.PRODUTO_HOTMART || String(d?.product?.id) !== String(env.PRODUTO_HOTMART)) return json({ ok: true, ignorado: true });
    const email = normaliza(d?.buyer?.email), tx = d?.purchase?.transaction, quando = Number(b.creation_date) || Date.now();
    if (!email || !tx) return json({ erro: 'dados' }, 400);
    const abre = ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE'].includes(b.event), fecha = ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED'].includes(b.event);
    if (!abre && !fecha) return json({ ok: true, ignorado: true });
    const k = 'c:' + (await idDe(email)), c = (await env.CLIENTES.get(k, 'json')) || { tx: {} };
    const ant = c.tx[tx];
    // Aviso atrasado não reabre compra devolvida.
    if (!(ant && ant.fechada && abre) && !(ant && ant.quando > quando)) c.tx[tx] = { fechada: fecha, quando };
    c.ativo = Object.values(c.tx).some((x) => !x.fechada);
    await env.CLIENTES.put(k, JSON.stringify(c)); return json({ ok: true });
  }
  // Pedidos que mudam alguma coisa só da própria app.
  if (post && request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return json({ erro: 'origem' }, 403);
  if (rota === 'entrar' && post) {
    const ip = env.IP || 'local';
    if (!(await conta(env, 'ip:' + (await idDe(ip)), 20, 3600))) return json({ erro: 'limite' }, 429);
    const { email } = await request.json().catch(() => ({})), e = normaliza(email);
    if (!/^\S+@\S+\.\S+$/.test(e) || e.length > 200) return json({ erro: 'email' }, 400);
    const id = await idDe(e), c = await env.CLIENTES.get('c:' + id, 'json');
    if (!c?.ativo) return json({ erro: 'sem-acesso' }, 403);
    return json({ ok: true }, 200, { 'set-cookie': cookie(await cria(env, id)) });
  }
  if (rota === 'sair' && post) return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  const id = await le(request, env);
  if (!id) return json({ erro: 'sessao' }, 401);
  if (rota === 'conteudo') return json({ receitas, livros, aulas, novidades, ia: !!env.ANTHROPIC_API_KEY });
  if (rota === 'assistente' && post) {
    if (!env.ANTHROPIC_API_KEY) return json({ erro: 'ia-desligada' }, 503);
    if (!(await conta(env, `ia:${id}:${new Date().toISOString().slice(0, 10)}`, Number(env.LIMITE_IA) || 20, 90000))) return json({ erro: 'limite' }, 429);
    const b = await request.json().catch(() => ({}));
    const hist = (Array.isArray(b.mensagens) ? b.mensagens : []).slice(-9).filter((m) => ['user', 'assistant'].includes(m?.role) && typeof m.content === 'string' && m.content.trim()).map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
    while (hist.length && hist[0].role !== 'user') hist.shift();
    const ult = hist.at(-1);
    if (!ult || ult.role !== 'user') return json({ erro: 'mensagem' }, 400);
    const ficha = (r) => `${r.nome} | ${r.rende} | ${r.tempo} min | ${r.ingredientes.map((i) => `${i.g} ${i.un} ${i.nome}`).join(', ')} | alergénios: ${r.alergenios.join(', ') || 'nenhum assinalado'} | por porção: ${r.macros.kcal} kcal, P ${r.macros.proteina}, H ${r.macros.hidratos}, G ${r.macros.gordura}`;
    const aberta = receitas.find((r) => r.id === b.receita);
    const ctx = `<receitas_da_app>\n${procura(receitas, ult.content, 10).map(ficha).join('\n')}\n</receitas_da_app>` + (aberta ? `\n<receita_aberta>\n${ficha(aberta)}\nPassos: ${aberta.passos.join(' ')}\nPonto: ${aberta.ponto}\nTrocas: ${aberta.substituicoes.join('; ')}\n</receita_aberta>` : '');
    ult.content = `${ctx}\n\n${ult.content}`;
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 60000 });
    try {
      const r = await client.beta.messages.create({ model: env.MODELO_IA || 'claude-opus-5-5', max_tokens: 4000, output_config: { effort: 'low' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', system: PROMPT, messages: hist });
      const t = r.stop_reason === 'refusal' ? '' : r.content.filter((x) => x.type === 'text').map((x) => x.text).join('').trim();
      return json({ texto: t || 'Nisso não te consigo ajudar. Queres uma ideia de receita com o que tens em casa?' });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) return json({ erro: 'ocupada' }, 503);
      if (e instanceof Anthropic.APIError) return json({ erro: 'ia' }, 502);
      throw e;
    }
  }
  return json({ erro: 'nao-existe' }, 404);
}
