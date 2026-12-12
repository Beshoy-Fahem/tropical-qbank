(function () {
  'use strict';

  var KEY = 'tq:v1';
  var DATA = null, QIDX = {}, BYCHAP = {}, HAW = [];
  var S = load();

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return { a: raw.a || {}, w: raw.w || [], h: raw.h || [] };
      }
    } catch (e) {}
    return { a: {}, w: [], h: [] };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function has(arr, v) { return arr.indexOf(v) >= 0; }
  function add(arr, v) { if (!has(arr, v)) arr.push(v); }
  function del(arr, v) { var i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); }

  function theme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function toggleTheme() {
    var next = theme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('tq:theme.v1', next); } catch (e) {}
    render();
  }

  // ---------- stats ----------
  function stats() {
    var answered = 0, correct = 0;
    for (var id in S.a) {
      if (!QIDX[id] || id.charAt(0) === 'H') continue;
      answered++;
      if (S.a[id] === QIDX[id].a) correct++;
    }
    return { answered: answered, correct: correct, wrong: S.w.length, hard: S.h.length, total: DATA.questions.length };
  }

  // ---------- views ----------
  function header(title, opts) {
    opts = opts || {};
    var back = opts.back ? '<button class="iconbtn" data-go="' + opts.back + '" aria-label="رجوع">→</button>' : '';
    var star = opts.star ? '<button class="iconbtn' + (has(S.h, opts.star) ? ' on' : '') + '" data-star="' + opts.star + '" aria-label="سؤال صعب">★</button>' : '';
    var st = stats();
    var pct = st.total ? Math.round(st.answered / st.total * 100) : 0;
    return '<div class="top"><div class="top-in">' + back +
      '<h1>' + esc(title) + '</h1>' + star +
      '<button class="iconbtn" data-theme-toggle aria-label="الوضع الليلي">' + (theme() === 'dark' ? '☀︎' : '☾') + '</button>' +
      '</div><div class="bar"><i style="width:' + pct + '%"></i></div></div>';
  }

  function viewHome() {
    var st = stats();
    var pct = st.total ? Math.round(st.correct / st.total * 100) : 0;
    var html = header('Tropical Medicine — بنك الأسئلة', {});
    html += '<div class="wrap"><div class="hero">' +
      '<h2>بنك أسئلة Tropical Medicine</h2>' +
      '<p>' + st.total + ' سؤال · 11 فصل · إجابات وتفسير من مفتاح الإجابة</p></div>';
    html += '<div class="stats">' +
      '<div class="stat"><b>' + st.answered + '</b><span>جاوبت</span></div>' +
      '<div class="stat"><b>' + st.correct + '</b><span>صح</span></div>' +
      '<div class="stat"><b>' + st.wrong + '</b><span>غلط</span></div>' +
      '<div class="stat"><b>' + st.hard + '</b><span>صعب</span></div></div>';
    html += '<div class="shortcuts">' +
      '<button class="shortcut" data-go="#/wrong"><span class="n">' + st.wrong + '</span><span class="tx"><b>اللي غلطت فيه</b><small>راجع أخطاءك</small></span></button>' +
      '<button class="shortcut" data-go="#/hard"><span class="n">' + st.hard + '</span><span class="tx"><b>الأسئلة الصعبة</b><small>اللي علّمت عليها ★</small></span></button>' +
      '</div>';
    var hawDone = HAW.filter(function (q) { return S.a[q.i]; }).length;
    html += '<button class="ch" data-go="#/hawary" style="margin-bottom:8px">' +
      '<div class="ch-top"><span class="ch-num" style="background:var(--star);color:#12111b">ه</span>' +
      '<span class="ch-t" style="direction:rtl;text-align:right">هواري</span><span class="ch-c">' + HAW.length + ' سؤال</span></div>' +
      '<div class="ch-s" style="direction:rtl;text-align:right">أسئلة من ملف د. هواري بإجابات مفتاحه</div>' +
      '<div class="ch-bar"><i style="width:' + (HAW.length ? Math.round(hawDone / HAW.length * 100) : 0) + '%"></i></div></button>';
    html += '<div class="chlist">';
    DATA.chapters.forEach(function (c) {
      var qs = BYCHAP[c.n] || [];
      var done = qs.filter(function (q) { return S.a[q.i]; }).length;
      var p = qs.length ? Math.round(done / qs.length * 100) : 0;
      html += '<button class="ch" data-go="#/c/' + c.n + '">' +
        '<div class="ch-top"><span class="ch-num">' + (c.n < 10 ? '0' + c.n : c.n) + '</span>' +
        '<span class="ch-t">' + esc(c.t) + '</span><span class="ch-c">' + c.count + ' سؤال</span></div>' +
        '<div class="ch-s">' + esc(c.s) + '</div>' +
        '<div class="ch-bar"><i style="width:' + p + '%"></i></div></button>';
    });
    html += '</div>';
    html += '<p class="sub">الإجابات والتفسير منقولة زي ما هي من مفتاح الإجابة في آخر الملف.</p>';
    html += '</div>';
    return html;
  }

  function viewChapter(n) {
    var ch = DATA.chapters.filter(function (c) { return c.n === n; })[0];
    var qs = BYCHAP[n] || [];
    if (!ch) return viewHome();
    var done = qs.filter(function (q) { return S.a[q.i]; }).length;
    var html = header('الفصل ' + n, { back: '#/' });
    html += '<div class="wrap">';
    html += '<h2 class="chtitle">' + esc(ch.t) + '</h2>';
    html += '<p class="sub">' + qs.length + ' سؤال · جاوبت ' + done + '</p>';
    html += '<p class="chtopics">' + esc(ch.s) + '</p>';
    html += '<div class="chips">';
    qs.forEach(function (q) {
      var cls = '';
      if (S.a[q.i]) cls = S.a[q.i] === q.a ? ' ok' : ' no';
      html += '<button class="chip' + cls + '" data-go="#/q/' + q.i + '">' +
        '<span>' + String(Number(q.i.slice(1))) + '</span>' +
        (has(S.h, q.i) ? '<span class="st">★</span>' : '') + '</button>';
    });
    html += '</div>';
    html += '<div class="row"><button class="btn primary" data-go="#/q/' + qs[0].i + '">ابدأ من أول سؤال</button></div>';
    html += '</div>';
    return html;
  }

  function viewQuestion(id, back) {
    var q = QIDX[id];
    if (!q) return viewHome();
    var isHaw = q.i.charAt(0) === 'H';
    var qs = isHaw ? HAW : (BYCHAP[q.c] || []);
    var ch = isHaw ? null : DATA.chapters.filter(function (c) { return c.n === q.c; })[0];
    var pos = 0;
    qs.forEach(function (x, i) { if (x.i === q.i) pos = i; });
    var ans = S.a[id] || null;
    var correct = ans === q.a;
    var home = isHaw ? '#/hawary' : ('#/c/' + q.c);
    var meta = isHaw ? ('سؤال ' + q.n) : ('الفصل ' + q.c + ' — ' + (ch ? ch.t : ''));

    var html = header('سؤال ' + (pos + 1) + ' من ' + qs.length, { back: back || home, star: id });
    html += '<div class="wrap"><div class="qcard">';
    html += '<div class="qmeta"><span class="tag">' + (isHaw ? 'هواري ' + q.n : q.i) + '</span><span class="tag">' + esc(meta) + '</span></div>';
    if (q.v) html += '<p class="vig">' + esc(q.v) + '</p>';
    html += '<p class="stem">' + esc(q.s) + '</p>';
    (q.g || []).forEach(function (src) {
      html += '<img class="qimg" src="' + esc(src) + '" alt="" loading="lazy">';
    });
    html += '<div class="opts">';
    q.o.forEach(function (text, i) {
      var letter = q.k[i];
      var cls = 'opt';
      if (ans) {
        if (letter === q.a) cls += ' is-good';
        else if (letter === ans) cls += ' sel-bad';
      }
      html += '<button class="' + cls + '" data-ans="' + letter + '" data-q="' + id + '"' + (ans ? ' disabled' : '') + '>' +
        '<span class="k">' + letter + '</span><span>' + esc(text) + '</span></button>';
    });
    html += '</div>';

    if (ans && (q.e || !correct)) {
      html += '<div class="explain ' + (correct ? 'ok' : 'no') + '">';
      html += '<h4>' + (correct ? 'إجابة صحيحة ✓' : 'إجابة غلط ✗ — الصح ' + q.a) + '</h4>';
      if (q.e) html += '<p class="why"><b class="lbl">التفسير من مفتاح الإجابة:</b> ' + esc(q.e) + '</p>';
      if (q.f) html += '<p class="note">الإجابة دي مش من الكتب — زي ما اتجاوبت في الامتحان.</p>';
      html += '</div>';
      html += '<div class="row">' +
        '<button class="btn" data-retry="' + id + '">حاول تاني</button>' +
        '<button class="btn" data-star="' + id + '">' + (has(S.h, id) ? 'شيل من الصعب' : 'علّم صعب ★') + '</button>' +
        '</div>';
    }

    html += '<div class="row">' +
      '<button class="btn" data-go="' + (pos > 0 ? '#/q/' + qs[pos - 1].i : home) + '">' + (pos > 0 ? 'السابق' : (isHaw ? 'هواري' : 'الفصل')) + '</button>' +
      '<button class="btn primary" data-go="' + (pos < qs.length - 1 ? '#/q/' + qs[pos + 1].i : home) + '">' + (pos < qs.length - 1 ? 'التالي' : 'خلص') + '</button>' +
      '</div>';
    html += '</div></div>';
    return html;
  }

  function viewHawary() {
    var html = header('هواري', { back: '#/' });
    html += '<div class="wrap">';
    html += '<p class="sub">' + HAW.length + ' سؤال من ملف د. هواري — الإجابات من مفتاح إجابته، و3 منهم متصححين.</p>';
    html += '<div class="rows">';
    HAW.forEach(function (q) {
      var st = S.a[q.i] ? (S.a[q.i] === q.a ? '✓' : '✗') : '';
      html += '<button class="rowitem" data-go="#/q/' + q.i + '">' +
        '<span class="id">' + q.n + '</span>' +
        '<span class="tx">' + esc(q.s) + '</span>' +
        '<span class="st">' + st + (has(S.h, q.i) ? '★' : '') + '</span></button>';
    });
    html += '</div></div>';
    return html;
  }

  function viewList(kind) {
    var ids = kind === 'wrong' ? S.w.slice() : S.h.slice();
    var title = kind === 'wrong' ? 'اللي غلطت فيه' : 'الأسئلة الصعبة';
    var html = header(title, { back: '#/' });
    html += '<div class="wrap">';
    if (!ids.length) {
      html += '<p class="empty">' + (kind === 'wrong'
        ? 'مفيش أسئلة غلط. أي سؤال تغلط فيه هيتحط هنا لوحده.'
        : 'مفيش أسئلة معلّمة كصعبة. اضغط ★ في أي سؤال.') + '</p>';
      return html + '</div>';
    }
    html += '<p class="sub">' + ids.length + ' سؤال</p><div class="rows">';
    ids.forEach(function (id) {
      var q = QIDX[id];
      if (!q) return;
      var st = S.a[id] === q.a ? '✓' : '✗';
      html += '<button class="rowitem" data-go="#/q/' + id + '">' +
        '<span class="id">' + id + '</span>' +
        '<span class="tx">' + esc(q.s) + '</span>' +
        '<span class="st">' + st + '</span></button>';
    });
    html += '</div>';
    if (kind === 'wrong') html += '<div class="row"><button class="btn" data-clear="wrong">مسح الخانة دي</button></div>';
    if (kind === 'hard') html += '<div class="row"><button class="btn" data-clear="hard">مسح الخانة دي</button></div>';
    html += '</div>';
    return html;
  }

  // ---------- routing ----------
  var backStack = {};

  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'c' && parts[1]) return viewChapter(Number(parts[1]));
    if (parts[0] === 'q' && parts[1]) return viewQuestion(parts[1], backStack[parts[1]]);
    if (parts[0] === 'hawary') return viewHawary();
    if (parts[0] === 'wrong') return viewList('wrong');
    if (parts[0] === 'hard') return viewList('hard');
    return viewHome();
  }

  function render() {
    document.getElementById('app').innerHTML = route();
    window.scrollTo(0, 0);
  }

  function go(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  // ---------- events ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go],[data-ans],[data-star],[data-retry],[data-clear],[data-theme-toggle]') : null;
    if (!t) return;

    if (t.hasAttribute('data-theme-toggle')) { toggleTheme(); return; }

    if (t.hasAttribute('data-go')) { go(t.getAttribute('data-go')); return; }

    if (t.hasAttribute('data-ans')) {
      var id = t.getAttribute('data-q');
      var letter = t.getAttribute('data-ans');
      var q = QIDX[id];
      if (!q || S.a[id]) return;
      S.a[id] = letter;
      if (letter === q.a) del(S.w, id); else add(S.w, id);
      save();
      render();
      return;
    }

    if (t.hasAttribute('data-retry')) {
      var rid = t.getAttribute('data-retry');
      delete S.a[rid];
      save();
      render();
      return;
    }

    if (t.hasAttribute('data-star')) {
      var sid = t.getAttribute('data-star');
      if (has(S.h, sid)) del(S.h, sid); else add(S.h, sid);
      save();
      render();
      return;
    }

    if (t.hasAttribute('data-clear')) {
      var kind = t.getAttribute('data-clear');
      if (kind === 'wrong') S.w = [];
      if (kind === 'hard') S.h = [];
      save();
      render();
      return;
    }
  });

  window.addEventListener('hashchange', render);

  // ---------- boot ----------
  fetch('questions.json').then(function (r) { return r.json(); }).then(function (d) {
    DATA = d;
    DATA.questions.forEach(function (q) {
      QIDX[q.i] = q;
      (BYCHAP[q.c] = BYCHAP[q.c] || []).push(q);
    });
    (DATA.hawary || []).forEach(function (q) { QIDX[q.i] = q; HAW.push(q); });
    // remember where a question was opened from, for the back button
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-go^="#/q/"]') : null;
      if (!t) return;
      var id = t.getAttribute('data-go').split('/')[2];
      var from = location.hash || '#/';
      if (from.indexOf('/q/') < 0) backStack[id] = from;
    }, true);
    render();
  }).catch(function () {
    document.getElementById('app').innerHTML = '<p class="empty">مش قادر أحمّل بيانات الأسئلة. جرّب تحديث الصفحة.</p>';
  });
})();
