import { procura, limpa } from '/cozinha/procura.js';
const app = document.getElementById('app');
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const guarda = { le(k, d) { try { return JSON.parse(localStorage.getItem('cp_' + k)) ?? d; } catch { return d; } }, poe(k, v) { try { localStorage.setItem('cp_' + k, JSON.stringify(v)); } catch {} } };
const I = { casa: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', livro: '<path d="M5 3h13a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1zM4 18a2 2 0 0 1 2-2h13"/>', aula: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>', chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', cor: '<path d="M12 20S3.5 15 3.5 8.8A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.4C20.5 15 12 20 12 20z"/>', lupa: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', volta: '<path d="M15 5l-7 7 7 7"/>', env: '<path d="M4 12h15M13 6l6 6-6 6"/>', troca: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>', alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>' };
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
let D = null, R = {}, favs = new Set(guarda.le('favs', [])), conversa = [], abertaId = '', desliga = 0;
const num = (x) => (Math.round(x * 10) / 10).toLocaleString('pt-PT');
const qtd = (x) => (x >= 20 ? Math.round(x).toLocaleString('pt-PT') : num(x));
const favBt = (r) => `<button class="fav" data-fav="${e(r.id)}" aria-pressed="${favs.has(r.id)}" aria-label="Guardar ${e(r.nome)} nos favoritos">${ic('cor')}</button>`;
const item = (r) => `<div class="item"><a href="#/receita/${e(r.id)}"><img src="/cozinha/${e(r.foto)}" alt="" loading="lazy" width="84" height="84"><div><h3>${e(r.nome)}</h3><small>${e(r.categoria)}, ${r.tempo} min</small></div></a>${favBt(r)}</div>`;
const aulaItem = (a) => `<div class="item"><a href="#/aula/${e(a.id)}"><img src="/cozinha/${e(a.foto)}" alt="" loading="lazy" width="84" height="84"><div><h3>${e(a.titulo)}</h3><small>${Math.ceil(a.segundos / 60)} min${a.video ? '' : ', passo a passo escrito'}</small></div></a></div>`;
const livroCard = (l) => `<a href="#/livro/${e(l.id)}"><img src="/cozinha/${e(l.foto)}" alt="" loading="lazy"><h3>${e(l.titulo)}</h3><small>${l.total} receitas</small></a>`;
const cab = (t, v = true) => `<div class="cab ${v ? '' : 's'}">${v ? `<button data-volta aria-label="Voltar">${ic('volta')}</button>` : ''}<h1 style="font-size:24px">${e(t)}</h1></div>`;
const busca = (v = '') => `<form class="busca" data-busca role="search">${ic('lupa')}<input type="search" name="q" value="${e(v)}" placeholder="Nome, ingrediente ou categoria" aria-label="Pesquisar receitas" autocomplete="off" enterkeyhint="search"></form>`;
function nav(a) { return `<nav aria-label="Menu">${[['', 'casa', 'Início'], ['livros', 'livro', 'Livros'], ['aulas', 'aula', 'Aulas'], ['assistente', 'chat', 'Assistente'], ['favoritos', 'cor', 'Favoritos']].map(([h, i, t]) => `<a href="#/${h}" ${a === h ? 'aria-current="page"' : ''}>${ic(i)}${t}</a>`).join('')}</nav>`; }
function poe(html, a) { app.innerHTML = `<main>${html}</main>` + nav(a); }
async function api(rota, corpo) {
  const r = await fetch('/cozinha/api/' + rota, corpo === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const d = await r.json().catch(() => ({ erro: 'ligacao' })); return { s: r.status, ...d };
}

const BV = [['fotos/ob-m1-0.webp', 'O que é que eu faço hoje?', 'Escreve um ingrediente, por exemplo frango, e vê tudo o que podes fazer com ele. Os teus livros estão todos aqui.', 'Continuar'],
  ['fotos/ob-a1-2.webp', 'Será que este ponto está certo?', 'Cada receita diz-te como reconhecer o ponto e que trocas podes fazer. As aulas levam-te passo a passo.', 'Continuar'],
  ['fotos/ob-p2-0.webp', 'Posso trocar este ingrediente?', 'Pergunta à assistente e diz-lhe o que tens em casa. Ela é uma inteligência artificial e só trata de cozinha.', 'Entrar na cozinha']];
function boasVindas(i = 0) {
  const [f, t, p, b] = BV[i];
  app.innerHTML = `<section class="bv"><img src="/cozinha/${f}" alt=""><div><h1>${t}</h1><p>${p}</p><div class="fim"><div class="bolas" aria-label="Ecrã ${i + 1} de 3">${BV.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><button class="bt" id="seg">${b}</button>${i < 2 ? '<button class="pular" id="pul">Saltar</button>' : ''}</div></div></section>`;
  const fim = () => { guarda.poe('bv', 1); location.hash = '#/'; rota(); };
  document.getElementById('seg').onclick = () => (i < 2 ? boasVindas(i + 1) : fim());
  const p2 = document.getElementById('pul'); if (p2) p2.onclick = fim;
}
function entrar() {
  app.innerHTML = `<section class="bv ent"><img src="/cozinha/fotos/ob-m2-1.webp" alt=""><div><h1>Cozinha Perfeita</h1><p>Torna tudo mais fácil de encontrar, aprender e pôr em prática.</p><form class="fim" novalidate><div><label for="em">O e-mail da tua compra</label><input id="em" type="email" inputmode="email" autocomplete="email" placeholder="nome@exemplo.pt" required><p class="erro" role="alert" hidden></p><button class="bt">Entrar</button></div></form></div></section>`;
  const f = app.querySelector('form'), er = app.querySelector('.erro'), bt = app.querySelector('.bt');
  f.onsubmit = async (ev) => {
    ev.preventDefault(); er.hidden = true; bt.disabled = true; bt.textContent = 'A entrar…';
    const r = await api('entrar', { email: document.getElementById('em').value }).catch(() => ({ erro: 'ligacao' }));
    if (r.ok) return arranca();
    er.textContent = { email: 'Confirma o e-mail: parece incompleto.', 'sem-acesso': 'Não encontrámos uma compra ativa com este e-mail. Usa o mesmo que escreveste no pagamento.', limite: 'Muitas tentativas seguidas. Volta a tentar daqui a uma hora.', configurar: 'A app ainda está a ser preparada. Volta daqui a pouco.' }[r.erro] || 'Sem ligação à internet. Verifica e tenta outra vez.';
    er.hidden = false; bt.disabled = false; bt.textContent = 'Entrar';
  };
}
async function sair() {
  await api('sair', {}).catch(() => {}); try { localStorage.removeItem('cp_dados'); } catch {}
  D = null; conversa = []; location.hash = '#/'; entrar();
}
const T = {
  inicio() {
    const fav = [...favs].map((k) => R[k]).filter(Boolean).slice(-3).reverse(), h = new Date(), dia = Math.floor(h / 864e5);
    const hora = h.getHours(), liv = hora < 11 ? 'manhas' : hora < 15 ? 'marmitas' : hora < 18 ? 'lanches' : 'airfryer', ls = D.receitas.filter((r) => r.livro === liv), sug = [0, 1, 2].map((k) => ls[(dia * 7 + k * 13) % ls.length]);
    poe(`<header class="topo"><div class="marca"><span>Cozinha Perfeita</span><button data-sair>Sair</button></div><h1>O que é que eu faço hoje?</h1>${busca()}<div class="chips">${['Frango', 'Atum', 'Ovos', 'Banana', 'Aveia', 'Salmão', 'Café', 'Tofu'].map((x) => `<a href="#/pesquisa/${encodeURIComponent(x)}">${x}</a>`).join('')}</div></header>
    <div class="perg"><a href="#/favoritos">${ic('cor')}<span>Onde estava aquela receita?</span><small>Nos teus favoritos</small></a><a href="#/assistente">${ic('troca')}<span>Posso trocar este ingrediente?</span><small>Pergunta à assistente</small></a><a href="#/aula/ponto">${ic('alvo')}<span>Será que este ponto está certo?</span><small>Vê a aula do ponto</small></a><a href="#/aula/semana">${ic('livro')}<span>Como organizo a semana?</span><small>Monta a tua ementa</small></a></div>
    <h2>${{ manhas: 'Para o pequeno-almoço', marmitas: 'Para o almoço', lanches: 'Para o lanche', airfryer: 'Para o jantar' }[liv]}</h2>${sug.map(item).join('')}
    <h2>Os teus livros</h2><div class="livros">${D.livros.map(livroCard).join('')}</div>
    <h2>Favoritos</h2>${fav.length ? fav.map(item).join('') + '<p style="margin-top:14px"><a class="bt c" href="#/favoritos">Ver todos os favoritos</a></p>' : '<p class="m">Toca no coração de uma receita e ela fica aqui, sempre à mão.</p>'}
    <h2>Novidades</h2>${D.novidades.map((n) => `<a class="nov" href="${e(n.link)}"><h3>${e(n.titulo)}</h3><small>${e(n.texto)}</small></a>`).join('')}`, '');
  },
  livros() { poe(cab('Livros', false) + busca() + `<div class="grelha">${D.livros.map(livroCard).join('')}</div>`, 'livros'); },
  livro(id, filtro = '') {
    const l = D.livros.find((x) => x.id === id); if (!l) return T.nada();
    const rs = D.receitas.filter((r) => r.livro === id && (!filtro || r.categoria === filtro));
    poe(cab(l.titulo) + `<p class="m">${e(l.texto)}</p>` + (l.categorias.length > 1 ? `<div class="chips k" style="margin-bottom:10px">${['', ...l.categorias].map((c) => `<button data-filtro="${e(c)}" aria-pressed="${c === filtro}">${e(c || 'Todas')}</button>`).join('')}</div>` : '') + rs.map(item).join(''), 'livros');
    app.querySelectorAll('[data-filtro]').forEach((b) => (b.onclick = () => { const s = b.parentElement.scrollLeft; T.livro(id, b.dataset.filtro); const c = app.querySelector('.chips.k'); if (c) c.scrollLeft = s; }));
  },
  pesquisa(q = '') {
    poe(cab('Pesquisa') + busca(q) + '<div class="res" aria-live="polite"></div>', '');
    const inp = app.querySelector('.busca input'), res = app.querySelector('.res');
    const faz = () => {
      const v = inp.value.trim(); let l = procura(D.receitas, v, 400, true), av = '';
      if (!l.length && v) { l = procura(D.receitas, v, 20); av = l.length ? '<p class="m" style="padding-top:14px">Nenhuma receita tem tudo isso. Estas são as mais próximas:</p>' : ''; }
      res.innerHTML = l.length ? (av || `<p class="m" style="padding-top:14px">${l.length} ${l.length === 1 ? 'receita' : 'receitas'}</p>`) + l.slice(0, 60).map(item).join('') + (l.length > 60 ? '<p class="nota">A mostrar as primeiras 60. Junta outro ingrediente para afinar.</p>' : '') : v ? `<div class="vazio">${ic('lupa')}<p>Não encontrámos nada com «${e(v)}». Tenta só um ingrediente ou pergunta à assistente.</p><a class="bt v" href="#/assistente">Perguntar à assistente</a></div>` : `<p class="m" style="padding-top:18px">Escreve um ingrediente, um nome ou uma categoria. Por exemplo: frango, morango e lima, sem lactose.</p>`;
    };
    inp.oninput = faz; faz(); if (!q) inp.focus();
  },
  receita(id) {
    const r = R[id]; if (!r) return T.nada(); abertaId = id; const a = D.aulas.find((x) => x.id === r.aula); let n = r.doses; const l = D.livros.find((x) => x.id === r.livro);
    const ings = () => r.ingredientes.map((i) => `<li><label><input type="checkbox"><span><b>${qtd((i.g * n) / r.doses)} ${e(i.un)}</b> de ${e(i.nome)}${n === r.doses ? ` <small>(${e(i.medida)})</small>` : ''}</span></label></li>`).join('');
    const un = r.livro === 'marmitas' ? 'marmitas' : ['batidos', 'express'].includes(r.livro) ? 'garrafas' : 'doses';
    poe(`<article class="rec"><div class="capa"><img src="/cozinha/${e(r.foto)}" alt="${e(r.fotoIlustrativa ? 'Fotografia ilustrativa de ' + r.categoria : r.nome)}"><button class="vl" data-volta aria-label="Voltar">${ic('volta')}</button>${favBt(r)}</div>
    <h1>${e(r.nome)}</h1><p class="m">${e(r.resumo)}</p><div class="fatos"><div><b>${r.tempo} min</b><span>tempo</span></div><div><b>${e(r.rende)}</b><span>rendimento</span></div><div><b>${r.macros.kcal} kcal</b><span>por porção</span></div></div>
    <a class="aulabt" href="#/aula/${e(a.id)}">${ic('aula')}<span>${e(a.titulo)}<br><small>${a.video ? 'Ver a videoaula' : 'Ver o passo a passo da aula'}</small></span></a>
    <div class="dose"><h2>Ingredientes</h2><div><button data-d="-1" aria-label="Menos">−</button><output aria-live="polite">${n}</output><button data-d="1" aria-label="Mais">+</button></div></div><p class="m" id="unid">Para ${n} ${n === 1 ? un.slice(0, -1) : un}</p><ul class="ing">${ings()}</ul>
    <h2>Preparação</h2><ol class="passos">${r.passos.map((p) => `<li><label><input type="checkbox" aria-label="Passo feito"><span>${e(p)}</span></label></li>`).join('')}</ol>
    <div class="ponto"><h2>O ponto certo</h2><p>${e(r.ponto)}</p></div>
    <h2>Trocas possíveis</h2><ul class="troca">${r.substituicoes.map((s) => { const [x, y] = s.split(' → '); return `<li><small>Em vez de ${e(x)}</small><b>${e(y)}</b></li>`; }).join('')}</ul>
    <p style="margin-top:16px"><a class="bt v" href="#/assistente/${e(id)}">${ic('chat')}Perguntar à assistente</a></p>
    <h2>Por porção</h2><div class="mac"><div><b>${r.macros.kcal}</b><span>kcal</span></div><div><b>${num(r.macros.proteina)} g</b><span>proteína</span></div><div><b>${num(r.macros.hidratos)} g</b><span>hidratos</span></div><div><b>${num(r.macros.gordura)} g</b><span>gordura</span></div></div>
    <p class="nota">Valores estimados por cálculo, com a Tabela da Composição de Alimentos (INSA/PortFIR). O que não consta dela vem da base USDA. Mudam com as trocas e as marcas que usares.</p>
    <h2>Guardar e servir</h2><p>${e(r.conservar)}</p>${r.dica ? `<p style="margin-top:8px"><b>Dica:</b> ${e(r.dica)}</p>` : ''}
    <p class="nota"><b>Alergénios:</b> ${e(r.alergenios.join(', ') || 'nenhum assinalado nos ingredientes principais')}. Confirma sempre os rótulos, também quando fazes uma troca.${r.fotoIlustrativa ? ' A fotografia é ilustrativa do tipo de prato.' : ''}</p>
    <div class="chips k">${[...new Set(r.etiquetas)].filter((t) => !['cutting', 'bulking'].includes(t)).slice(0, 12).map((t) => `<a href="#/pesquisa/${encodeURIComponent(t)}">${e(t)}</a>`).join('')}</div><p style="margin-top:20px"><a class="bt c" href="#/livro/${e(l.id)}">Ver o livro ${e(l.titulo)}</a></p></article>`, 'livros');
    app.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { n = Math.max(1, Math.min(12, n + +b.dataset.d)); app.querySelector('output').textContent = n; app.querySelector('#unid').textContent = `Para ${n} ${n === 1 ? un.slice(0, -1) : un}`; app.querySelector('.ing').innerHTML = ings(); }));
  },
  aulas() { const s = (t) => D.aulas.filter((a) => a.tipo === t).map(aulaItem).join(''); poe(cab('Videoaulas', false) + '<h2 style="margin-top:6px">Técnica</h2>' + s('tecnica') + '<h2>Por categoria</h2>' + s('receita'), 'aulas'); },
  aula(id) {
    const a = D.aulas.find((x) => x.id === id); if (!a) return T.nada(); const rs = a.receita ? D.receitas.filter((r) => r.aula === id) : [];
    const ok = /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(a.video);
    poe(cab(a.titulo) + (ok ? `<iframe class="video" src="${e(a.video)}" title="${e(a.titulo)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>` : `<div class="espera"><img src="/cozinha/${e(a.foto)}" alt=""><p>O vídeo desta aula ainda está em gravação. Aqui tens o passo a passo completo.</p></div>`) + `<h2>Passo a passo</h2>${a.cenas.map((c) => `<div class="cena"><b>${e(c.ecra)}</b><p>${e(c.fala)}</p></div>`).join('')}` + (a.receita ? `<h2>Receita da aula</h2>${item(R[a.receita])}<h2>Mais receitas desta aula</h2>${rs.filter((r) => r.id !== a.receita).slice(0, 6).map(item).join('')}` : ''), 'aulas');
  },
  favoritos() { const l = [...favs].map((k) => R[k]).filter(Boolean).reverse(); poe(cab('Favoritos', false) + (l.length ? l.map(item).join('') + '<p class="nota">Os favoritos ficam guardados neste telemóvel.</p>' : `<div class="vazio">${ic('cor')}<p>Ainda não guardaste nenhuma receita. Toca no coração das que queres repetir.</p><a class="bt v" href="#/livros">Ver os livros</a></div>`), 'favoritos'); },
  assistente(rid) {
    const r = R[rid]; if (r && abertaId !== rid) abertaId = rid;
    const sug = r ? ['Posso trocar algum ingrediente?', 'Como sei que está no ponto?', 'Adapta para 2 pessoas'] : ['Tenho frango e arroz. O que faço?', 'Posso trocar o ovo por outra coisa?', 'Um lanche rápido com banana', 'Como organizo a semana?'];
    poe(cab('Assistente de receitas', false) + `<p class="m">${D.ia ? 'Sou uma inteligência artificial e posso enganar-me. As perguntas são tratadas por um serviço de IA: não escrevas dados pessoais.' : 'Estou em modo simples, sem inteligência artificial: procuro nas receitas e trocas da app.'}</p>${r ? `<p style="margin-top:10px"><b>Sobre:</b> ${e(r.nome)}</p>` : ''}<div class="chips k sg">${sug.map((s) => `<button>${s}</button>`).join('')}</div><div class="chat" aria-live="polite"></div>`, 'assistente');
    app.insertAdjacentHTML('beforeend', `<form class="esc"><textarea maxlength="1500" aria-label="A tua pergunta" placeholder="Escreve a tua pergunta"></textarea><button aria-label="Enviar">${ic('env')}</button></form>`);
    const ch = app.querySelector('.chat'), tx = app.querySelector('textarea');
    const liga = (t) => e(t).replace(/\*\*/g, '').replace(/«(.+?)»/g, (m, n) => { const x = D.receitas.find((z) => e(z.nome) === n); return x ? `<a href="#/receita/${x.id}">${n}</a>` : m; });
    const pinta = (esp) => { ch.innerHTML = conversa.map((m) => `<div class="b ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? e(m.content) : liga(m.content)}</div>`).join('') + (esp ? '<div class="b a">A pensar…</div>' : ''); if (conversa.length) scrollTo(0, document.body.scrollHeight); };
    let ocup = false;
    const manda = async (q) => {
      q = q.trim(); if (!q || ocup) return; ocup = true; tx.value = ''; conversa.push({ role: 'user', content: q }); pinta(true);
      let t;
      if (D.ia) {
        const x = await api('assistente', { mensagens: conversa.slice(-9), receita: r ? r.id : '' }).catch(() => ({ erro: 'ligacao' }));
        t = x.texto || { limite: 'Já fizeste muitas perguntas hoje. Volta amanhã ou usa a pesquisa.', sessao: 'A tua sessão terminou. Entra outra vez para continuares.' }[x.erro];
        if (!t) t = 'Não consegui ligar à assistente. Deixo-te o que encontrei na app.\n\n' + simples(q, r);
      } else t = simples(q, r);
      conversa.push({ role: 'assistant', content: t }); ocup = false; if (ch.isConnected) pinta();
    };
    app.querySelector('.esc').onsubmit = (ev) => { ev.preventDefault(); manda(tx.value); };
    tx.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); manda(tx.value); } };
    app.querySelectorAll('.sg button').forEach((b) => (b.onclick = () => manda(b.textContent))); pinta();
  },
  nada() { poe(cab('Página não encontrada') + `<div class="vazio">${ic('lupa')}<p>Este endereço não existe na app.</p><a class="bt v" href="#/">Ir para o início</a></div>`, ''); },
};
// Resposta sem IA: só usa o que está escrito na app.
function simples(q, r) {
  const l = limpa(q);
  if (/dificuldade em respirar|nao consigo respirar|inchad|inchaco|anafila|desmai/.test(l)) return 'Se estás com uma reação grave, liga já 112.';
  if (/diabet|doenc|hipertens|tensao alta|colesterol|rins|renal|figado|cancro|gravid|amament|medica|celiac|tiroid|anemia|gastrit|dieta|insulin|bulimi|anorex|emagrec|perder peso|perda de peso|detox|engord/.test(l)) return 'Essa pergunta deve ser feita a um médico ou nutricionista, que conhece o teu caso. Eu só ajudo na cozinha: com uma receita já aprovada por esse profissional, posso mostrar-te a preparação e o ponto certo.';
  const al = /alergi|intoler/.test(l) ? '\n\nConfirma sempre os rótulos e segue a orientação do teu profissional de saúde.' : '';
  if (/organiz|semana|ementa/.test(l)) return 'Escolhe três receitas nos favoritos: uma marmita, um prato rápido e um batido. Vê o que já tens em casa e reserva uma hora. A aula «organizar a semana», em Aulas, leva-te passo a passo.';
  if (r) {
    if (/ponto|pronto|cozid|cru/.test(l)) return `Na receita «${r.nome}»: ${r.ponto}`;
    if (/troc|substitu|em vez|alergi|intoler|nao tenho/.test(l)) return `Na receita «${r.nome}» podes trocar:\n${r.substituicoes.map((s) => { const [a, b] = s.split(' → '); return `- em vez de ${a}, usa ${b}`; }).join('\n')}\n\nOs valores nutricionais mudam com a troca.${al}`;
    const m = /(\d+)\s*(pessoas?|doses?|marmitas?|garrafas?)/.exec(l);
    if (m && +m[1] > 0 && +m[1] <= 12) return `«${r.nome}» para ${m[1]}:\n${r.ingredientes.map((i) => `- ${qtd((i.g * m[1]) / r.doses)} ${i.un} de ${i.nome}`).join('\n')}\n\nO tempo pode mudar: guia-te pelo ponto. ${r.ponto}`;
  }
  if (/troc|substitu|em vez|nao tenho/.test(l)) {
    const ps = l.split(/[^a-z]+/).filter((p) => p.length > 2), v = new Map();
    for (const x of D.receitas) for (const s of x.substituicoes) { const [a, b] = s.split(' → '), na = a.replace(/^[\d,.]+ \S+ de /, ''), k = limpa(na); if (ps.some((p) => k.split(/[^a-z]+/).some((w) => w === p || w === p + 's')) && !v.has(na + b.replace(/^[\d,.]+ /, ''))) v.set(na + b.replace(/^[\d,.]+ /, ''), `- em vez de ${a}, usa ${b} (em «${x.nome}»)`); }
    if (v.size) return `Estas trocas estão nas receitas da app:\n${[...v.values()].slice(0, 4).join('\n')}\n\nOs valores nutricionais mudam com a troca.${al}`;
  }
  let a = procura(D.receitas, q, 4, true); if (!a.length) a = procura(D.receitas, q, 4);
  return a.length ? `Encontrei estas receitas na app:\n${a.map((x) => `- «${x.nome}», ${x.tempo} min`).join('\n')}\n\nAbre uma e vê as trocas possíveis.${al}` : 'Não encontrei nada na app com isso. Só ajudo com receitas e cozinha: diz-me um ou dois ingredientes que tenhas em casa.';
}
let ult = '';
const pos = {};
function rota() {
  if (!D) return; if (!guarda.le('bv', 0)) return boasVindas();
  if (ult) pos[ult] = scrollY; const h = location.hash || '#/'; let [, p = '', x = ''] = h.split('/'); try { x = decodeURIComponent(x); } catch {}
  ult = ''; (Object.hasOwn(T, p || 'inicio') ? T[p || 'inicio'] : T.nada)(x); ult = h; if (p !== 'assistente' || !conversa.length) scrollTo(0, voltou ? pos[h] || 0 : 0); voltou = false;
  document.title = (app.querySelector('h1')?.textContent || 'Início') + ' | Cozinha Perfeita';
}
let voltou = false;
addEventListener('popstate', () => { voltou = true; }); addEventListener('hashchange', rota);
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href^="#"]'); if (a) setTimeout(() => {}, 0);
  const f = ev.target.closest('[data-fav]'); if (f) { const k = f.dataset.fav; favs.has(k) ? favs.delete(k) : favs.add(k); guarda.poe('favs', [...favs]); document.querySelectorAll(`[data-fav="${CSS.escape(k)}"]`).forEach((b) => b.setAttribute('aria-pressed', favs.has(k))); }
  if (ev.target.closest('[data-volta]')) { history.length > 1 ? history.back() : (location.hash = '#/'); }
  if (ev.target.closest('[data-sair]')) sair();
});
document.addEventListener('submit', (ev) => { if (ev.target.matches('[data-busca]')) { ev.preventDefault(); const q = ev.target.q.value.trim(), h = '#/pesquisa/' + encodeURIComponent(q); if (location.hash.startsWith('#/pesquisa')) { history.replaceState(null, '', h); document.activeElement.blur(); } else location.hash = h; } });
function usa(d) { D = d; R = Object.fromEntries(d.receitas.map((r) => [r.id, r])); }
async function arranca() {
  const g = guarda.le('dados', null);
  const r = await api('conteudo').catch(() => null);
  if (r && r.receitas) { usa(r); guarda.poe('dados', { receitas: r.receitas, livros: r.livros, aulas: r.aulas, novidades: r.novidades, ia: false }); return rota(); }
  if (r && [401, 403].includes(r.s)) { try { localStorage.removeItem('cp_dados'); } catch {} return entrar(); }
  if (g) { usa(g); return rota(); }
  entrar();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/cozinha/sw.js').catch(() => {});
arranca();
