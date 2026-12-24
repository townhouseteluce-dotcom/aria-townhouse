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

    if (!seenThisSession() && !hiddenToday()) {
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
