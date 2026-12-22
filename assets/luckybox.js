/* =========================================================
   ARIA LUCKYBOX — 사전예약 방문 고객 전원 럭키박스 증정
   팝업 열기/닫기 · 오늘 하루 보지 않기(localStorage) · #reserve 이동
   index.html · simple.html 공통 · 2026-12-22
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'aria_luckybox_hide_date';
  var pop = document.getElementById('luckyPop');
  if (!pop) return;

  var card = pop.querySelector('.lucky-pop-card');
  var lastFocus = null;
  var isOpen = false;
  var closeTimer = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function isHiddenToday() {
    try { return localStorage.getItem(KEY) === todayStr(); } catch (e) { return false; }
  }
  function rememberToday() {
    try { localStorage.setItem(KEY, todayStr()); } catch (e) {}
  }

  function setScrollLock(on) {
    if (on) {
      document.documentElement.classList.add('lucky-open');
      var gap = window.innerWidth - document.documentElement.clientWidth;
      if (gap > 1) document.body.style.paddingRight = gap + 'px';
    } else {
      document.documentElement.classList.remove('lucky-open');
      document.body.style.paddingRight = '';
    }
  }

  function open() {
    if (isOpen) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    lastFocus = document.activeElement;
    pop.hidden = false;
    isOpen = true;
    setScrollLock(true);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { pop.classList.add('is-on'); });
    });
    if (card) { try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    pop.classList.remove('is-on');
    setScrollLock(false);
    closeTimer = setTimeout(function () {
      pop.hidden = true;
      closeTimer = null;
    }, 220);
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function goReserve() {
    var target = document.getElementById('reserve');
    close();
    if (target) {
      requestAnimationFrame(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      try { history.replaceState(null, '', '#reserve'); } catch (e) {}
    }
  }

  /* 닫기(X · 배경) / 오늘 하루 보지 않기 / 사전예약 CTA */
  pop.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest) {
      if (t.closest('[data-lucky-close]')) { close(); return; }
      if (t.closest('[data-lucky-today]')) { rememberToday(); close(); return; }
      if (t.closest('[data-lucky-go]')) { goReserve(); return; }
    }
  });

  /* ESC 닫기 + Tab 포커스 가둠 */
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = pop.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });

  /* #reserve 소배너 버튼 → 방문예약 카드로 */
  var bGo = document.querySelector('[data-lucky-banner-go]');
  if (bGo) {
    bGo.addEventListener('click', function () {
      var target = document.getElementById('bookingCard') || document.getElementById('reserve');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* 오늘 하루 보지 않기 기록이 없으면 잠시 후 팝업 열기 */
  if (!isHiddenToday()) setTimeout(open, 400);

  window.ARIA_LUCKYBOX = { open: open, close: close, key: KEY };
})();
