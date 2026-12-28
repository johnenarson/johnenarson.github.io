// Latest Substack posts on the Writing page.
// 1) Render data/substack.json (refreshed daily by a GitHub Action).
// 2) Then ask the rss2json.com relay for the live feed, so a new post shows up
//    within the hour even if the daily job could not reach Substack.
(function () {
  var box = document.querySelector('[data-latest]');
  if (!box || !window.fetch) return;
  var FEED = 'https://johnenarson.substack.com/feed';
  var shown = '';
  var esc = function (s) { var e = document.createElement('div'); e.textContent = s || ''; return e.innerHTML; };
  var strip = function (s) { var e = document.createElement('div'); e.innerHTML = s || ''; return (e.textContent || '').trim(); };
  var ARROW = '<span class="post-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';

  // Add any post missing from the "Articles" archive list, newest first, under its year.
  function archive(posts) {
    var first = document.querySelector('.year');
    if (!first) return;
    var have = {};
    [].forEach.call(document.querySelectorAll('.articles a'), function (a) { have[a.href.replace(/\/$/, '')] = 1; });
    posts.slice().reverse().forEach(function (p) {
      var url = (p.url || '').split('?')[0].replace(/\/$/, '');
      if (!url || have[url] || !p.date) return;
      var yr = p.date.slice(0, 4), block = null;
      [].forEach.call(document.querySelectorAll('.year'), function (y) { var h = y.querySelector('h3'); if (h && h.textContent.trim() === yr) block = y; });
      if (!block) {
        block = document.createElement('div'); block.className = 'year';
        block.innerHTML = '<h3>' + yr + '</h3><ul class="articles"></ul>';
        first.parentNode.insertBefore(block, first); first = block;
      }
      var dt = new Date(p.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      var li = document.createElement('li');
      li.innerHTML = '<a href="' + encodeURI(url) + '" target="_blank" rel="noopener"><b>' + esc(p.title) + '</b><span>Substack · ' + dt + '</span></a>';
      var ul = block.querySelector('.articles'); ul.insertBefore(li, ul.firstChild);
      have[url] = 1;
    });
  }

  function render(posts) {
    posts = (posts || []).filter(function (p) { return p && p.title && p.url; });
    archive(posts);
    posts = posts.slice(0, 3);
    if (!posts.length) return;
    var key = posts.map(function (p) { return p.url; }).join('|');
    if (key === shown) return;
    shown = key;
    box.innerHTML = posts.map(function (p, i) {
      var dt = new Date(p.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      var img = esc(p.image);
      if (i === 0) {
        return '<a class="post is-lead" href="' + encodeURI(p.url) + '" target="_blank" rel="noopener">' +
          '<span class="post-blur" aria-hidden="true" style="background-image:url(\'' + img + '\')"></span>' +
          '<div class="post-img"><img src="' + img + '" alt="" loading="lazy"></div>' +
          '<div class="post-txt"><span class="post-date">Latest on Substack · ' + dt + '</span><b>' + esc(p.title) + '</b><span class="post-sub">' + esc(p.subtitle) + '</span>' +
          '<span class="post-more">' + ARROW + 'Read the latest</span></div></a>';
      }
      return '<a class="post" href="' + encodeURI(p.url) + '" target="_blank" rel="noopener"><div class="post-img"><img src="' + img + '" alt="" loading="lazy"></div>' +
        '<div class="post-txt"><span class="post-date">Substack · ' + dt + '</span><b>' + esc(p.title) + '</b><span class="post-sub">' + esc(p.subtitle) + '</span></div></a>';
    }).join('');
  }

  var saved = [];
  fetch('data/substack.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
    .then(function (d) { saved = (d && d.posts) || []; render(saved); })
    .catch(function () {})
    .then(function () {
      return fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(FEED)).then(function (r) { return r.json(); });
    })
    .then(function (d) {
      if (!d || d.status !== 'ok' || !d.items || !d.items.length) return;
      var live = d.items.map(function (it) {
        return {
          title: (it.title || '').trim(),
          subtitle: strip(it.description),
          url: (it.link || '').trim(),
          date: (it.pubDate || '').slice(0, 10),
          image: (it.enclosure && it.enclosure.link) || it.thumbnail || ''
        };
      });
      // Only switch if the live feed has something newer than the saved data.
      var newest = saved.length ? saved[0].date : '';
      if (!newest || live[0].date >= newest) render(live);
    })
    .catch(function () {});
})();
