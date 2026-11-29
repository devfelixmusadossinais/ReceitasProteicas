/* Pixel da Meta carrega direto, sem banner. Só não carrega para quem recusou ou desativou no rodapé.
   O InitiateCheckout e o Purchase são enviados pela Hotmart. */
(function () {
  var PIXEL = '29354940757494774', CHAVE = 'batidos_cookies_v1', ligado = false;
  function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function gravar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }
  function ligarPixel() {
    if (ligado) return; ligado = true;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL);
    fbq('track', 'PageView');
  }
  function apagarCookies() {
    ['_fbp', '_fbc'].forEach(function (n) {
      var fim = n + '=; Max-Age=0; path=/';
      document.cookie = fim;
      document.cookie = fim + '; domain=' + location.hostname;
      document.cookie = fim + '; domain=.' + location.hostname;
    });
  }
  var v = ler(), link = document.getElementById('abrir-cookies');
  if (link) {
    link.textContent = v === 'nao' ? 'Ativar cookies da Meta' : 'Desativar cookies da Meta';
    link.addEventListener('click', function (e) {
      e.preventDefault();
      if (ler() === 'nao') gravar('sim'); else { gravar('nao'); apagarCookies(); }
      location.reload();
    });
  }
  if (v === 'nao') apagarCookies(); else ligarPixel();
})();
