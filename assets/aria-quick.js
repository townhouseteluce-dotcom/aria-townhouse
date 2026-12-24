/* =========================================================
   ARIA TOWNHOUSE — 초간편 관심고객등록 · 방문예약 폼 (메인 #quick-reserve, 2026-12-24)
   성함 · 연락처 · 방문 희망일 → 직영 문자 010-5533-4663 예약 문자 바로 연결
   ※ 서버 저장 없음. aria-ui.js 뒤에 불러온다(ARIA_UI.showToast · buildSmsHref 사용).
   ========================================================= */
(function () {
  'use strict';

  var form = document.getElementById('qfForm');
  if (!form) return;

  var done = document.getElementById('qfDone');
  var nameEl = document.getElementById('qfName');
  var phoneEl = document.getElementById('qfPhone');
  var dateEl = document.getElementById('qfDate');
  var errEl = document.getElementById('qfErr');
  var smsEl = document.getElementById('qfSms');
  var copyEl = document.getElementById('qfCopy');
  var backEl = document.getElementById('qfBack');
  var outName = document.getElementById('qfOutName');
  var outPhone = document.getElementById('qfOutPhone');
  var outDate = document.getElementById('qfOutDate');
  var telOut = document.getElementById('qfOutTel');

  var TEL_DISPLAY = '031-942-5004';
  var SMS_DISPLAY = '010-5533-4663';
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var lastMessage = '';

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isMobile() {
    var ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  }
  function smsNumber() {
    var cfg = (window.ARIA_UI && window.ARIA_UI.config) || {};
    return cfg.SMS_NUMBER || '01055334663';
  }
  function smsHref(message) {
    if (window.ARIA_UI && typeof window.ARIA_UI.buildSmsHref === 'function') {
      return window.ARIA_UI.buildSmsHref(message);
    }
    return 'sms:' + smsNumber() + (isIOS() ? '&body=' : '?body=') + encodeURIComponent(message);
  }
  function isPhoneLike(v) {
    return /^(01[016789]|0[2-9][0-9]?)-?[0-9]{3,4}-?[0-9]{4}$/.test(String(v || '').replace(/\s+/g, ''));
  }
  function fmtDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return '';
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return m[1] + '년 ' + (+m[2]) + '월 ' + (+m[3]) + '일 (' + WD[d.getDay()] + ')';
  }
  function toast(msg) {
    if (window.ARIA_UI && typeof window.ARIA_UI.showToast === 'function') window.ARIA_UI.showToast(msg);
  }

  // 방문 희망일: 오늘 이전 날짜는 선택하지 못하게
  if (dateEl) {
    var now = new Date();
    try { dateEl.min = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()); } catch (e) {}
  }

  // 연락처 자동 하이픈
  if (phoneEl) {
    phoneEl.addEventListener('input', function () {
      var d = phoneEl.value.replace(/\D/g, '').slice(0, 11);
      if (d.length < 4) phoneEl.value = d;
      else if (d.length < 8) phoneEl.value = d.slice(0, 3) + '-' + d.slice(3);
      else phoneEl.value = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      phoneEl.classList.remove('is-invalid');
      if (errEl) errEl.hidden = true;
    });
  }
  if (nameEl) {
    nameEl.addEventListener('input', function () {
      nameEl.classList.remove('is-invalid');
      if (errEl) errEl.hidden = true;
    });
  }

  function fail(msg, el) {
    if (errEl) { errEl.textContent = msg; errEl.hidden = false; }
    if (el) { el.classList.add('is-invalid'); try { el.focus({ preventScroll: false }); } catch (e) { el.focus(); } }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = nameEl ? nameEl.value.trim() : '';
    var phone = phoneEl ? phoneEl.value.trim() : '';
    if (!name) { fail('성함을 입력해 주세요.', nameEl); return; }
    if (!isPhoneLike(phone)) { fail('연락처를 정확히 입력해 주세요. (예: 010-1234-5678)', phoneEl); return; }
    if (errEl) errEl.hidden = true;
    if (nameEl) nameEl.classList.remove('is-invalid');
    if (phoneEl) phoneEl.classList.remove('is-invalid');

    var dateText = fmtDate(dateEl ? dateEl.value : '') || '미정 (문자에서 조율)';
    lastMessage = [
      '[아리아 타운하우스 방문예약]',
      '현장: 아리아 타운하우스 · 파주 월롱면 위전리 44-39번지 외',
      '성함: ' + name,
      '연락처: ' + phone,
      '방문 희망일: ' + dateText
    ].join('\n');

    var href = smsHref(lastMessage);
    if (outName) outName.textContent = name;
    if (outPhone) outPhone.textContent = phone;
    if (outDate) outDate.textContent = dateText;
    if (telOut) telOut.setAttribute('href', 'tel:' + ((window.ARIA_UI && window.ARIA_UI.config && window.ARIA_UI.config.TEL_NUMBER) || '0319425004'));
    if (smsEl) {
      smsEl.setAttribute('href', href);
      smsEl.innerHTML = '<svg aria-hidden="true"><use href="#i-sms"/></svg>직영 문자 ' + SMS_DISPLAY + '로 보내기';
    }

    form.hidden = true;
    if (done) done.hidden = false;
    if (done && done.scrollIntoView) {
      try { done.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
    }

    // 휴대폰에서는 예약 문자 앱을 바로 열어 준다. (PC에서는 아래 버튼으로)
    if (isMobile() && smsEl) {
      setTimeout(function () {
        try { window.location.href = smsEl.getAttribute('href'); } catch (err) {}
      }, 120);
    }
  });

  if (copyEl) {
    copyEl.addEventListener('click', function () {
      var text = lastMessage || '';
      if (!text) return;
      function ok() { toast('예약 내용을 복사했어요. 문자에 붙여넣어 보내 주세요.'); }
      function legacy() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          var good = document.execCommand('copy');
          document.body.removeChild(ta);
          if (good) ok();
        } catch (err) {}
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, legacy);
      } else { legacy(); }
    });
  }

  if (backEl) {
    backEl.addEventListener('click', function () {
      if (done) done.hidden = true;
      form.hidden = false;
      if (nameEl) { try { nameEl.focus(); } catch (e) {} }
    });
  }

  // 공개 API (검증용)
  window.ARIA_QUICK = {
    tel: TEL_DISPLAY,
    sms: SMS_DISPLAY,
    buildMessage: function () { return lastMessage; }
  };
})();
