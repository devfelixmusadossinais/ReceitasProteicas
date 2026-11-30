// Pesquisa por nome, ingrediente e categoria. Igual no telemóvel e no servidor.
export const limpa = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const VAZIAS = new Set('a o as os um uma uns umas de do da dos das e em no na nos nas com sem para por que qual quais eu tu me te se tenho tens ter posso podes fazer faco faz quero queria hoje aqui casa so tambem mais receita receitas algo alguma coisa como usar trocar troca lugar vez meu minha ao sei esta estao ha ou isto isso'.split(' '));
const raiz = (p) => (p.length > 4 ? p.replace(/oes$/, 'ao').replace(/s$/, '') : p);
export const palavras = (q) => limpa(q).split(/[^a-z0-9]+/).filter((p) => p.length > 1 && !VAZIAS.has(p)).map(raiz);
const ind = new WeakMap();
const indice = (r) => {
  if (!ind.has(r)) { const w = (s) => ' ' + limpa(s).split(/[^a-z0-9]+/).map(raiz).join(' '); ind.set(r, { n: w(r.nome), i: w(r.ingredientes.map((x) => x.nome).join(' ')), c: w(r.categoria + ' ' + r.etiquetas.join(' ') + ' ' + r.livro) }); }
  return ind.get(r);
};
export function procura(receitas, q, max = 400, todas = false) {
  const ps = palavras(q); if (!ps.length) return [];
  const sai = [];
  for (const r of receitas) {
    const x = indice(r); let n = 0, ok = 0;
    for (const p of ps) { const v = x.n.includes(' ' + p) ? 6 : x.i.includes(' ' + p) ? 4 : x.c.includes(' ' + p) ? 2 : 0; if (v) ok++; n += v; }
    if (ok && (!todas || ok === ps.length)) sai.push([ok * 10 + n, r]);
  }
  return sai.sort((a, b) => b[0] - a[0]).slice(0, max).map((x) => x[1]);
}
