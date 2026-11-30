(function () {
  var c = window.UPSELL, temVsl = document.getElementById('vsl').children.length > 0;
  var ja = !temVsl || new URLSearchParams(location.search).get('preview') === '1';
  document.body.classList.add(temVsl ? 'vsl-sim' : 'vsl-nao');
  document.querySelectorAll('[data-texto]').forEach(function (e) { e.textContent = c[e.dataset.texto]; });
  setTimeout(function () { document.querySelector('.offer').hidden = false; }, ja ? 0 : c.segundosVenda * 1000);
})();
