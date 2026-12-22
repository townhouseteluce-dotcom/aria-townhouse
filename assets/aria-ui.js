/* =========================================================
   ARIA TOWNHOUSE — 공통 UI
   1) 방문예약 폼 v5 (달력 · 단계 입력 → 확인 카드 → sms: 링크)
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

  /* ---------- 방문예약 폼 (달력 · 단계 입력 → 확인 카드 → 문자) ---------- */
  var DEFAULT_TIME = '시간 협의';
  var DEFAULT_BUDGET = '상담 후 결정';
  var DEFAULT_INTEREST = '전체 상담';
  var SITE_LABEL = '아리아 타운하우스 · 파주 월롱면 위전리 44-39번지 외';

  var bk = {
    today: null, view: null, selected: null, time: '', budget: '', interest: '',
    fields: null, result: null, card: null, calSide: null, calGrid: null, calTitle: null,
    calPrev: null, calNext: null, bsDate: null, bsTime: null,
    quickButtons: [], slots: [], budgetButtons: [], interestButtons: [],
    nameInput: null, phoneInput: null, memoInput: null,
    submit: null, back: null, copy: null, sms: null, text: null
  };

  function visitSummary() {
    return {
      site: SITE_LABEL,
      date: bk.selected ? fmtLong(bk.selected) : '협의 가능',
      time: bk.time || DEFAULT_TIME,
      budget: bk.budget || DEFAULT_BUDGET,
      interest: bk.interest || DEFAULT_INTEREST,
      name: bk.nameInput ? String(bk.nameInput.value || '').trim() : '',
      phone: bk.phoneInput ? String(bk.phoneInput.value || '').trim() : '',
      memo: bk.memoInput ? String(bk.memoInput.value || '').trim() : ''
    };
  }

  function currentMessage() {
    var s = visitSummary();
    var lines = ['[아리아 타운하우스 방문예약]'];
    lines.push('현장: ' + s.site);
    lines.push('방문 희망일: ' + s.date);
    lines.push('희망 시간: ' + s.time);
    lines.push('희망 예산대: ' + s.budget);
    lines.push('관심 구성: ' + s.interest);
    lines.push('성함: ' + (s.name || '미입력'));
    lines.push('연락처: ' + (s.phone || '미입력'));
    if (s.memo) lines.push('추가 요청: ' + s.memo.replace(/\r?\n/g, ' / '));
    return lines.join('\n');
  }

  /* Android: sms:번호?body=… / iOS: sms:번호&body=… */
  function buildSmsHref(message, forceIOS) {
    var body = (typeof message === 'string') ? message : currentMessage();
    var ios = (typeof forceIOS === 'boolean') ? forceIOS : isIOS();
    return 'sms:' + CONFIG.SMS_NUMBER + (ios ? '&body=' : '?body=') + encodeURIComponent(body);
  }

  /* ----- 달력 ----- */
  function renderCal() {
    if (!bk.calGrid) return;
    var y = bk.view.getFullYear(), m = bk.view.getMonth();
    bk.calTitle.textContent = y + '. ' + (m + 1);
    bk.calGrid.innerHTML = '';
    var first = new Date(y, m, 1);
    var days = new Date(y, m + 1, 0).getDate();
    var i, d;
    for (i = 0; i < first.getDay(); i++) {
      var empty = document.createElement('span');
      empty.className = 'cal-day is-empty';
      empty.setAttribute('aria-hidden', 'true');
      bk.calGrid.appendChild(empty);
    }
    for (d = 1; d <= days; d++) {
      (function (day) {
        var date = new Date(y, m, day);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day' + (date.getDay() === 0 ? ' is-sun' : '');
        btn.textContent = day;
        btn.setAttribute('data-date', toISO(date));
        if (date.getTime() === bk.today.getTime()) btn.classList.add('today');
        if (date < bk.today) btn.disabled = true;
        var sel = !!(bk.selected && date.getTime() === bk.selected.getTime());
        if (sel) btn.classList.add('sel');
        btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
        btn.setAttribute('aria-label', fmtLong(date) + (date < bk.today ? ' (지난 날짜)' : (sel ? ' 선택됨' : ' 선택')));
        btn.addEventListener('click', function () { pickDate(date); });
        bk.calGrid.appendChild(btn);
      })(d);
    }
    bk.calPrev.disabled = (y === bk.today.getFullYear() && m === bk.today.getMonth());
  }

  function pickDate(date) {
    bk.selected = date;
    clearDateError();
    renderCal();
    refreshBooking();
  }

  function refreshBooking() {
    var iso = bk.selected ? toISO(bk.selected) : '';
    if (bk.bsDate) bk.bsDate.textContent = bk.selected ? fmtLong(bk.selected) : '날짜를 선택해 주세요';
    if (bk.bsTime) bk.bsTime.textContent = bk.time ? ('희망 시간 ' + bk.time) : '시간대 미선택 · “시간 협의”로 전달돼요';
    bk.quickButtons.forEach(function (b) {
      var on = !!iso && b.getAttribute('data-date') === iso;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bk.slots.forEach(function (b) {
      var on = !!bk.time && b.getAttribute('data-time') === bk.time;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bk.budgetButtons.forEach(function (b) {
      var on = !!bk.budget && b.getAttribute('data-budget') === bk.budget;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    bk.interestButtons.forEach(function (b) {
      var on = !!bk.interest && b.getAttribute('data-interest') === bk.interest;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var href = buildSmsHref(currentMessage());
    toArray(document.querySelectorAll('a[data-sms-link]')).forEach(function (a) { a.setAttribute('href', href); });
    if (bk.sms) bk.sms.setAttribute('href', href);
  }

  /* ----- 검증 ----- */
  function setInvalid(el, on) { if (el) el.classList.toggle('is-invalid', !!on); }
  function showErr(id, on) { var el = document.getElementById(id); if (el) el.hidden = !on; }
  function clearDateError() {
    if (bk.calSide) bk.calSide.classList.remove('is-invalid');
    showErr('errDate', false);
  }
  function clearNameError() { setInvalid(bk.nameInput, false); showErr('errName', false); }
  function clearPhoneError() { setInvalid(bk.phoneInput, false); showErr('errPhone', false); }

  function isPhoneLike(v) {
    return /^(01[016789]|0[2-9][0-9]?)-?[0-9]{3,4}-?[0-9]{4}$/.test(String(v || '').replace(/\s+/g, ''));
  }

  function validateBooking() {
    var okDate = !!bk.selected;
    var nameVal = bk.nameInput ? bk.nameInput.value.trim() : '';
    var phoneVal = bk.phoneInput ? bk.phoneInput.value.trim() : '';
    var okName = nameVal.length > 0;
    var okPhone = isPhoneLike(phoneVal);

    if (bk.calSide) bk.calSide.classList.toggle('is-invalid', !okDate);
    showErr('errDate', !okDate);
    setInvalid(bk.nameInput, !okName);
    showErr('errName', !okName);
    setInvalid(bk.phoneInput, !okPhone);
    var errPhone = document.getElementById('errPhone');
    if (errPhone) {
      errPhone.textContent = phoneVal
        ? '연락처 형식을 확인해 주세요. (예: 010-1234-5678)'
        : '연락처를 입력해 주세요. (예: 010-1234-5678)';
    }
    showErr('errPhone', !okPhone);
    return { date: okDate, name: okName, phone: okPhone, ok: okDate && okName && okPhone };
  }

  /* ----- 확인 카드 전환 ----- */
  function openResult() {
    var s = visitSummary();
    var map = {
      rvSite: s.site, rvDate: s.date, rvTime: s.time, rvBudget: s.budget,
      rvInterest: s.interest, rvName: s.name, rvPhone: s.phone, rvMemo: s.memo || '없음'
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = map[id];
    });
    var text = currentMessage();
    if (bk.text) bk.text.textContent = text;
    if (bk.sms) bk.sms.setAttribute('href', buildSmsHref(text));
    if (bk.fields) bk.fields.style.display = 'none';
    if (bk.result) bk.result.classList.add('on');
    if (bk.card && bk.card.scrollIntoView) bk.card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeResult() {
    if (bk.result) bk.result.classList.remove('on');
    if (bk.fields) bk.fields.style.display = 'contents';
    if (bk.card && bk.card.scrollIntoView) bk.card.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  function initBooking() {
    bk.fields = document.getElementById('bookFields');
    if (!bk.fields) return;
    bk.result = document.getElementById('bookResult');
    bk.card = document.getElementById('bookingCard');
    bk.calSide = document.getElementById('calSide');
    bk.calGrid = document.getElementById('calGrid');
    bk.calTitle = document.getElementById('calTitle');
    bk.calPrev = document.getElementById('calPrev');
    bk.calNext = document.getElementById('calNext');
    bk.bsDate = document.getElementById('bsDate');
    bk.bsTime = document.getElementById('bsTime');
    bk.nameInput = document.getElementById('bkName');
    bk.phoneInput = document.getElementById('bkPhone');
    bk.memoInput = document.getElementById('bkMemo');
    bk.submit = document.getElementById('bookSubmit');
    bk.back = document.getElementById('bookBack');
    bk.copy = document.getElementById('bookCopy');
    bk.sms = document.getElementById('bookSms');
    bk.text = document.getElementById('bookText');

    bk.today = startOfDay(new Date());
    bk.view = new Date(bk.today.getFullYear(), bk.today.getMonth(), 1);

    var dates = { today: bk.today, tomorrow: addDays(bk.today, 1), weekend: weekendOf(bk.today) };
    bk.quickButtons = toArray(document.querySelectorAll('[data-quick-date]'));
    bk.quickButtons.forEach(function (b) {
      var d = dates[b.getAttribute('data-quick-date')] || bk.today;
      b.setAttribute('data-date', toISO(d));
      var sub = b.querySelector('[data-qcd-sub]');
      if (sub) sub.textContent = fmtShort(d);
      b.addEventListener('click', function () {
        var iso = b.getAttribute('data-date');
        if (bk.selected && toISO(bk.selected) === iso) {
          bk.selected = null;                     // 같은 칩을 다시 누르면 해제
        } else {
          bk.selected = fromISO(iso);
          bk.view = new Date(bk.selected.getFullYear(), bk.selected.getMonth(), 1);
        }
        clearDateError();
        renderCal();
        refreshBooking();
      });
    });

    if (bk.calPrev) {
      bk.calPrev.addEventListener('click', function () {
        bk.view = new Date(bk.view.getFullYear(), bk.view.getMonth() - 1, 1);
        renderCal();
      });
    }
    if (bk.calNext) {
      bk.calNext.addEventListener('click', function () {
        bk.view = new Date(bk.view.getFullYear(), bk.view.getMonth() + 1, 1);
        renderCal();
      });
    }
    renderCal();

    bk.slots = toArray(document.querySelectorAll('.slot[data-time]'));
    bk.slots.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-time');
        bk.time = (bk.time === v) ? '' : v;
        refreshBooking();
      });
    });

    bk.budgetButtons = toArray(document.querySelectorAll('[data-budget]'));
    bk.budgetButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-budget');
        bk.budget = (bk.budget === v) ? '' : v;
        refreshBooking();
      });
    });

    bk.interestButtons = toArray(document.querySelectorAll('[data-interest]'));
    bk.interestButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-interest');
        bk.interest = (bk.interest === v) ? '' : v;
        refreshBooking();
      });
    });

    if (bk.nameInput) {
      bk.nameInput.addEventListener('input', function () {
        if (bk.nameInput.value.trim()) clearNameError();
        refreshBooking();
      });
    }
    if (bk.phoneInput) {
      bk.phoneInput.addEventListener('input', function () {
        var el = bk.phoneInput;
        var raw = el.value;
        var digits = raw.replace(/[^0-9]/g, '');
        if (digits.slice(0, 2) === '01') {
          digits = digits.slice(0, 11);
          var out = digits;
          if (digits.length > 3 && digits.length <= 7) out = digits.slice(0, 3) + '-' + digits.slice(3);
          else if (digits.length > 7) out = digits.slice(0, 3) + '-' + digits.slice(3, digits.length - 4) + '-' + digits.slice(digits.length - 4);
          if (out !== raw) el.value = out;
        } else {
          var cleaned = raw.replace(/[^0-9-]/g, '');
          if (cleaned !== raw) el.value = cleaned;
        }
        if (isPhoneLike(el.value.trim())) clearPhoneError();
        refreshBooking();
      });
    }
    if (bk.memoInput) bk.memoInput.addEventListener('input', refreshBooking);

    if (bk.submit) {
      bk.submit.addEventListener('click', function () {
        var v = validateBooking();
        if (!v.ok) {
          var target = null;
          if (!v.date) target = bk.calSide;
          else if (!v.name) target = bk.nameInput;
          else if (!v.phone) target = bk.phoneInput;
          if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (!v.date) {
            var day = bk.calGrid ? (bk.calGrid.querySelector('.cal-day.today:not(:disabled)') || bk.calGrid.querySelector('.cal-day:not(:disabled):not(.is-empty)')) : null;
            if (day && day.focus) day.focus({ preventScroll: true });
          } else if (!v.name && bk.nameInput) {
            bk.nameInput.focus({ preventScroll: true });
          } else if (!v.phone && bk.phoneInput) {
            bk.phoneInput.focus({ preventScroll: true });
          }
          return;
        }
        openResult();
      });
    }

    if (bk.back) bk.back.addEventListener('click', closeResult);

    if (bk.copy) {
      bk.copy.addEventListener('click', function () {
        var text = (bk.text && bk.text.textContent) || currentMessage();
        var done = function () { showToast('예약 내용이 복사되었습니다. 문자 앱에 붙여넣어 보내 주세요.'); };
        var fail = function () { showToast('복사가 어려우면 예약 내용을 길게 눌러 복사해 주세요.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {
            if (legacyCopy(text)) done(); else fail();
          });
        } else if (legacyCopy(text)) done();
        else fail();
      });
    }

    if (bk.sms) {
      bk.sms.addEventListener('click', function () { bk.sms.setAttribute('href', buildSmsHref(currentMessage())); });
    }

    // 문자 앱 열기 직전에 한 번 더 최신 내용으로 href 갱신 (페이지 밖 일반 문자 링크)
    toArray(document.querySelectorAll('a[data-sms-link]')).forEach(function (a) {
      a.addEventListener('click', function () { a.setAttribute('href', buildSmsHref(currentMessage())); });
    });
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
    refresh: refreshBooking,
    validate: validateBooking,
    showToast: showToast
  };

  function init() {
    syncContactDisplays();
    initBooking();
    initLightbox();
    refreshBooking();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
