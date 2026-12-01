/* ============================================================
   홈페이지 공개 주소: 배포 후 아래 따옴표 안에 한 번만 적으세요.
   예) 'https://example.com'  (끝에 / 없이)
   sitemap.xml 과 robots.txt 의 [배포 후 입력]도 같은 주소로 바꿉니다.
   ============================================================ */
var SITE_URL = '';

(function () {
  var doc = document, root = doc.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };

  /* 공개 주소 반영 */
  if (SITE_URL) {
    var page = location.pathname.split('/').pop() || 'index.html';
    var full = SITE_URL + '/' + (page === 'index.html' ? '' : page);
    var can = doc.querySelector('link[rel="canonical"]'); if (can) can.href = full;
    var ou = doc.querySelector('meta[property="og:url"]'); if (ou) ou.content = full;
    var oi = doc.querySelector('meta[property="og:image"]'); if (oi) oi.content = SITE_URL + '/images/og.png';
  }

  /* 선 아이콘 (같은 두께의 인라인 SVG) */
  var I = {
    tree: '<circle cx="12" cy="9" r="7"/><path d="M12 7v15M12 13l3.5-3M12 11 9 8.5"/>',
    phone: '<path d="M6 3h3l2 5-2.5 2a12 12 0 0 0 5.5 5.5l2-2.5 5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
    mail: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>',
    chat: '<path d="M4 5h16v11h-8l-5 4v-4H4z"/>',
    pin: '<path d="M12 21s7-6.5 7-11.5a7 7 0 1 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
    insta: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.500"/><path d="M16.500 7.500h.01"/>',
    blog: '<path d="M5 3h10l4 4v14H5zM9 11h6M9 15h6"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    down: '<path d="M12 4v16M6 14l6 6 6-6"/>',
    check: '<path d="m4 12.500 5 5L20 6.500"/>'
  };
  $$('[data-ico]').forEach(function (el) {
    el.classList.add('ico'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + (I[el.dataset.ico] || '') + '</svg>';
  });

  /* 파일이 있으면 자동 사용: 로고, 채널 아이콘 */
  function probe(src, ok, no) {
    var im = new Image();
    im.onload = function () { ok(src); };
    im.onerror = no || function () {};
    im.src = src;
  }
  probe('images/logo.png', function (src) {
    $$('.logo').forEach(function (a) { a.innerHTML = '<img src="' + src + '" alt="보험나무 로고">'; });
    var fav = doc.querySelector('link[rel="icon"]'); if (fav) { fav.type = 'image/png'; fav.href = src; }
  });
  ['instagram', 'blog', 'place', 'kakao'].forEach(function (n) {
    var list = $$('[data-brand="' + n + '"]');
    if (list.length) probe('images/icon-' + n + '.png', function (src) {
      list.forEach(function (el) { el.innerHTML = '<img src="' + src + '" alt="">'; });
    });
  });

  /* 첫 화면 사진·영상: 실제로 불러와지면 hero--media 적용 */
  var hero = doc.querySelector('.hero');
  if (hero) {
    var hi = doc.getElementById('hero-img'), hv = doc.getElementById('hero-video');
    var on = function (el) { el.hidden = false; hero.classList.add('hero--media'); };
    if (hi) { if (hi.complete && hi.naturalWidth) on(hi); else hi.addEventListener('load', function () { on(hi); }); }
    if (hv) {
      if (calm) hv.autoplay = false;
      if (hv.readyState >= 2) on(hv); else hv.addEventListener('loadeddata', function () { on(hv); });
    }
  }

  /* 상단 메뉴 */
  var hd = doc.getElementById('hd'), tg = doc.querySelector('.hd__tg');
  function menu(open) { hd.classList.toggle('is-open', open); tg.setAttribute('aria-expanded', open); tg.textContent = open ? '닫기' : '메뉴'; }
  if (tg) {
    tg.addEventListener('click', function () { menu(!hd.classList.contains('is-open')); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('is-open')) { menu(false); tg.focus(); } });
  }

  /* 스크롤: 메뉴 배경, 이미지 띠 패럴랙스 */
  var bands = calm ? [] : $$('.band > img'), tick = false;
  function onScroll() {
    tick = false;
    hd.classList.toggle('is-on', scrollY > 12);
    bands.forEach(function (im) {
      var r = im.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      im.style.transform = 'translateY(' + Math.max(-7, Math.min(7, p * -7)).toFixed(2) + '%)';
    });
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* 등장 모션 */
  requestAnimationFrame(function () { root.classList.add('ready'); });
  var rv = $$('.rv');
  $$('[data-stagger]').forEach(function (g) {
    $$('.rv', g).forEach(function (el, i) { el.style.setProperty('--d', (i * 0.08).toFixed(2) + 's'); });
  });
  if (!('IntersectionObserver' in window) || calm) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });

    /* 숫자 올라가기 (HTML에는 실제 값이 그대로 있음) */
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = Number(el.dataset.count), t0 = performance.now();
        (function step(t) {
          var k = Math.max(0, Math.min(1, (t - t0) / 1200));
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString('ko-KR');
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    $$('[data-count]').forEach(function (el) { co.observe(el); });
  }

  /* 사진 묶음: images/product-4.jpg 부터 번호 순서대로 있는 만큼만 표시 */
  $$('[data-gallery]').forEach(function (sec) {
    var from = +sec.dataset.from, to = +sec.dataset.to, box = sec.querySelector('[data-box]');
    (function next(n) {
      if (n > to) return;
      probe('images/product-' + n + '.jpg', function (src) {
        sec.hidden = false;
        var f = doc.createElement('figure'), im = new Image();
        im.src = src; im.alt = '교육 자료 사진 ' + n; im.loading = 'lazy'; im.dataset.zoom = '';
        f.appendChild(im); box.appendChild(f); zoomable(im);
        next(n + 1);
      });
    })(from);
  });

  /* 확대 보기 */
  var lb, cur = 0;
  function shots() { return $$('img[data-zoom]').filter(function (i) { return i.naturalWidth; }); }
  function show(n) {
    var s = shots(); cur = (n + s.length) % s.length;
    var im = lb.querySelector('img'); im.src = s[cur].src; im.alt = s[cur].alt;
  }
  function openBox(img) {
    if (!lb) {
      lb = doc.createElement('dialog'); lb.className = 'lb'; lb.setAttribute('aria-label', '사진 크게 보기');
      lb.innerHTML = '<img alt=""><button class="lb__x">닫기</button><button class="lb__p">이전</button><button class="lb__n">다음</button>';
      doc.body.appendChild(lb);
      lb.querySelector('.lb__x').onclick = function () { lb.close(); };
      lb.querySelector('.lb__p').onclick = function () { show(cur - 1); };
      lb.querySelector('.lb__n').onclick = function () { show(cur + 1); };
      lb.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') show(cur - 1);
        if (e.key === 'ArrowRight') show(cur + 1);
      });
    }
    show(shots().indexOf(img)); lb.showModal();
  }
  function zoomable(im) {
    var go = function () {
      im.classList.add('zoomable'); im.tabIndex = 0; im.setAttribute('role', 'button');
      im.addEventListener('click', function () { openBox(im); });
      im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBox(im); } });
    };
    if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
  }
  $$('img[data-zoom]').forEach(zoomable);
})();
