/* =========================================================
   ARIA TOWNHOUSE — v3 허브 공통 UI (2026-12-24)
   1) 컴팩트 헤더 모바일 드로어
   2) 첫 접속 다이렉트 방문 안내 팝업 (sessionStorage · 닫기/오늘 그만 보기)
   3) #reserve 럭키박스 배너 버튼 → 예약 카드로 스크롤
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 1) 드로어 ---------- */
  var burger = document.getElementById('chBurger');
  var drawer = document.getElementById('chDrawer');
  var scrim = document.getElementById('chScrim');
  var drawerX = document.getElementById('chDrawerX');

  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    if (scrim) scrim.classList.toggle('open', open);
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.documentElement.classList.toggle('drawer-open', open);
  }
  if (burger && drawer) {
    burger.addEventListener('click', function () {
      setDrawer(!drawer.classList.contains('open'));
    });
  }
  if (drawerX) drawerX.addEventListener('click', function () { setDrawer(false); });
  if (scrim) scrim.addEventListener('click', function () { setDrawer(false); });
  if (drawer) {
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setDrawer(false); });
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setDrawer(false);
  });

  /* ---------- 2) 첫 접속 다이렉트 방문 안내 팝업 ---------- */
  var pop = document.getElementById('enterPop');
  if (pop) {
    var SKEY = 'aria_ep_seen';
    var DKEY = 'aria_ep_hide_date';
    var isOpen = false;
    var lastFocus = null;

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function todayStr() {
      var d = new Date();
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    function seenThisSession() {
      try { return sessionStorage.getItem(SKEY) === '1'; } catch (e) { return false; }
    }
    function markSeen() {
      try { sessionStorage.setItem(SKEY, '1'); } catch (e) {}
    }
    function hiddenToday() {
      try { return localStorage.getItem(DKEY) === todayStr(); } catch (e) { return false; }
    }
    function hideToday() {
      try { localStorage.setItem(DKEY, todayStr()); } catch (e) {}
    }

    function openPop() {
      if (isOpen) return;
      var bm = document.getElementById('bookModal');
      if (bm && bm.classList.contains('open')) return;
      isOpen = true;
      lastFocus = document.activeElement;
      pop.hidden = false;
      document.documentElement.classList.add('ep-open');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { pop.classList.add('is-on'); });
      });
      var card = pop.querySelector('.ep-card');
      if (card) { try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }
    }
    function closePop(mark) {
      if (!isOpen) return;
      isOpen = false;
      pop.classList.remove('is-on');
      document.documentElement.classList.remove('ep-open');
      if (mark) markSeen();
      setTimeout(function () { pop.hidden = true; }, 220);
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }

    pop.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-ep-close]')) { closePop(true); return; }
      if (t.closest('[data-ep-today]')) { hideToday(); closePop(true); return; }
      if (t.closest('a')) { markSeen(); closePop(false); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { e.preventDefault(); closePop(true); return; }
      if (e.key !== 'Tab') return;
      var f = pop.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // /contact/ 직접 진입 시에는 예약 카드를 덮지 않도록 첫 접속 팝업 자동 표시 안 함
    var isContactPage = /\/contact\/?$/.test(location.pathname);
    if (!isContactPage && !seenThisSession() && !hiddenToday()) {
      setTimeout(openPop, 350);
    }
    window.ARIA_ENTER_POP = { open: openPop, close: closePop, key: SKEY };
  }

  /* ---------- 3) 럭키박스 배너 버튼 → 예약 카드 ---------- */
  var bGo = document.querySelector('[data-lucky-banner-go]');
  if (bGo) {
    bGo.addEventListener('click', function () {
      var t = document.getElementById('bookingCard') || document.getElementById('reserve');
      if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
})();

/* =========================================================
   방문 예약 즉시 모달 (#bookModal — 모든 '방문 예약' 버튼에서 그 자리에서 열림, 2026-12-24)
   ========================================================= */
(function () {
  'use strict';
  if (document.getElementById('bookModal')) return;
  var PHONE = '01055334663';
  var PHONE_TEXT = '010-5533-4663';
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  var pop = document.createElement('div');
  pop.className = 'bm-pop';
  pop.id = 'bookModal';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-modal', 'true');
  pop.setAttribute('aria-labelledby', 'bookModalTitle');
  pop.setAttribute('aria-describedby', 'bookModalDesc');
  pop.innerHTML = [
    '<div class="bm-card" id="bookModalCard" tabindex="-1">',
    '  <button class="bm-x" id="bookModalX" type="button" aria-label="방문 예약 닫기"><svg aria-hidden="true"><use href="#i-close"/></svg></button>',
    '  <span class="bm-badge"><svg aria-hidden="true"><use href="#i-pin"/></svg>파주 아리아 타운하우스 · 100% 사전예약제</span>',
    '  <h2 class="bm-title" id="bookModalTitle">방문 예약 — <em>문자 한 통이면 끝</em></h2>',
    '  <p class="bm-desc" id="bookModalDesc"><b>파주 월롱면 위전리</b> · 토지 포함 <b>3억 원대~</b> · 대지 100~150평 · 1·2차 36세대. <b class="bm-gift">사전예약 방문 전원 럭키박스 증정</b> (샘플하우스 완공·오픈 방문 시 · 소진 시 조기 마감).</p>',
    '  <div class="bm-form">',
    '    <div class="bm-row2">',
    '      <div class="field"><label for="bmName">성함 <span class="req">*</span></label><input id="bmName" type="text" autocomplete="name" placeholder="홍길동" maxlength="20"></div>',
    '      <div class="field"><label for="bmPhone">연락처 <span class="req">*</span></label><input id="bmPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" maxlength="13"></div>',
    '    </div>',
    '    <div class="field"><label for="bmDate">방문 희망일 <span class="opt">선택 · 오늘 이후</span></label><input id="bmDate" type="date"></div>',
    '  </div>',
    '  <p class="bm-err" id="bmErr" role="alert"></p>',
    '  <a class="btn btn-gold bm-sms" id="bmSms" href="sms:' + PHONE + '"><svg aria-hidden="true"><use href="#i-sms"/></svg>문자로 예약하기 · ' + PHONE_TEXT + '</a>',
    '  <p class="bm-toast" id="bmToast" role="status" aria-live="polite">문자 앱을 여는 중… 안 열리면 아래 문구 복사 후 전송해 주세요</p>',
    '  <div class="bm-tels">',
    '    <a class="btn btn-ghost" href="tel:0319425004"><svg aria-hidden="true"><use href="#i-phone"/></svg>전화 직통 031-942-5004</a>',
    '  </div>',
    '  <div class="bm-copy-row">',
    '    <button class="bm-copy" id="bmCopy" type="button">예약 문구 복사</button>',
    '    <span class="bm-copy-ok" id="bmCopyOk">복사되었습니다.</span>',
    '  </div>',
    '  <pre class="bm-preview" id="bmPreview" aria-label="문자로 보낼 예약 문구"></pre>',
    '  <p class="bm-note">사이트에는 저장되지 않습니다. 확정은 담당자 확인 후 문자·전화로 안내드립니다.</p>',
    '  <a class="bm-more" id="bmMore" href="/contact/#bookingCard">달력으로 시간까지 자세히 예약하기 →</a>',
    '</div>'
  ].join('');
  document.body.appendChild(pop);

  var card = document.getElementById('bookModalCard');
  var xBtn = document.getElementById('bookModalX');
  var nameEl = document.getElementById('bmName');
  var phoneEl = document.getElementById('bmPhone');
  var dateEl = document.getElementById('bmDate');
  var errEl = document.getElementById('bmErr');
  var smsBtn = document.getElementById('bmSms');
  var toastEl = document.getElementById('bmToast');
  var copyBtn = document.getElementById('bmCopy');
  var copyOk = document.getElementById('bmCopyOk');
  var previewEl = document.getElementById('bmPreview');
  var moreLink = document.getElementById('bmMore');

  var isContactPage = /\/contact\/?$/.test(location.pathname);
  if (isContactPage && moreLink) moreLink.setAttribute('href', '#bookingCard');

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  if (dateEl) {
    try { dateEl.min = ymd(today); } catch (e) {}
  }
  function dateLabel(v) {
    if (!v) return '미정 (상담 후 조율)';
    var p = String(v).split('-');
    if (p.length !== 3) return v;
    var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    if (isNaN(d.getTime())) return v;
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEK[d.getDay()] + ')';
  }
  function buildText() {
    var name = (nameEl.value || '').trim();
    var phone = (phoneEl.value || '').trim();
    return [
      '[아리아 타운하우스 방문 예약]',
      '현장: 파주시 월롱면 위전리 44-39번지 외 (아리아 타운하우스)',
      '성함: ' + (name || '(미입력)'),
      '연락처: ' + (phone || '(미입력)'),
      '방문 희망일: ' + dateLabel(dateEl ? dateEl.value : ''),
      '100% 사전예약제 · 방문 전 꼭 연락 부탁드립니다. 사전예약 방문 시 럭키박스 증정.'
    ].join('\n');
  }
  function sync() {
    var text = buildText();
    smsBtn.setAttribute('href', 'sms:' + PHONE + (isIOS ? '&' : '?') + 'body=' + encodeURIComponent(text));
    if (previewEl) previewEl.textContent = text;
  }
  function mark(el, on) { if (el) el.style.borderColor = on ? '#E08A63' : ''; }
  function validate() {
    var name = (nameEl.value || '').trim();
    var phone = (phoneEl.value || '').trim();
    var noName = !name;
    var badPhone = !/^[0-9+\-\s()]{8,}$/.test(phone);
    var badDate = false;
    if (dateEl && dateEl.value) {
      var dv = new Date(dateEl.value + 'T00:00:00');
      if (!isNaN(dv.getTime()) && dv.getTime() < today.getTime()) badDate = true;
    }
    mark(nameEl, noName);
    mark(phoneEl, badPhone);
    mark(dateEl, badDate);
    if (errEl) {
      if (noName) { errEl.textContent = '성함을 입력해 주세요.'; errEl.classList.add('on'); }
      else if (badPhone) { errEl.textContent = '연락처를 010-0000-0000 형식으로 확인해 주세요.'; errEl.classList.add('on'); }
      else if (badDate) { errEl.textContent = '방문 희망일은 오늘 이후로 골라 주세요.'; errEl.classList.add('on'); }
      else { errEl.classList.remove('on'); errEl.textContent = ''; }
    }
    return { ok: !(noName || badPhone || badDate), focus: noName ? nameEl : (badPhone ? phoneEl : dateEl) };
  }

  var lastFocus = null;
  function openModal() {
    if (window.ARIA_ENTER_POP && typeof window.ARIA_ENTER_POP.close === 'function') {
      try { window.ARIA_ENTER_POP.close(true); } catch (e) {}
    }
    var epEl = document.getElementById('enterPop');
    if (epEl && !epEl.hidden) {
      epEl.classList.remove('is-on');
      epEl.hidden = true;
      document.documentElement.classList.remove('ep-open');
    }
    var dr = document.getElementById('chDrawer');
    if (dr) dr.classList.remove('open');
    var sc = document.getElementById('chScrim');
    if (sc) sc.classList.remove('open');
    var bg = document.getElementById('chBurger');
    if (bg) bg.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('drawer-open');
    lastFocus = document.activeElement;
    pop.classList.add('open');
    document.documentElement.classList.add('bm-open');
    document.body.style.overflow = 'hidden';
    if (toastEl) toastEl.classList.remove('on');
    sync();
    try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
  }
  function closeModal() {
    if (!pop.classList.contains('open')) return;
    pop.classList.remove('open');
    document.documentElement.classList.remove('bm-open');
    document.body.style.overflow = '';
    if (toastEl) toastEl.classList.remove('on');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    lastFocus = null;
  }

  xBtn.addEventListener('click', closeModal);
  pop.addEventListener('click', function (e) { if (e.target === pop) closeModal(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pop.classList.contains('open')) closeModal();
  });
  pop.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !card) return;
    var f = card.querySelectorAll('button, a[href], input, select, textarea');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  [nameEl, phoneEl, dateEl].forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', function () { sync(); if (errEl && errEl.classList.contains('on')) validate(); });
    el.addEventListener('change', sync);
  });

  smsBtn.addEventListener('click', function (e) {
    var v = validate();
    if (!v.ok) {
      e.preventDefault();
      if (v.focus && v.focus.focus) v.focus.focus();
      return;
    }
    sync();
    if (toastEl) toastEl.classList.add('on');
  });

  copyBtn.addEventListener('click', function () {
    var text = buildText();
    function done() {
      if (!copyOk) return;
      copyOk.classList.add('on');
      setTimeout(function () { copyOk.classList.remove('on'); }, 2200);
    }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); }
      catch (err) { alert('복사가 지원되지 않는 환경입니다. 아래 문구를 길게 눌러 복사해 주세요.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  });

  moreLink.addEventListener('click', function (e) {
    if (!isContactPage) return;
    e.preventDefault();
    closeModal();
    var t = document.getElementById('bookingCard');
    if (t) {
      try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { location.hash = '#bookingCard'; }
    }
    try { history.replaceState(null, '', '#bookingCard'); } catch (err) {}
  });

  /* 모든 '방문 예약'·'사전예약' 링크(/contact/) → 페이지 이동 대신 이 자리에서 모달 */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (!/^\/contact\/?(#.*)?$/.test(href)) return;
    var t = (a.textContent || '').replace(/\s+/g, '');
    if (t.indexOf('방문예약') === -1 && t.indexOf('사전예약') === -1) return;
    e.preventDefault();
    openModal();
  });

  sync();
})();
