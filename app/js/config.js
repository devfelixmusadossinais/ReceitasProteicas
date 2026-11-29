// Links vazios abrem o aviso "No momento não está disponível". Ajuste moeda e preços aqui.
// liberarExtras: true abre os 3 order bumps para todo mundo (modo de validação da oferta).
// Quando ligar a liberação por e-mail (webhook), troque para false.
window.APP_CONFIG = {
  moeda: 'BRL', localidade: 'pt-BR', popupEntrada: false, liberarExtras: true,
  cozinha: { mostrar: true, titulo: 'App Cozinha Perfeita', preco: 47, anterior: 197, link: '' },
  biblioteca: { mostrar: true, titulo: 'Biblioteca Completa', preco: 47, anterior: 470, link: '', imagem: 'biblioteca.webp' },
  outros: [
    { mostrar: true, titulo: '120 Receitas Italianas', preco: 16, link: '', imagem: 'italianas.webp' },
    { mostrar: true, titulo: '150 Almoços Fitness', preco: 18, link: '', imagem: 'almocos.webp' },
    { mostrar: true, titulo: 'Lanchinhos Escolares na Air Fryer', preco: 16, link: '', imagem: 'lanchinhos.webp' },
    { mostrar: true, titulo: '365 Cafés da Manhã Fitness', preco: 16, link: '', imagem: 'cafes.webp' },
    { mostrar: true, titulo: '74 Shots Funcionais', preco: 17.90, link: '', imagem: 'shots.webp' }
  ]
};
