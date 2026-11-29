/* Aplicativo estático. A liberação local é conveniência de entrega, não autenticação de servidor. */
(() => {
  'use strict';
  const cfg = window.APP_CONFIG, app = document.querySelector('#app'), overlay = document.querySelector('#overlay');
  const BASE = '/app';
  const rel = () => location.pathname.startsWith(BASE) ? (location.pathname.slice(BASE.length) || '/') : location.pathname;
  const fixPaths = d => { for (const k of ['thumbnail','download']) if (typeof d[k]==='string' && d[k].startsWith('/')) d[k]=BASE+d[k]; return d; };
  const store = { get(k, fallback = null) { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, remove(k) { try { localStorage.removeItem(k); } catch {} } };
  const session = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k) { try { sessionStorage.setItem(k, '1'); } catch {} } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const normalize = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const paths = { home:'M3 10 12 3l9 7 M5 9v12h5v-7h4v7h5V9', gift:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C4 9 5 1 9 4l3 4c8 1 7-7 3-4z', search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0', shop:'M5 7h14l1 14H4z M9 8V5a3 3 0 0 1 6 0v3', phone:'M7 2h10v20H7z M11 19h2', exit:'M10 4H4v16h6 M8 12h13 M17 8l4 4-4 4', bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 21h4', book:'M4 4h7l1 2 1-2h7v16h-7l-1 2-1-2H4z M12 6v16', download:'M12 3v12 M8 11l4 4 4-4 M5 19h14', back:'M14 6l-6 6 6 6', lock:'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4', play:'m8 5 10 7-10 7z', share:'M12 16V2 M8 6l4-4 4 4 M5 10v12h14V10', plus:'M12 4v16 M4 12h16' };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
  const money = n => new Intl.NumberFormat(cfg.localidade, {style:'currency',currency:cfg.moeda}).format(n);
  const purchase = (item, label = 'Conhecer') => item.link?.trim() ? `<a class="btn pink" href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">${label} ›</a>` : `<button class="btn pink" type="button" data-unavailable>${label} ›</button>`;
  let sumarios = {}, library = [], search = [], email = store.get('email', ''), granted = new Set(store.get('acessos', [])), installPrompt = null, reader = null, installTimer;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = () => /Instagram|FBAN|FBAV|WhatsApp/i.test(navigator.userAgent);
  const allowed = d => d.acesso === 'core' || granted.has(d.acesso.split(':')[1]);
  const SMALL = new Set(['e','de','da','do','das','dos','com','sem','na','no','em','para','a','o','à','ao','ou']);
  const fixNoise = t => String(t||'').replace(/^\s*[—–·•\-]+\s*/,'').replace(/\be\s+[—–·•\-]\s+/gi,'e ').replace(/\s[—–·•\-]\s/g,' ').replace(/\s{2,}/g,' ').trim();
  const nice = t => { t = fixNoise(String(t||'').replace(/^RECEITA\s*\d+\s*[—–·•\-]*\s*/i,'')); if (t === t.toUpperCase() && t !== t.toLowerCase()) t = t.toLowerCase().split(' ').map((w,i)=> i>0&&SMALL.has(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' '); return t.replace(/^Café\s*e?\s*proffee$/i,'Café e Proffee'); };
  const chapter = t => { const m = String(t||'').match(/CAP[ÍI]TULO\s*(\d+)\s*[—–·•\-]*\s*(.*)/i); return m ? { eyebrow:'Capítulo '+Number(m[1]), name:nice(m[2]) } : { eyebrow:'', name:nice(t) }; };
  const recNum = it => { const m = String(it.titulo||'').match(/^RECEITA\s*(\d+)/i); return it.numero ?? (m ? Number(m[1]) : null); };
  const meta = it => [it.tempo, it.porcoes, it.kcal ? it.kcal+' kcal' : '', it.proteina_g ? Math.round(it.proteina_g)+' g proteína' : ''].filter(Boolean).join(' · ');
  const hasList = id => !!sumarios[id];
  const pad3 = n => String(n).padStart(3, '0');
  const thumbUrl = (id, p) => `${BASE}/files/rthumbs/${id}/p${pad3(p)}.webp`;
  const pageSmall = (id, p) => `${BASE}/files/pages/${id}/p${pad3(p)}.webp`;
  const pct = (p, t) => Math.max(3, Math.min(100, Math.round(p / t * 100)));
  const kindLabel = d => d.tipo === 'livro' ? 'Livro principal' : d.tipo === 'bonus' ? 'Bônus ' + (library.filter(x => x.tipo === 'bonus').findIndex(x => x.id === d.id) + 1) : d.tipo === 'extra' ? 'Livro extra' : 'Biblioteca Completa';
  const recentes = () => store.get('recentes', []).map(r => ({ ...r, d: getDoc(r.id) })).filter(r => r.d && allowed(r.d) && r.d.existe);
  const noteRead = (id, p) => store.set('recentes', [{ id, p, t: Date.now() }, ...store.get('recentes', []).filter(r => r.id !== id)].slice(0, 8));
  function sheet(title, text, primary) {
    overlay.innerHTML = `<div class="modal-bg"><section class="modal info" role="dialog" aria-modal="true" aria-labelledby="info-title"><h2 id="info-title">${esc(title)}</h2><p>${esc(text)}</p><div class="modal-actions">${primary}<button class="plain" data-close-info>Fechar</button></div></section></div>`;
    overlay.querySelector('.btn').focus();
  }
  const getDoc = id => library.find(d => d.id === id);
  function consumeGrants() {
    if (cfg.liberarExtras) ['cafes', 'air-fryer', 'marmitas'].forEach(v => granted.add(v));
    const url = new URL(location.href), value = url.searchParams.get('liberar');
    if (value !== null) {
      const valid = new Set(['cafes', 'air-fryer', 'marmitas', 'biblioteca']);
      value.split(',').forEach(v => { if(valid.has(v.trim())) granted.add(v.trim()); });
      store.set('acessos', [...granted]); url.searchParams.delete('liberar'); history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }
  function nav() {
    const items = [['/','home','Início'],['/bonus','gift','Bônus'],['/buscar','search','Buscar'],['/loja','shop','Loja'],['/instalar','phone','Instalar app']];
    return `<nav class="nav" aria-label="Menu principal">${items.filter(([url]) => url !== '/instalar' || !standalone()).map(([url,i,label]) => `<a href="${BASE}${url}" ${url==='/instalar'?'data-install-nav':''} class="${rel()===url?'active':''}" ${rel()===url?'aria-current="page"':''}>${icon(i)}${url==='/instalar'?'<span class="desktop-label">Instalar app</span><span class="mobile-label">App</span>':label}</a>`).join('')}</nav>`;
  }
  function shell(title, subtitle, body, options = {}) {
    app.innerHTML = `<header class="mast"><div class="container topbar"><a class="brand" href="${BASE}/"><img src="${BASE}/files/assets/icon-192.png" alt="">200 Batidas Proteicas</a>${nav()}<button class="logout" data-logout>${icon('exit')} Sair</button></div><div class="container hero ${options.home?'home':''} ${options.center?'center':''}">${title}${subtitle?`<p>${subtitle}</p>`:''}</div></header><main class="surface"><div class="container ${options.narrow?'narrow':''}">${body}</div></main>`;
  }
  function book(d) {
    const unlocked = allowed(d), canRead = unlocked && d.existe;
    const pill = d.tipo === 'bonus' ? '<span class="pill">BÔNUS</span>' : d.tipo === 'extra' ? '<span class="pill hot">EXTRA</span>' : '';
    const cover = `<div class="cover">${d.thumbnail ? `<img src="${d.thumbnail}" alt="${esc(d.titulo)}" loading="lazy" decoding="async" width="300" height="400">` : '<div class="empty">Em breve</div>'}${pill}${!unlocked ? `<span class="lock">${icon('lock')}</span>` : ''}${unlocked && !d.existe ? '<span class="soonflag">Em breve</span>' : ''}</div>`;
    const label = `<h3>${esc(d.titulo)}</h3><small>${d.paginas} páginas</small>`;
    const cls = `book${unlocked ? '' : ' locked'}`;
    if (canRead) return `<a class="${cls}" href="${hasList(d.id) ? BASE + '/livro/' + d.id : BASE + '/ler/' + d.id + '?p=' + store.get('pagina:' + d.id, 1)}">${cover}${label}</a>`;
    if (!unlocked) return `<button class="${cls}" type="button" data-locked="${d.id}">${cover}${label}<small class="hint">Bloqueado</small></button>`;
    return `<div class="${cls}">${cover}${label}</div>`;
  }
  const grid = (docs, compact = false) => `<div class="books ${compact ? 'compact' : ''}">${docs.map(book).join('')}</div>`;
  function promo() {
    const c = cfg.cozinha;
    if (!c.mostrar) return '';
    return `<article class="promo"><div class="phone">${icon('play')}</div><div class="promo-body"><div class="tags"><span class="badge">MAIS RECOMENDADO</span><span class="apptag">${icon('phone')} APP</span></div><h2>${esc(c.titulo)}</h2><p>As receitas da Nutri Fernanda organizadas num app, com videoaulas e uma assistente para tirar dúvidas na cozinha.</p><div class="benefits"><span>Receitas dos livros da Nutri Fernanda num só app</span><span>Videoaulas para cozinhar no seu ritmo</span><span>Assistente que tira dúvidas e adapta receitas</span><span>Favoritos, lista de compras e progresso salvos</span></div><div class="price-row"><div><div class="old">de ${money(c.anterior)}</div><div class="price">${money(c.preco)} <span class="payment">pagamento único</span></div></div>${purchase(c)}</div></div></article>`;
  }
  function home() {
    const hour = new Date().getHours(), greeting = hour < 12 ? 'Bom dia!' : hour < 18 ? 'Boa tarde!' : 'Boa noite!';
    const d = getDoc('batidas'), rec = recentes(), cur = rec[0];
    const rv = session.get('home-seen') ? '' : ' reveal'; session.set('home-seen');
    const caps = (sumarios.batidas?.secoes || []).length || 8;
    const continuar = cur ? `<section class="section${rv}"><h2 class="sh">Continuar lendo</h2><a class="continue" href="${BASE}/ler/${cur.d.id}?p=${cur.p}"><span class="bk"><img class="cv" src="${cur.d.thumbnail}" alt=""></span><div class="cbody"><span class="eyebrow">CONTINUE DE ONDE PAROU</span><h3>${esc(cur.d.titulo)}</h3><p class="kind">${kindLabel(cur.d)}</p><p class="pg">Página ${cur.p} de ${cur.d.paginas}</p><div class="bar"><i style="--w:${pct(cur.p, cur.d.paginas)}%"></i></div><span class="btn">${icon('book')} Continuar</span></div></a></section>` : '';
    const principal = `<section class="section${rv}"><h2 class="sh">Livro principal</h2><article class="principal"><span class="bk"><img class="cv" src="${d.thumbnail}" alt="${esc(d.titulo)}"></span><div class="pbody"><span class="eyebrow">SEU LIVRO</span><h3>${esc(d.titulo)}</h3><p>${esc(d.subtitulo)}</p><ul class="facts"><li><b>200</b>receitas</li><li><b>${caps}</b>capítulos</li><li><b>${d.paginas}</b>páginas</li></ul>${d.existe ? `<div class="actions"><a class="btn" href="${BASE}/livro/batidas">${icon('book')}Ver as 200 receitas</a><a class="btn ghost" href="${BASE}/ler/batidas?p=1">Abrir PDF inteiro</a></div>` : '<span class="soon">Em breve</span>'}</div></article></section>`;
    const recentesHtml = rec.length > 1 ? `<section class="section${rv}"><div class="section-head"><div><h2 class="sh">Abertos recentemente</h2></div></div><div class="rscroll">${rec.map(r => `<a class="rcard" href="${BASE}/ler/${r.d.id}?p=${r.p}"><div class="rcov"><img src="${r.d.thumbnail}" alt="" loading="lazy" decoding="async"><div class="bar thin"><i style="--w:${pct(r.p, r.d.paginas)}%"></i></div></div><h4>${esc(r.d.titulo)}</h4><small>Pág. ${r.p} de ${r.d.paginas}</small></a>`).join('')}</div></section>` : '';
    const bonus = `<section class="section${rv}"><div class="section-head"><div><h2 class="sh">Seus bônus</h2><p>Presentes que vieram com o seu livro.</p></div><a href="${BASE}/bonus">Ver todos ›</a></div>${grid(library.filter(x => x.tipo === 'bonus'), true)}</section>`;
    const extras = `<section class="section${rv}"><div class="section-head"><div><h2 class="sh">Seus livros extras</h2><p>Comprados à parte. Os ainda não liberados aparecem com cadeado.</p></div></div>${grid(library.filter(x => x.tipo === 'extra'), true)}</section>`;
    const pack = library.filter(x => x.tipo === 'colecao' && allowed(x));
    shell(`<button class="bell" aria-label="Notificações">${icon('bell')}</button><div class="hello">${greeting}</div><h1>Seus livros</h1><p>${esc(email)}</p><a href="${BASE}/buscar" class="searchbox">${icon('search')}<span style="font-size:12px;padding:13px 0">Buscar receita ou ingrediente...</span></a>`, '', continuar + principal + recentesHtml + promo() + bonus + extras + (pack.length ? `<section class="section"><h2 class="sh">Biblioteca Completa</h2>${grid(pack, true)}</section>` : ''), { home: true });
  }
  function searchPage() {
    shell('<h1>Buscar receita</h1>','Pelo nome ou por um ingrediente que você tem em casa.',`<label class="searchbox">${icon('search')}<input id="recipe-search" aria-label="Buscar receita ou ingrediente" placeholder="Ex.: banana, whey, morango..." autocomplete="off" type="search"></label><p class="search-title">Sugestões</p><div class="suggestions">${['Banana','Morango','Whey','Café','Sem lactose','Pós-treino','Chocolate','Aveia','Pasta de amendoim','Abacate'].map(s=>`<button class="chip" data-chip="${s}">${s}</button>`).join('')}</div><p class="counter" id="counter"></p><div class="results" id="results"></div>`,{narrow:true,center:true});
    updateResults('');
  }
  function updateResults(query) {
    const all = search.filter(r => {const d=getDoc(r.doc);return d && allowed(d) && d.existe;});
    const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
    const found=terms.length?all.filter(r=>terms.every(t=>normalize(`${r.titulo} ${r.ingredientes} ${r.secao}`).includes(t))):[];
    document.querySelector('#counter').textContent = `${terms.length?found.length:all.length} receitas e páginas para explorar nos seus livros.`;
    document.querySelector('#results').innerHTML=found.map(r=>`<a class="result" href="${BASE}/ler/${r.doc}?p=${r.pagina}"><img class="rthumb" src="${thumbUrl(r.doc, r.pagina)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><div><h3>${esc(nice(r.titulo))}</h3><p>${esc(getDoc(r.doc).titulo)} · Página ${r.pagina}</p><p>${esc(r.secao)}</p></div></a>`).join('');
  }
  const packTag = { 'pack-smoothies':'PELA MANHÃ', 'pack-rap10':'REFEIÇÕES RÁPIDAS', 'pack-lanches-trabalho':'PARA LEVAR', 'pack-proteicas':'ECONOMIA', 'pack-cremes':'MAIS SABOR', 'pack-sopas':'JANTARES', 'pack-sorvetes':'SOBREMESAS', 'pack-sem-gluten':'SEM GLÚTEN', 'pack-congelamento':'ORGANIZAÇÃO', 'pack-anti-inflamatoria':'GUIA ESTRATÉGICO' };
  const offerImg = f => f ? `${BASE}/files/vitrine/${f}` : '';
  function shop() {
    const b = cfg.biblioteca;
    const mine = library.filter(x => allowed(x) && x.existe), extrasLocked = library.filter(x => x.tipo === 'extra' && !allowed(x));
    shell('<h1>Loja</h1>', 'Mais livros e conteúdos para a sua rotina.', `<section class="section"><h2 class="sh">Ofertas especiais</h2>${promo()}${b.mostrar ? `<article class="shop-offer big"><a class="offer-img" href="${BASE}/mais/biblioteca"><img src="${offerImg(b.imagem)}" alt="" loading="lazy" decoding="async"></a><div class="offer-body"><span class="badge">-90%</span><h2>${esc(b.titulo)}</h2><p>320 receitas + 2 guias</p><div class="price-row"><div><div class="old">de ${money(b.anterior)}</div><div class="price">${money(b.preco)}</div></div><a class="more" href="${BASE}/mais/biblioteca">Ver coleção ›</a></div></div></article>` : ''}</section>${extrasLocked.length ? `<section class="section"><h2 class="sh">Livros extras</h2>${grid(extrasLocked, true)}</section>` : ''}<section class="section"><h2 class="sh">Outros livros</h2><div class="other-books">${cfg.outros.filter(x => x.mostrar).map(x => `<article class="shop-offer other">${x.imagem ? `<img src="${offerImg(x.imagem)}" alt="${esc(x.titulo)}" loading="lazy" decoding="async">` : ''}<h3>${esc(x.titulo)}</h3><p class="price">${money(x.preco)}</p>${purchase(x)}</article>`).join('')}</div></section><section class="section"><h2 class="sh">Já são seus</h2>${grid(mine, true)}</section>`);
  }
  function libraryPage() {
    const b = cfg.biblioteca, pack = library.filter(x => x.tipo === 'colecao');
    shell('<h1>Biblioteca Completa</h1>', '320 receitas + 2 guias', `<a class="btn ghost small" href="${BASE}/loja">‹ Voltar à Loja</a><article class="lib-hero"><img src="${offerImg(b.imagem)}" alt="" decoding="async"><div class="lib-body"><span class="eyebrow">320 RECEITAS + 2 GUIAS</span><h2>${esc(b.titulo)}</h2><p>Para completar a rotina além das batidas: café da manhã, trabalho, lanches, jantares leves, sobremesas e a organização da semana.</p><div class="old">de ${money(b.anterior)}</div><div class="price">${money(b.preco)} <span class="off">90% OFF</span></div>${purchase(b, 'Quero a biblioteca')}<p class="fine">Pagamento único. Use o mesmo e-mail da sua compra: os livros aparecem aqui assim que o pagamento é confirmado.</p></div></article><section class="section"><h2 class="sh">O que vem na coleção</h2><p class="muted" style="margin:-6px 0 14px;font-size:12px">Toque num livro para ver os detalhes.</p><div class="books">${pack.map(d => { const un = allowed(d); return `<button class="book${un ? '' : ' locked'}" type="button" data-locked="${d.id}"><div class="cover"><img src="${d.thumbnail}" alt="${esc(d.titulo)}" loading="lazy" decoding="async">${un ? '' : `<span class="lock">${icon('lock')}</span>`}</div><small class="tag">${packTag[d.id] || ''}</small><h3>${esc(d.titulo)}</h3>${un ? '' : '<small class="hint">Bloqueado</small>'}</button>`; }).join('')}</div></section>`);
  }
  function steps(platform) {
    const data = platform==='iphone' ? [ ['share','Abra no Safari','Use o Safari no iPhone.'],['share','Toque em Compartilhar','Toque no ícone de Compartilhar.'],['plus','Adicionar à Tela de Início','Toque em “Adicionar à Tela de Início”.'],['plus','Confirme','Toque em “Adicionar”. O ícone do app aparece na tela do seu celular.'] ] : [ ['C','Abra no Chrome','Use o Google Chrome. Se você abriu por outro app (WhatsApp, Instagram), copie o link abaixo e cole no Chrome.'],['⋮','Toque nos três pontinhos','Ficam no canto de cima, à direita.'],['plus','Instalar app','Toque em “Instalar app” ou “Adicionar à tela inicial” (o nome muda um pouco de um celular para outro).'],['✓','Confirme','Toque em “Instalar”. O ícone do app aparece na tela do seu celular, junto com os outros apps.'] ];
    return data.map(([i,t,p],n)=>`<div class="step"><div class="step-symbol"><b>${n+1}</b>${paths[i]?icon(i):i}</div><div><h3>${t}</h3><p>${p}</p></div></div>`).join('');
  }
  function installPage(platform=ios()?'iphone':'android') {
    shell('<h1>App no seu celular</h1>','Deixe seus livros a um toque, direto na tela inicial. Não precisa baixar nada na loja de aplicativos.',`<div class="install-card"><img src="${BASE}/files/assets/icon-192.png" alt=""><div><h3>200 Batidas Proteicas</h3><p>Funciona no iPhone e no Android, ocupa quase nada de espaço.</p></div></div>${standalone()?'':`<button class="btn wide" data-install>${icon('download')} Instalar agora</button><p class="install-msg" id="install-msg" hidden>Seu navegador não abre a instalação com um toque. Siga os passos abaixo para o seu celular.</p><div class="tabs"><button data-platform="iphone" class="${platform==='iphone'?'selected':''}">iPhone</button><button data-platform="android" class="${platform==='android'?'selected':''}">Android</button></div><div class="steps" id="install-steps">${steps(platform)}</div>`}<div class="linkbox"><small>Link do seu app</small><div class="linkrow"><span>${esc(location.host + BASE + '/')}</span><button class="btn" type="button" data-copy>Copiar</button></div></div><p class="note">Seu acesso fica salvo neste aparelho. Trocou de celular? É só abrir o link e entrar de novo com o mesmo e-mail da compra.</p>`,{narrow:true});
  }
  function login() {
    app.innerHTML = `<main class="login"><form id="login-form"><img src="${BASE}/files/assets/icon-192.png" alt=""><h1>200 Batidas Proteicas</h1><label for="email">E-mail da compra</label><input type="email" id="email" name="email" autocomplete="email" required placeholder="E-mail da compra"><button class="btn wide" type="submit">Entrar</button></form></main>`;
  }
  function route() {
    consumeGrants(); reader=null;
    if(!email){login();return;}
    const path = rel();
    if(path.startsWith('/ler/')) {openReader(decodeURIComponent(path.split('/')[2]));return;}
    if(path.startsWith('/livro/')) bookPage(decodeURIComponent(path.split('/')[2]));
    else if(path==='/bonus') shell('<h1>Seus bônus</h1>','Materiais exclusivos que vieram com o seu livro.',grid(library.filter(d=>d.tipo==='bonus')));
    else if(path==='/buscar') searchPage();
    else if(path==='/mais/biblioteca') libraryPage();
    else if(path==='/loja'||path==='/mais'||path.startsWith('/mais/')) shop();
    else if(path==='/instalar') installPage();
    else home();
    window.scrollTo(0,0);
    startPrompts();
    enhance();
  }
  function bookPage(id) {
    const d = getDoc(id), sm = sumarios[id];
    if (!d || !allowed(d) || !d.existe) { go(!d || allowed(d) ? '/' : '/loja'); return; }
    if (!sm) { go('/ler/' + id + '?p=1'); return; }
    const cur = store.get('recentes', []).find(r => r.id === id), cont = cur && cur.p > 1 ? cur : null;
    const isRec = sm.modo === 'receitas';
    const total = isRec ? (sm.secoes || []).reduce((n, x) => n + x.itens.length, 0) : (sm.itens || []).length;
    let seq = 0;
    const card = it => { seq++; const n = isRec ? (recNum(it) ?? seq) : null, m = meta(it), t = nice(it.titulo), img = isRec ? thumbUrl(d.id, it.pagina) : pageSmall(d.id, it.pagina); return `<a class="rc${isRec ? '' : ' tall'}" data-t="${esc(normalize(t))}" href="${BASE}/ler/${d.id}?p=${it.pagina}"><div class="ph"><img src="${img}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><b class="num">${n != null ? pad3(n) : 'p.' + it.pagina}</b></div><h3>${esc(t)}</h3><small>${m ? esc(m) : 'Página ' + it.pagina}</small></a>`; };
    const secs = isRec ? sm.secoes : [{ titulo: '', itens: sm.itens || [] }];
    const secHtml = secs.map((x, i) => { const c = chapter(x.titulo), unica = secs.length === 1; return `<section class="sec" id="sec-${i}">${unica ? '' : `<div class="sec-head"><div>${c.eyebrow ? `<span class="eyebrow">${esc(c.eyebrow.toUpperCase())}</span>` : ''}<h2>${esc(c.name)}</h2></div><small>${x.itens.length} receitas</small></div>`}<div class="rgrid">${x.itens.map(card).join('')}</div></section>`; }).join('');
    const nav = secs.length > 1 ? `<nav class="chapnav" aria-label="Capítulos">${secs.map((x, i) => `<button type="button" data-jump="sec-${i}">${esc(chapter(x.titulo).name)}</button>`).join('')}</nav>` : '';
    const fixas = (sm.fixas || []).filter(f => !/^cap[íi]tulo/i.test(f.titulo)).slice(0, 3);
    shell(`<h1>${esc(d.titulo)}</h1>`, isRec ? `${total} receitas · ${d.paginas} páginas` : `${d.paginas} páginas`, `<div class="bsum"><span class="bk"><img class="cv" src="${d.thumbnail}" alt=""></span><div class="bbody"><span class="eyebrow">${kindLabel(d).toUpperCase()}</span>${cont ? `<p class="pg">Você parou na página ${cont.p} de ${d.paginas}</p><div class="bar"><i style="--w:${pct(cont.p, d.paginas)}%"></i></div>` : `<p class="pg">${isRec ? 'Escolha uma receita ou abra o livro inteiro.' : 'Escolha uma página ou abra o livro inteiro.'}</p>`}<div class="actions"><a class="btn" href="${BASE}/ler/${d.id}?p=${cont ? cont.p : 1}">${icon('book')}${cont ? 'Continuar da página ' + cont.p : 'Abrir PDF inteiro'}</a>${cont ? `<a class="btn ghost" href="${BASE}/ler/${d.id}?p=1">Abrir PDF inteiro</a>` : ''}<a class="btn ghost" download="${esc(d.titulo)}.pdf" href="${d.download}">${icon('download')}Baixar PDF (${d.pdf_mb} MB)</a></div></div></div>${fixas.length ? `<div class="fixas">${fixas.map(f => `<a class="chip" href="${BASE}/ler/${d.id}?p=${f.pagina}">${esc(nice(f.titulo))}</a>`).join('')}</div>` : ''}${isRec && total > 12 ? `<label class="searchbox book-filter">${icon('search')}<input id="book-filter" type="search" placeholder="Buscar nesta lista..." autocomplete="off" aria-label="Buscar nesta lista"></label>` : ''}${nav}<p class="counter" id="book-count"></p><div id="book-list">${secHtml}</div><p class="empty-filter" id="book-empty" hidden>Nenhuma receita encontrada.</p>`);
  }
  function go(path) {
    const run = () => { history.pushState({}, '', (path === BASE || path.startsWith(BASE + '/')) ? path : BASE + path); route(); };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(run); else run();
  }
  function openReader(id) {
    const d=getDoc(id);
    if(!d||!allowed(d)||!d.existe){go(!d||allowed(d)?'/':'/loja');return;}
    const requested=Number(new URLSearchParams(location.search).get('p'))||store.get('pagina:'+id,1);
    reader={doc:d,page:Math.max(1,Math.min(d.paginas,requested)),mode:innerWidth<768?'page':'spread',zoom:100};
    overlay.innerHTML='';clearTimeout(installTimer);
    app.innerHTML=`<main class="reader"><header class="reader-top"><div class="reader-head"><a class="back" href="${hasList(d.id)?BASE+'/livro/'+d.id:BASE+'/'}" aria-label="Voltar">${icon('back')}</a><div><div class="reader-title">${esc(d.titulo)}</div><label class="page-label">Página <input id="page-number" type="number" min="1" max="${d.paginas}" aria-label="Página"><span id="spread-end"></span> de ${d.paginas}</label></div><a class="btn pink download" download="${d.id}.pdf" href="${d.download}">${icon('download')}Baixar PDF (${d.pdf_mb} MB)</a></div><div class="reader-tools" aria-label="Modos de leitura">${[['width','Largura'],['page','Página'],['spread','2 pág.'],['zoom','Zoom']].map(([key,label])=>`<button data-mode="${key}">${label}</button>`).join('')}<div class="zoom-tools"><button data-zoom="-10" aria-label="Diminuir zoom">−</button><span id="zoom-value">100%</span><button data-zoom="10" aria-label="Aumentar zoom">+</button></div></div></header><div class="viewport" id="viewport"><div class="pages" id="pages"></div></div><footer class="reader-bottom"><div class="reader-bottom-inner"><button data-turn="-1">‹ &nbsp;Anterior</button><input id="progress" type="range" min="1" max="${d.paginas}" aria-label="Progresso da leitura"><button data-turn="1">Próxima &nbsp;›</button></div></footer></main>`;
    drawPages();
    let touch=null;
    document.querySelector('#viewport').addEventListener('touchstart',e=>{touch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
    document.querySelector('#viewport').addEventListener('touchend',e=>{if(!touch||!reader)return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;if(reader.mode!=='zoom'&&Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)turn(dx<0?1:-1);touch=null;},{passive:true});
  }
  const pageUrl=(id,p)=>`${BASE}/files/pages/${id}/p${String(p).padStart(3,'0')}.webp`;
  function drawPages() {
    if(!reader)return;
    const {doc:d,page:p,mode,zoom}=reader, count=mode==='spread'&&p<d.paginas?2:1;
    const pages=document.querySelector('#pages'); pages.dataset.mode=mode;
    pages.style.width=mode==='zoom'?`${Math.min(1100,innerWidth-24)*zoom/100}px`:'';
    pages.innerHTML=Array.from({length:count},(_,i)=>`<img class="page-image" src="${pageUrl(d.id,p+i)}" alt="${esc(d.titulo)} — Página ${p+i}" ${mode==='zoom'?'style="width:100%;height:auto"':''} fetchpriority="high">`).join('');
    document.querySelector('#page-number').value=p;
    document.querySelector('#spread-end').textContent=count===2?` – ${p+1}`:'';
    document.querySelector('#progress').value=p;
    document.querySelector('#zoom-value').textContent=`${zoom}%`;
    document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===mode);b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});
    document.querySelector('[data-turn="-1"]').disabled=p===1;
    document.querySelector('[data-turn="1"]').disabled=p+count-1===d.paginas;
    store.set('pagina:'+d.id,p);noteRead(d.id,p);
    history.replaceState({},'',`${BASE}/ler/${d.id}?p=${p}`);
    document.querySelector('#viewport').scrollTo(0,0);
    for(let n=Math.max(1,p-2);n<=Math.min(d.paginas,p+count+2);n++)if(n<p||n>=p+count){const im=new Image();im.src=pageUrl(d.id,n);}
  }
  function setPage(p){if(!reader)return;reader.page=Math.max(1,Math.min(reader.doc.paginas,Math.trunc(Number(p)||1)));drawPages();}
  function turn(direction){if(reader)setPage(reader.page+direction*(reader.mode==='spread'?2:1));}
  function dismissInstall(){store.set('install-dismissed',Date.now());overlay.innerHTML='';}
  async function install() {
    if(standalone())return;
    if(installPrompt&&!inApp()) {
      const deferred=installPrompt;installPrompt=null;
      try {await deferred.prompt();const choice=await deferred.userChoice;if(choice.outcome==='dismissed')dismissInstall();else overlay.innerHTML='';}catch {installSheet();}
    } else {
      const m = document.querySelector('#install-msg');
      if (m) { m.hidden = false; document.querySelector('#install-steps')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } else installSheet();
    }
  }
  function installSheet(platform = ios() ? 'iphone' : 'android') {
    if (standalone()) return;
    overlay.innerHTML = `<div class="modal-bg"><section class="modal sheet-install" role="dialog" aria-modal="true" aria-labelledby="install-title"><button class="close" data-dismiss-install aria-label="Fechar">×</button><h2 id="install-title">Instale o app no seu celular</h2><p class="lead">Deixe seus livros a um toque, direto na tela inicial. Não precisa baixar nada na loja de aplicativos.</p>${inApp() ? '<p class="install-msg">Você está dentro de outro app. Abra este link no Chrome (Android) ou no Safari (iPhone) para instalar.</p>' : `<button class="btn wide" data-install>${icon('download')} Instalar agora</button><p class="install-msg" id="install-msg" hidden>Seu navegador não abre a instalação com um toque. Siga os passos abaixo para o seu celular.</p>`}<div class="tabs"><button data-sheet-platform="iphone" class="${platform === 'iphone' ? 'selected' : ''}">iPhone</button><button data-sheet-platform="android" class="${platform === 'android' ? 'selected' : ''}">Android</button></div><div class="steps" id="install-steps">${steps(platform)}</div><div class="linkbox"><small>Link do seu app</small><div class="linkrow"><span>${esc(location.host + BASE + '/')}</span><button class="btn" type="button" data-copy>Copiar</button></div></div></section></div>`;
    overlay.querySelector('.close').focus();
  }
  function scheduleInstall(){clearTimeout(installTimer);if(!standalone()&&!reader&&Date.now()-store.get('install-dismissed',0)>3*86400000&&!session.get('install-shown'))installTimer=setTimeout(()=>{if(!overlay.innerHTML&&!reader&&email&&Date.now()-store.get('install-dismissed',0)>3*86400000){session.set('install-shown');installSheet();}},3000);}
  function startPrompts(){
    if(cfg.popupEntrada&&cfg.cozinha.mostrar&&!session.get('offer-shown')){
      session.set('offer-shown');
      overlay.innerHTML=`<div class="modal-bg"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="offer-title"><img class="promo-image" src="${BASE}/files/assets/vitrine-cozinha-perfeita.webp" alt="App Cozinha Perfeita"><h2 id="offer-title">App Cozinha Perfeita</h2><div class="modal-actions">${purchase(cfg.cozinha,'Conhecer o app')}<button class="plain" data-close-offer>Agora não</button></div></section></div>`;
      overlay.querySelector('button').focus();
    } else scheduleInstall();
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(overlay.querySelector('#install-title'))installSheet();});
  addEventListener('appinstalled',()=>{installPrompt=null;overlay.innerHTML='';if(!reader&&email)route();});
  document.addEventListener('click',e=>{
    const t=e.target.closest('button,a');if(!t)return;
    if(t.matches('[data-logout]')){email='';store.remove('email');overlay.innerHTML='';clearTimeout(installTimer);route();}
    else if(t.matches('[data-unavailable]'))sheet('No momento não está disponível','Este conteúdo ainda não foi liberado. Volte ao início para continuar nos seus livros.','<button class="btn" data-go-home>Voltar ao início</button>');
    else if(t.dataset.locked)sheet('Livro bloqueado','Este livro é liberado pelo link que você recebe ao comprá-lo. Se você já comprou, abra o link da compra neste aparelho.','<button class="btn" data-go-store>Ver na Loja</button>');
    else if(t.matches('[data-go-home]')){overlay.innerHTML='';go('/');}
    else if(t.matches('[data-go-store]')){overlay.innerHTML='';go('/loja');}
    else if(t.matches('[data-close-info]')){overlay.innerHTML='';scheduleInstall();}
    else if(t.dataset.jump){document.getElementById(t.dataset.jump)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}
    else if(t.dataset.sheetPlatform)installSheet(t.dataset.sheetPlatform);
    else if(t.matches('[data-close-offer]')){overlay.innerHTML='';scheduleInstall();}
    else if(t.matches('[data-dismiss-install]'))dismissInstall();
    else if(t.matches('[data-install]'))install();
    else if(t.matches('[data-copy]')){navigator.clipboard?.writeText(location.origin+BASE+'/').then(()=>{t.textContent='Copiado ✓';setTimeout(()=>{t.textContent=t.closest('.linkrow')?'Copiar':'Copiar link';},2200);}).catch(()=>{const input=document.createElement('input');input.value=location.origin+BASE+'/';t.after(input);input.select();});}
    else if(t.dataset.platform)installPage(t.dataset.platform);
    else if(t.dataset.chip){document.querySelector('#recipe-search').value=t.dataset.chip;updateResults(t.dataset.chip);}
    else if(t.dataset.mode&&reader){reader.mode=t.dataset.mode;drawPages();}
    else if(t.dataset.zoom&&reader){reader.zoom=Math.max(50,Math.min(250,reader.zoom+Number(t.dataset.zoom)));reader.mode='zoom';drawPages();}
    else if(t.dataset.turn)turn(Number(t.dataset.turn));
    else if(t.matches('a[href]')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!t.hasAttribute('download')&&t.target!=='_blank'){
      const url=new URL(t.href,location.origin);if(url.origin!==location.origin)return;
      e.preventDefault();if(t.hasAttribute('data-install-nav')&&installPrompt&&!standalone())install();else go(url.pathname+url.search);
    }
  });
  document.addEventListener('submit',e=>{if(e.target.id==='login-form'){e.preventDefault();email=document.querySelector('#email').value.trim();store.set('email',email);route();}});
  document.addEventListener('input',e=>{if(e.target.id==='book-filter'){const q=normalize(e.target.value).trim();let n=0;document.querySelectorAll('#book-list .rc').forEach(r=>{const ok=!q||r.dataset.t.includes(q);r.hidden=!ok;if(ok)n++;});document.querySelectorAll('#book-list .sec').forEach(sec=>{sec.hidden=![...sec.querySelectorAll('.rc')].some(r=>!r.hidden);});document.querySelector('#book-empty').hidden=n>0;document.querySelector('#book-count').textContent=q?n+' resultado'+(n===1?'':'s'):'';}if(e.target.id==='recipe-search')updateResults(e.target.value);if(e.target.id==='progress')setPage(e.target.value);});
  document.addEventListener('change',e=>{if(e.target.id==='page-number')setPage(e.target.value);});
  document.addEventListener('keydown',e=>{
    if(overlay.innerHTML){if(e.key==='Escape'){if(overlay.querySelector('[data-dismiss-install]'))dismissInstall();else{overlay.innerHTML='';scheduleInstall();}}if(e.key==='Tab'){const focusable=[...overlay.querySelectorAll('button,a,input')];if(focusable.length){if(e.shiftKey&&document.activeElement===focusable[0]){e.preventDefault();focusable.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===focusable.at(-1)){e.preventDefault();focusable[0].focus();}}}return;}
    if(!reader||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(e.key==='ArrowRight'){e.preventDefault();turn(1);}if(e.key==='ArrowLeft'){e.preventDefault();turn(-1);}
  });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let io = null, tiltEl = null;
  function enhance() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    const items = [...document.querySelectorAll('.books .book, .rgrid .rc, .rscroll .rcard')];
    items.forEach(el => el.classList.add('pre'));
    io = new IntersectionObserver(entries => {
      let n = 0;
      entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach(e => {
        const el = e.target; el.style.transitionDelay = (calm.matches ? 0 : Math.min(n++, 8) * 45) + 'ms'; el.classList.add('in'); io.unobserve(el);
        setTimeout(() => { el.classList.remove('pre', 'in'); el.style.transitionDelay = ''; }, 900);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    items.forEach(el => io.observe(el));
  }
  function untilt() { if (tiltEl) { tiltEl.style.transform = ''; tiltEl = null; } }
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm.matches) return;
    const el = e.target.closest ? e.target.closest('.book .cover, .bk, .rc') : null;
    if (tiltEl && tiltEl !== el) untilt();
    if (!el) return;
    tiltEl = el;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(820px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-3px)`;
  }, { passive: true });
  document.addEventListener('pointerleave', untilt, true);
  addEventListener('blur', untilt);
  addEventListener('popstate',route);
  consumeGrants();
  Promise.all([BASE+'/data/library.json',BASE+'/data/search-index.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.json();})).concat(fetch(BASE+'/data/sumarios.json').then(r=>r.ok?r.json():{}).catch(()=>({})))).then(([docs,index,sum])=>{sumarios=sum||{};library=docs.map(fixPaths);search=index;route();}).catch(()=>{app.innerHTML='<main class="empty"><h1>200 Batidas Proteicas</h1><button class="btn" onclick="location.reload()">Entrar</button></main>';});
  if('serviceWorker' in navigator)navigator.serviceWorker.register(BASE+'/sw.js',{scope:BASE+'/'}).catch(()=>{});
})();
