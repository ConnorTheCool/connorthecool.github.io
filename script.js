// Adds motion only. Without this file, everything shows in its finished state.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  // Screen height, held steady while a phone's address bar hides and shows
  var vw = innerWidth, vh = innerHeight;

  // Things that play once when they come into view
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.closest('.wait').classList.remove('wait'); seen.unobserve(e.target); }
    });
  }, { threshold: 0.6, rootMargin: '0px 0px -12% 0px' });
  function playOnce(el, trigger) { el.classList.add('wait'); seen.observe(trigger); }

  // Middle of an element, measured from the top of the page
  function middle(el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2 + scrollY; }

  // How far an element has travelled up the screen: 0 when it starts moving into view, 1 when done.
  // If it is already on screen before any scrolling, it starts from there.
  function progress(el, from, to) {
    var mid = middle(el), start = Math.min(vh * from, mid), end = Math.min(vh * to, start - vh * 0.2);
    return Math.max(0, Math.min(1, (start - (mid - scrollY)) / (start - end)));
  }

  var scenes = [];

  // Market Desk: dots spread out with the scroll, then one market breaks out in gold.
  // Scrolling back up undoes it, and a different market breaks out the next time.
  document.querySelectorAll('.moves').forEach(function (el) {
    var rows = [].slice.call(el.querySelectorAll('div'));
    var usual = [55, 41, 46, 52, 63, 35], breakout = [8, 91, 94, 93, 9, 92]; // made-up positions, in row order
    var pick = 3, played = false;
    scenes.push(function () {
      var p = progress(el, 0.96, 0.62);
      if (p === 0 && played) {
        pick = (pick + 1 + Math.floor(Math.random() * (rows.length - 1))) % rows.length;
        played = false;
      }
      var out = Math.max(0, (p - 0.35) / 0.65);
      if (out > 0) played = true;
      rows.forEach(function (row, i) {
        var odd = i === pick, far = odd ? breakout[i] : usual[i];
        row.classList.toggle('odd', odd && out > 0);
        row.classList.toggle('down', odd && far < 50);
        row.querySelector('s').style.setProperty('--x', (50 + (far - 50) * (odd ? out : Math.min(1, p / 0.5))).toFixed(2) + '%');
      });
    });
  });

  // Square grid: fills with the scroll, then the rejected ideas empty out, then gold.
  // Where it sits high on the first screen (desktop home page), it plays by itself instead.
  document.querySelectorAll('.grid77').forEach(function (grid) {
    if (middle(grid) < vh * 0.6) { playOnce(grid, grid); return; }
    grid.classList.add('scrub');
    var cells = [].slice.call(grid.children), n = cells.length;
    scenes.push(function () {
      var p = progress(grid, 0.94, 0.58), filled = p / 0.35 * n, settled = (p - 0.35) / 0.55 * n;
      cells.forEach(function (c, i) {
        var done = c.className.indexOf('p') === 0 ? p > 0.95 : i < settled;
        c.classList.toggle('blank', i >= filled);
        c.classList.toggle('lit', i < filled && !done);
      });
    });
  });

  // Futures Desk bars: one per strategy, with the counts
  var bars = document.querySelector('.ticks');
  if (bars) {
    var ticks = bars.querySelectorAll('i'), nums = document.querySelectorAll('.counts b');
    scenes.push(function () {
      var k = Math.round(progress(bars, 0.96, 0.64) * ticks.length);
      ticks.forEach(function (t, i) { t.classList.toggle('off', i >= k); });
      nums[0].textContent = Math.min(k, 63);
      nums[1].textContent = Math.max(0, Math.min(k - 63, 13));
      nums[2].textContent = Math.max(0, k - 76);
    });
  }

  // Career chart: the line reaches each entry as that entry comes up the screen
  var chart = document.querySelector('.chart');
  if (chart) {
    var items = [].slice.call(document.querySelectorAll('.log article')), dots = chart.querySelectorAll('.dots i');
    var when = chart.querySelector('.quote span'), what = chart.querySelector('.quote b'), shown = -1;
    var xs = items.map(function (a) { return +a.dataset.x; });
    scenes.push(function () {
      var c = chart.getBoundingClientRect(), stacked = c.width > innerWidth * 0.8;
      var top = stacked ? Math.max(0, c.bottom) : 0, line = top + (vh - top) * 0.62, at = 0;
      var tops = items.map(function (a) { return a.getBoundingClientRect().top; });
      while (at < items.length - 1 && tops[at + 1] <= line) at++;
      if (getComputedStyle(chart).position === 'static') at = items.length - 1; // not pinned: show it finished
      var t = xs[at];
      if (at < items.length - 1) t += (xs[at + 1] - t) * Math.max(0, Math.min(1, (line - tops[at]) / (tops[at + 1] - tops[at])));
      else t = 110;
      chart.style.setProperty('--t', t.toFixed(2) + '%');
      if (at === shown) return;
      shown = at;
      items.forEach(function (a, i) { a.classList.toggle('now', i === at); });
      dots.forEach(function (d, i) { d.classList.toggle('off', i > at); d.classList.toggle('now', i === at); });
      when.textContent = items[at].querySelector('.when').textContent;
      what.textContent = items[at].querySelector('h3').textContent;
    });
  }

  var queued = false;
  function draw() { queued = false; scenes.forEach(function (s) { s(); }); }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () {
    if (innerWidth !== vw) { vw = innerWidth; vh = innerHeight; }
    queue();
  });
  draw();
})();
