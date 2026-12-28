// Continuous scroll: when the reader nears the footer, load the next page's
// content (e.g. the full Endorsements after The Book) right below.
(function () {
  var main = document.querySelector('main[data-next]');
  var footer = document.querySelector('.site-footer');
  if (!main || !footer || !window.fetch || !('IntersectionObserver' in window)) return;
  var url = main.getAttribute('data-next');
  var here = location.pathname.split('/').pop() || 'index.html';
  var done = false;

  var io = new IntersectionObserver(function (entries) {
    if (done || !entries.some(function (e) { return e.isIntersecting; })) return;
    done = true; io.disconnect();
    fetch(url).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var src = doc.querySelector('main');
      if (!src) return;
      var wrap = document.createElement('div');
      wrap.className = 'next-page';
      wrap.setAttribute('data-url', url);
      [].forEach.call(src.children, function (el) {
        if (el.classList.contains('cta-band')) return;   // this page already ends with one
        wrap.appendChild(document.importNode(el, true));
      });
      main.parentNode.insertBefore(wrap, main.nextSibling);
      // Keep the address bar in step with what is on screen.
      var top = wrap.querySelector('.page-hero') || wrap;
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var past = e.boundingClientRect.top < window.innerHeight * 0.5;
          try { history.replaceState(null, '', past ? url : here); } catch (err) {}
          document.title = past ? (doc.title || document.title) : document.title;
        });
      }, { threshold: [0, 0.5, 1] }).observe(top);
    }).catch(function () {});
  }, { rootMargin: '0px 0px 700px 0px' });
  io.observe(footer);
})();
