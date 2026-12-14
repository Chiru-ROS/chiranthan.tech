// The light on the tool board follows the cursor, pictures lean a little towards it,
// and the box at the bottom of the page takes typed commands. The site works without this file.
(function () {
  'use strict';
  var root = document.documentElement, many = function (q) { return [].slice.call(document.querySelectorAll(q)); };
  var motion = root.classList.contains('lively'), touch = window.matchMedia('(hover: none)').matches;

  // --------------------------------------- things settle into place as they are reached
  if ('IntersectionObserver' in window) {                                        // .calm (the device asks for less motion) only fades
    var settle = many('.pic, .wiring'), vh = window.innerHeight;
    settle.forEach(function (x) { if (x.getBoundingClientRect().top < vh) x.classList.add('in', 'stay'); });        // already on screen: leave it be
    root.classList.add('anim');
    var eye = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); eye.unobserve(e.target); } }); }, { threshold: .2 });
    settle.forEach(function (x) { if (!x.classList.contains('in')) eye.observe(x); });
  }

  // ------------------ no mouse on a phone: there the light and the lean follow the scrolling
  if (touch && motion) {
    var boards = many('.board, .pic.photo'), due = false;
    var sweep = function () {
      due = false; var H = window.innerHeight;
      boards.forEach(function (b) {
        var r = b.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40) return;
        var t = Math.max(-.6, Math.min(.6, (r.top + r.height / 2) / H - .5));
        b.style.setProperty('--lx', (50 + t * 90).toFixed(1) + '%'); b.style.setProperty('--ly', (45 - t * 110).toFixed(1) + '%');
        b.style.setProperty('--sx', (-t * 16).toFixed(1) + 'px'); b.style.setProperty('--sy', (8 + t * 16).toFixed(1) + 'px');
        if (!b.classList.contains('wall')) { var k = Math.min(r.width / 30, 12); b.style.setProperty('--dx', (t * k * .5).toFixed(1) + 'px'); b.style.setProperty('--dy', (t * k * -1.2).toFixed(1) + 'px'); }
      });
    };
    window.addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(sweep); } }, { passive: true });
    window.addEventListener('resize', sweep); sweep();
  }

  // ---------------------------------------------------------------- light and lean
  if (window.matchMedia('(hover: hover)').matches) document.querySelectorAll('[data-light]').forEach(function (el) {
    var pics = el.matches('.board') ? [] : [].slice.call(el.querySelectorAll('.pic')), boards = el.matches('.board') ? [el] : pics;
    el.addEventListener('pointermove', function (e) {
      boards.forEach(function (b) {
        var r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        x = Math.max(-.5, Math.min(.5, x)); y = Math.max(-.5, Math.min(.5, y));      // the cursor may be over the words beside it
        b.style.setProperty('--lx', e.clientX - r.left + 'px'); b.style.setProperty('--ly', e.clientY - r.top + 'px');
        // the shadow falls away from the light
        b.style.setProperty('--sx', (-x * 22).toFixed(1) + 'px'); b.style.setProperty('--sy', (8 - y * 20).toFixed(1) + 'px');
        if (pics.length) { var k = Math.min(r.width / 30, 16); b.style.setProperty('--dx', (x * k).toFixed(1) + 'px'); b.style.setProperty('--dy', (y * k).toFixed(1) + 'px'); }
      });
    }, { passive: true });
    el.addEventListener('pointerleave', function () { boards.forEach(function (b) { ['--lx', '--ly', '--sx', '--sy', '--dx', '--dy'].forEach(function (v) { b.style.removeProperty(v); }); }); });
  });

  // ------------------------------------------------ "I build ..." types itself out
  var typed = document.getElementById('typed'), still = document.getElementById('still');
  if (typed) {
    var lines = typed.dataset.words.split('|'), at0 = 0, len = lines[0].length, back = true, timer = 0, off = false, seen = true;
    try { off = localStorage.getItem('typing') === 'off'; } catch (e) {}
    var turn = function () {
      timer = 0; if (off || !seen || document.hidden) return;
      var w = lines[at0], wait;
      if (back) { len--; wait = 30; if (len <= 0) { at0 = (at0 + 1) % lines.length; back = false; wait = 260; } }
      else { w = lines[at0]; len++; wait = 62; if (len >= w.length) { back = true; wait = 2000; } }
      typed.textContent = lines[at0].slice(0, Math.max(len, 0)) || '\u200b'; timer = setTimeout(turn, wait);
    };
    var wake = function (ms) { clearTimeout(timer); timer = setTimeout(turn, ms || 400); };
    still.hidden = false;
    var label = function () { still.textContent = off ? 'Play' : 'Pause'; still.setAttribute('aria-label', (off ? 'Play' : 'Pause') + ' the typing'); };
    still.addEventListener('click', function () {
      off = !off; label(); try { localStorage.setItem('typing', off ? 'off' : 'on'); } catch (e) {}
      if (off) { clearTimeout(timer); len = lines[at0].length; back = true; typed.textContent = lines[at0]; } else wake(200);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) wake(timer ? 600 : 400); }).observe(typed);
    label(); wake(2600);
  }
  var toterm = document.getElementById('toterm');
  if (toterm) toterm.addEventListener('click', function (e) {
    e.preventDefault(); document.getElementById('term').scrollIntoView({ block: 'center' }); document.getElementById('cmd').focus({ preventScroll: true });
  });

  // ----------------------------------------- a short clip plays while it is pointed at
  many('[data-clip]').forEach(function (pic) {
    var host = pic.closest('a') || pic, v, timer;
    var start = function () {
      if (v) return;
      v = document.createElement('video'); v.muted = v.playsInline = true; v.loop = !touch; v.src = pic.dataset.clip; v.setAttribute('aria-hidden', 'true');
      v.addEventListener('playing', function () { if (v) pic.appendChild(v); }, { once: true });
      v.play().catch(function () {});
      if (touch) { v.addEventListener('ended', stop); timer = setTimeout(stop, 4900); }                  // nobody asked for it there, so one short look
    }, stop = function () { clearTimeout(timer); if (v) { v.pause(); v.remove(); v = null; } };
    if (!touch) { host.addEventListener('pointerenter', start); host.addEventListener('pointerleave', stop); }
    else if (motion && 'IntersectionObserver' in window && !(navigator.connection && navigator.connection.saveData))      // on a phone it plays while it is in the middle of the screen
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) start(); else stop(); }, { rootMargin: '-25% 0px -25% 0px', threshold: .4 }).observe(pic);
  });

  // ---------------------------------------------- photos and videos open full screen
  var shots = many('[data-shot]'), list = [], now = 0, view, stage, words;
  if (document.querySelector('.gallery')) shots.sort(function (a, b) { return a.parentNode.style.order - b.parentNode.style.order; });      // the two columns are written one after the other
  function zoomed() { return !!window.visualViewport && visualViewport.scale > 1.02; }
  function icon(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function make() {
    view = document.createElement('dialog'); view.className = 'view'; view.setAttribute('aria-label', 'Photo viewer');
    view.innerHTML = '<div class="stage"></div><div class="words" aria-live="polite"></div>' +
      '<button type="button" class="prev" aria-label="Previous">' + icon('M15 4 7 12l8 8') + '</button><button type="button" class="next-shot" aria-label="Next">' + icon('M9 4l8 8-8 8') + '</button>' +
      '<button type="button" class="shut" aria-label="Close">' + icon('M5 5l14 14M19 5 5 19') + '</button>';
    document.body.appendChild(view); stage = view.children[0]; words = view.children[1];
    view.querySelector('.prev').onclick = function () { step(-1); }; view.querySelector('.next-shot').onclick = function () { step(1); }; view.querySelector('.shut').onclick = function () { view.close(); };
    view.addEventListener('close', function () { stage.textContent = ''; list[now].focus({ preventScroll: true }); list[now].scrollIntoView({ block: 'nearest' }); });
    document.addEventListener('keydown', function (e) { if (!view.open || e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } });
    stage.addEventListener('click', function (e) { if (e.target === stage) view.close(); });
    var x0 = null;
    if (window.visualViewport) visualViewport.addEventListener('resize', function () { stage.style.touchAction = zoomed() ? 'auto' : ''; });      // zoomed in, a finger looks around
    stage.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 && !zoomed() ? e.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener('touchend', function (e) { var d = x0 === null ? 0 : e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50) step(d < 0 ? 1 : -1); });
  }
  function show(i) {
    now = (i + list.length) % list.length;
    var a = list[now], cap = a.dataset.cap || (a.parentNode.querySelector('figcaption') || {}).textContent || '', film = /\.mp4/.test(a.href), m = document.createElement(film ? 'video' : 'img');
    if (film) { m.controls = m.loop = m.muted = m.autoplay = m.playsInline = true; } else m.alt = cap;
    m.src = a.href; stage.textContent = ''; stage.appendChild(m);
    words.textContent = ''; var s = document.createElement('span'); s.textContent = cap; words.appendChild(s);
    if (a.dataset.to) { var l = document.createElement('a'); l.href = a.dataset.to; l.textContent = a.dataset.name; words.appendChild(l); }
    var n = list[(now + 1) % list.length].href; if (!/\.mp4/.test(n)) new Image().src = n;
  }
  function step(d) { show(now + d); }
  if (window.HTMLDialogElement) shots.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); if (!view) make();
      list = shots.filter(function (x) { return !x.closest('[hidden]'); }); view.showModal(); show(list.indexOf(a)); view.querySelector('.next-shot').focus({ preventScroll: true });
    });
    var v = a.querySelector('video');
    if (v && window.matchMedia('(hover: hover)').matches) { a.addEventListener('pointerenter', function () { v.play().catch(function () {}); }); a.addEventListener('pointerleave', function () { v.pause(); }); }
  });
  var picks = document.querySelector('.picks');
  if (picks) {
    picks.hidden = false;
    picks.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(picks.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      [].forEach.call(document.querySelectorAll('#shots li'), function (li) { li.hidden = b.dataset.pick !== 'all' && li.dataset.g.split(' ').indexOf(b.dataset.pick) < 0; });
    });
  }

  // ------------------------------------------------------------------- the résumé
  // Put Chiranthan_G_Resume.pdf in the published site and its links appear, with no rebuild.
  var cv = many('[data-resume]'), base = window.HOME === '/' ? '' : window.HOME, kept = function (k, v) { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  var showCv = function () { cv.forEach(function (x) { x.hidden = false; }); };
  if (cv.length && cv[0].hidden && window.fetch) fetch(base + '/Chiranthan_G_Resume.pdf', { method: 'HEAD' }).then(function (r) { if (r.ok) showCv(); }).catch(function () {});

  // ------------------------------------------------------------------- visitor count
  // One row per page opened: the page, the site it was opened from, and whether this browser is new here. Nothing about the person.
  // Open the site once with ?me on your own phone and computer, and they are left out.
  var here = location.pathname.replace(/(\/index)?(\.html)?\/*$/, '') || '/', notMe = false;
  if (/[?&]me\b/.test(location.search)) { kept('mine', '1'); notMe = true; if (history.replaceState) history.replaceState(null, '', location.pathname); }
  if (window.INBOX && location.hostname === 'chiranthan.tech' && !kept('mine') && !navigator.webdriver && navigator.sendBeacon) {
    var count = function () {
      if (document.hidden) { document.addEventListener('visibilitychange', count, { once: true }); return; }
      var from = ''; try { from = document.referrer && new URL(document.referrer).hostname; } catch (e) {}
      if (from === location.hostname) from = 'another page here';
      if (navigator.sendBeacon(window.INBOX, JSON.stringify({ kind: 'visit', page: here, from: from, fresh: !kept('seen') }))) kept('seen', '1');
    };
    setTimeout(count, 2500);                                                        // long enough to be a look, not a slip
  }

  // ------------------------------------------------------------------- the message box
  var note = document.getElementById('note'), sent = document.getElementById('sent');
  if (note) note.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (n) { return note.elements[n].value.trim(); }, send = note.querySelector('button');
    var empty = ['name', 'contact', 'body'].filter(function (n) { return !v(n); })[0];
    if (empty) { note.elements[empty].value = ''; note.reportValidity(); return; }
    var byMail = 'mailto:' + note.dataset.to + '?subject=' + encodeURIComponent('Message from ' + v('name')) + '&body=' + encodeURIComponent(v('body') + '\n\n' + v('name') + '\n' + v('contact'));
    var say = function (t, link) { sent.textContent = t; if (link) { var a = document.createElement('a'); a.href = byMail; a.textContent = link; sent.append(' ', a); } };
    if (!window.INBOX) { say('Your email app should open with the message ready to send. If it doesn’t, write to ' + note.dataset.to + '.'); location.href = byMail; return; }
    send.disabled = true; say('Sending…');
    var stop = window.AbortController ? new AbortController() : null, late = setTimeout(function () { if (stop) stop.abort(); }, 25000);
    fetch(window.INBOX, { method: 'POST', body: JSON.stringify({ kind: 'message', name: v('name'), contact: v('contact'), text: v('body'), trap: v('trap'), page: here }), signal: stop ? stop.signal : undefined })
      .then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw 0; note.reset(); say('Sent. Thank you, I’ll reply soon.'); })
      .catch(function () { say('That didn’t go through. Your message is still here: try again, or', 'send it by email'); })
      .then(function () { clearTimeout(late); send.disabled = false; });
  });

  // ------------------------------------------------------------------- typed commands
  var out = document.getElementById('out'), cmd = document.getElementById('cmd'), P = window.PROJECTS, past = [], at = 0;
  if (!out) return;
  function say(text, cls, href) {
    var d = document.createElement('div'), t = d;
    if (cls) d.className = cls;
    if (href) { t = document.createElement('a'); t.href = href; d.appendChild(t); }
    t.textContent = text; out.appendChild(d); return d;
  }
  function go(url) { setTimeout(function () { location.href = url; }, 350); }
  function find(q) {
    q = q.toLowerCase(); if (/^(my )?(delivery )?drone$/.test(q)) q = 'hoverparcel';
    var first = function (test) { return P.filter(test)[0]; }, starts = function (t) { return (' ' + t.toLowerCase()).indexOf(' ' + q) >= 0; };
    return first(function (p) { return p[0] === q || p[1].toLowerCase() === q; }) || first(function (p) { return (' ' + p[0] + ' ' + p[1].toLowerCase() + ' ').indexOf(' ' + q + ' ') >= 0; })
      || first(function (p) { return starts(p[0] + ' ' + p[1]); }) || first(function (p) { return starts(p[2]); }) || first(function (p) { return (p[0] + ' ' + p[1] + ' ' + p[2]).toLowerCase().indexOf(q) >= 0; });
  }
  var DO = {
    help: function () { say('projects     all my builds'); say('open arm     one build'); say('gallery      every photo'); say('about        who I am'); say('message      write to me'); say('resume       my résumé'); say('visitors     how many came by'); say('surprise me  a random build'); say('clear        empty this box'); },
    projects: function () { P.forEach(function (p) { say(p[1], '', p[3]); }); },
    open: function (q) { if (/^(paper|gallery|photos|resume|résumé)/i.test(q)) { DO[/^paper/i.test(q) ? 'papercraft' : /^r/i.test(q) ? 'resume' : 'gallery'](); return; } var p = q && find(q); if (p) { say('Opening ' + p[1] + '.'); go(p[3]); } else say(q ? 'I haven’t built “' + q + '” yet. Type projects to see what I have.' : 'Open what? Try open drone, or open arm.'); },
    about: function () { say('I’m Chiranthan, a final-year electronics student at BMSIT, Bengaluru. I build robots and drones. I do the hardware, and AI helps me with the software.'); say('All the facts', '', base + '/about'); },
    contact: function () { [].forEach.call(document.querySelectorAll('.say a'), function (a) { if (!a.closest('[hidden]')) say(a.textContent, '', a.href); }); },
    message: function () { say('Write it in the message box.'); note.scrollIntoView({ block: 'center' }); note.elements.name.focus({ preventScroll: true }); },
    resume: function () { if (cv.length && !cv[0].hidden) { say('Open my résumé', '', base + '/Chiranthan_G_Resume.pdf'); } else say('It isn’t up yet. Ask me for it: type message.'); },
    visitors: function () {
      if (!window.INBOX) { say('The counter isn’t running yet.'); return; }
      var line = say('Counting…');
      fetch(window.INBOX).then(function (r) { return r.json(); }).then(function (r) { if (!(r.people >= 0)) throw 0; line.textContent = r.people === 1 ? 'One person so far. You, probably.' : r.people + ' people have looked around here.'; }).catch(function () { line.textContent = 'I couldn’t count just now. Try again in a minute.'; });
    },
    gallery: function () { say('Opening every photo and video.'); go((window.HOME === '/' ? '' : window.HOME) + '/gallery'); },
    papercraft: function () { say('Opening my paper cars.'); go((window.HOME === '/' ? '' : window.HOME) + '/papercraft'); },
    surprise: function () { var p = P[Math.floor(Math.random() * P.length)]; say('How about this: ' + p[2]); say('Open ' + p[1], '', p[3]); },
    clear: function () { out.textContent = ''; },
    sudo: function () { say('You don’t need permission here. Hire me instead.'); }
  };
  DO.hi = DO.hello = function () { say('Hello! Type help to see what this can do.'); };
  DO.ls = DO.projects; DO.cv = DO.resume; DO.visits = DO.visitors; DO.write = DO.message; DO.who = DO.whois = DO.about;
  function run(raw) {
    var t = raw.trim(); if (!t) return;
    past.push(t); at = past.length;
    var row = say('> ' + t, 'you');
    var w = t.toLowerCase().split(/\s+/), f = Object.prototype.hasOwnProperty.call(DO, w[0]) && DO[w[0]], p;
    if (f) f(t.split(/\s+/).slice(1).join(' '));
    else if ((p = P.filter(function (x) { return x[0] === w.join('') || x[1].toLowerCase() === t.toLowerCase(); })[0])) DO.open(p[0]);
    else say('I don’t know “' + t + '”. Type help to see what works.');
    if (row.isConnected) out.scrollTop = row.offsetTop - 14;                          // the answer starts at the top of the box
  }
  cmd.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { run(cmd.value); cmd.value = ''; }
    else if (e.key === 'ArrowUp' && at > 0) { cmd.value = past[--at]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { at = Math.min(at + 1, past.length); cmd.value = past[at] || ''; e.preventDefault(); }
  });
  document.querySelector('.keys').addEventListener('click', function (e) { if (e.target.matches('button')) run(e.target.textContent); });
  out.addEventListener('click', function () { if (!String(window.getSelection())) cmd.focus({ preventScroll: true }); });
  say('Or look around by typing.'); say('> open drone', 'you'); say('HoverParcel, my delivery drone', '', P[0][3]);
  if (notMe) { out.textContent = ''; say('Done. Visits from this browser won’t be counted.'); document.getElementById('term').scrollIntoView({ block: 'center' }); }
})();
