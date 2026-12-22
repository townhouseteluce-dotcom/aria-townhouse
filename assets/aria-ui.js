/* =========================================================
   ARIA TOWNHOUSE — 공통 UI
   1) 문자 방문예약 (sms: 링크 + 폼 기반 사전예약)
   2) 토스트 알림
   3) 이미지 라이트박스 (확대 보기)

   ※ 연락처는 아래 CONFIG 한 곳에서만 바꾸면
      index.html · simple.html 두 페이지에 모두 반영됩니다.
      - TEL_* : 유선 대표번호 (전화 상담 · tel:)
      - SMS_* : 직영 문자 예약 수신 번호 (sms:)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 연락처 설정 (한 곳) ---------- */
  var CONFIG = {
    TEL_NUMBER: '0319425004',       // 유선 대표번호 (tel: 링크용 · 숫자만)
    TEL_DISPLAY: '031-942-5004',    // 화면 표기용
    SMS_NUMBER: '01055334663',      // 직영 문자 예약 수신 번호 (sms: 링크용 · 숫자만)
    SMS_DISPLAY: '010-5533-4663'    // 화면 표기용
  };
  window.ARIA_CONFIG = CONFIG;

  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { var x = startOfDay(d); x.setDate(x.getDate() + n); return x; }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function fmtLong(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')'; }
  function fmtShort(d) { return (d.getMonth() + 1) + '/' + d.getDate() + ' (' + WD[d.getDay()] + ')'; }
  function weekendOf(today) {
    var day = today.getDay();
    if (day === 0 || day === 6) return today;          // 주말이면 오늘
    return addDays(today, 6 - day);                     // 다음 토요일
  }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function toArray(list) { return Array.prototype.slice.call(list || []); }

  /* ---------- 화면의 연락처 표기 동기화 ---------- */
  function syncContactDisplays() {
    toArray(document.querySelectorAll('[data-sms-display]')).forEach(function (el) {
      el.textContent = CONFIG.SMS_DISPLAY;
    });
    toArray(document.querySelectorAll('[data-tel-display]')).forEach(function (el) {
      el.textContent = CONFIG.TEL_DISPLAY;
    });
    toArray(document.querySelectorAll('a[data-tel-link]')).forEach(function (a) {
      a.setAttribute('href', 'tel:' + CONFIG.TEL_NUMBER);
    });
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 3000);
  }

  /* ---------- 문자 방문예약 ---------- */
  var SMS_DEFAULT_TIME = '협의';
  var SMS_DEFAULT_INTEREST = '전체 상담';

  var sms = {
    preview: null, dateInput: null, nameInput: null, phoneInput: null,
    copyBtn: null, note: null,
    quickButtons: [], timeButtons: [], interestButtons: [],
    time: '', interest: ''
  };

  function currentMessage() {
    var lines = ['[아리아 타운하우스 방문예약 문의]'];
    var d = sms.dateInput ? fromISO(sms.dateInput.value) : null;
    var name = sms.nameInput ? String(sms.nameInput.value || '').trim() : '';
    var phone = sms.phoneInput ? String(sms.phoneInput.value || '').trim() : '';
    lines.push('방문 희망일: ' + (d ? fmtLong(d) : '협의 가능'));
    lines.push('시간대: ' + (sms.time || SMS_DEFAULT_TIME));
    lines.push('관심 구성: ' + (sms.interest || SMS_DEFAULT_INTEREST));
    if (name) lines.push('성함: ' + name);
    if (phone) lines.push('연락처: ' + phone);
    return lines.join('\n');
  }

  /* Android: sms:번호?body=… / iOS: sms:번호&body=… */
  function buildSmsHref(message, forceIOS) {
    var body = (typeof message === 'string') ? message : currentMessage();
    var ios = (typeof forceIOS === 'boolean') ? forceIOS : isIOS();
    return 'sms:' + CONFIG.SMS_NUMBER + (ios ? '&body=' : '?body=') + encodeURIComponent(body);
  }

  function refreshSms() {
    var msg = currentMessage();
    if (sms.preview) sms.preview.textContent = msg;

    var href = buildSmsHref(msg);
    toArray(document.querySelectorAll('a[data-sms-link]')).forEach(function (a) {
      a.setAttribute('href', href);
    });

    var iso = sms.dateInput ? sms.dateInput.value : '';
    sms.quickButtons.forEach(function (btn) {
      var on = !!iso && btn.getAttribute('data-date') === iso;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    sms.timeButtons.forEach(function (btn) {
      var on = !!sms.time && btn.getAttribute('data-time') === sms.time;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    sms.interestButtons.forEach(function (btn) {
      var on = !!sms.interest && btn.getAttribute('data-interest') === sms.interest;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (err) { return false; }
  }

  function initSms() {
    sms.preview = document.getElementById('smsPreview');
    sms.dateInput = document.getElementById('smsDate');
    sms.nameInput = document.getElementById('smsName');
    sms.phoneInput = document.getElementById('smsPhone');
    sms.copyBtn = document.getElementById('smsCopy');
    sms.note = document.getElementById('smsCopyNote');

    var today = startOfDay(new Date());
    var dates = { today: today, tomorrow: addDays(today, 1), weekend: weekendOf(today) };

    sms.quickButtons = toArray(document.querySelectorAll('[data-quick-date]'));
    sms.quickButtons.forEach(function (btn) {
      var d = dates[btn.getAttribute('data-quick-date')] || today;
      btn.setAttribute('data-date', toISO(d));
      var sub = btn.querySelector('[data-qcd-sub]');
      if (sub) sub.textContent = fmtShort(d);
      btn.addEventListener('click', function () {
        if (!sms.dateInput) return;
        var iso = btn.getAttribute('data-date');
        if (sms.dateInput.value === iso) {
          sms.dateInput.value = '';              // 같은 버튼을 다시 누르면 해제
        } else {
          sms.dateInput.value = iso;
        }
        refreshSms();
      });
    });

    if (sms.dateInput) {
      sms.dateInput.min = toISO(today);
      sms.dateInput.addEventListener('change', refreshSms);
      sms.dateInput.addEventListener('input', refreshSms);
    }

    sms.timeButtons = toArray(document.querySelectorAll('[data-time]'));
    sms.timeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-time');
        sms.time = (sms.time === v) ? '' : v;
        refreshSms();
      });
    });

    sms.interestButtons = toArray(document.querySelectorAll('[data-interest]'));
    sms.interestButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-interest');
        sms.interest = (sms.interest === v) ? '' : v;
        refreshSms();
      });
    });

    [sms.nameInput, sms.phoneInput].forEach(function (el) {
      if (el) el.addEventListener('input', refreshSms);
    });

    // 문자 앱 열기 직전에 한 번 더 최신 내용으로 href 갱신
    toArray(document.querySelectorAll('a[data-sms-link]')).forEach(function (a) {
      a.addEventListener('click', function () {
        a.setAttribute('href', buildSmsHref());
      });
    });

    if (sms.copyBtn) {
      sms.copyBtn.addEventListener('click', function () {
        var text = currentMessage();
        var done = function () {
          showToast('문자 내용이 복사되었습니다. 문자 앱에 붙여넣어 보내 주세요.');
        };
        var fail = function () {
          showToast('복사가 어려우면 미리보기 내용을 길게 눌러 복사해 주세요.');
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {
            if (legacyCopy(text)) { done(); } else { fail(); }
          });
        } else if (legacyCopy(text)) {
          done();
        } else {
          fail();
        }
      });
    }
  }

  /* ---------- 라이트박스 (이미지 확대 보기) ---------- */
  function initLightbox() {
    var dlg = document.getElementById('lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var img = document.getElementById('lbImg');
    var cap = document.getElementById('lbCap');
    var cnt = document.getElementById('lbCount');
    var items = toArray(document.querySelectorAll('[data-lb]'));
    if (!img || !items.length) return;
    var idx = 0;

    function dataOf(el) {
      var im = el.querySelector('img');
      return {
        src: el.getAttribute('data-lb-src') || (im ? im.getAttribute('src') : ''),
        alt: el.getAttribute('data-lb-alt') || (im ? im.getAttribute('alt') : ''),
        cap: el.getAttribute('data-lb-cap') || ''
      };
    }
    function render(i) {
      idx = ((i % items.length) + items.length) % items.length;
      var d = dataOf(items[idx]);
      img.setAttribute('src', d.src);
      img.setAttribute('alt', d.alt || '아리아 타운하우스 확대 이미지');
      if (cap) cap.textContent = d.cap;
      if (cnt) cnt.textContent = (idx + 1) + ' / ' + items.length;
    }
    function open(i) {
      render(i);
      if (!dlg.open) dlg.showModal();
      document.documentElement.classList.add('lb-open');
    }
    function close() {
      if (dlg.open) dlg.close();
    }

    items.forEach(function (el, i) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        open(i);
      });
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); });
    dlg.addEventListener('cancel', function () { document.documentElement.classList.remove('lb-open'); });

    var closeBtn = dlg.querySelector('[data-lb-close]');
    var prevBtn = dlg.querySelector('[data-lb-prev]');
    var nextBtn = dlg.querySelector('[data-lb-next]');
    if (closeBtn) closeBtn.addEventListener('click', close);
    if (prevBtn) prevBtn.addEventListener('click', function () { render(idx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { render(idx + 1); });
    document.addEventListener('keydown', function (e) {
      if (!dlg.open) return;
      if (e.key === 'ArrowLeft') render(idx - 1);
      if (e.key === 'ArrowRight') render(idx + 1);
    });
  }

  /* ---------- 공개 API (검증용) ---------- */
  window.ARIA_UI = {
    config: CONFIG,
    currentMessage: currentMessage,
    buildSmsHref: buildSmsHref,
    refresh: refreshSms,
    showToast: showToast
  };

  function init() {
    syncContactDisplays();
    initSms();
    initLightbox();
    refreshSms();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
