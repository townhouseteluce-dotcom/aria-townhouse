(function () {
  var root = document.getElementById('hrx-calc');
  if (!root) return;
  var opts = [];
  try { opts = JSON.parse(root.getAttribute('data-options') || '[]'); } catch (e) { opts = []; }
  if (!opts.length) return;
  function $(id) { return document.getElementById(id); }
  var typeSel = $('hrxType'), cashEl = $('hrxCash'), rateEl = $('hrxRate'), termEl = $('hrxTerm');
  var outPrice = $('hrxPrice'), outLoan = $('hrxLoan'), outTax = $('hrxTax'), outPay = $('hrxPay');
  var outPayNote = $('hrxPayNote'), outTaxNote = $('hrxTaxNote'), outTaxSmall = $('hrxTaxSmall');
  var leaseText = root.getAttribute('data-lease') || '임대차 계약이라 취득세 대상이 아닙니다';
  var fine = root.getAttribute('data-fine') || '';
  var outFine = $('hrxFine');
  if (outFine) outFine.textContent = fine;

  function won(m) {
    m = Math.round(m || 0);
    if (m <= 0) return '0원';
    var e = Math.floor(m / 10000), r = m % 10000, s = '';
    if (e > 0) s += e.toLocaleString('ko-KR') + '억 ';
    if (r > 0) s += r.toLocaleString('ko-KR') + '만 ';
    return (s + '원').replace(/\s+/g, ' ').trim();
  }
  function calc() {
    var o = opts[typeSel ? typeSel.selectedIndex : 0] || opts[0];
    var price = Number(o.p) || 0;
    var taxOn = o.tax !== false;
    var cash = Math.max(0, parseFloat(cashEl && cashEl.value) || 0);
    var rate = Math.max(0, parseFloat(rateEl && rateEl.value) || 0);
    var years = parseInt(termEl && termEl.value, 10) || 30;
    var loan = Math.max(0, price - cash);
    var tax = price * 0.011;
    var n = years * 12, mr = rate / 100 / 12, pay = 0;
    if (loan > 0) {
      pay = mr > 0 ? loan * mr * Math.pow(1 + mr, n) / (Math.pow(1 + mr, n) - 1) : loan / n;
    }
    if (outPrice) outPrice.textContent = won(price);
    if (outLoan) outLoan.textContent = loan > 0 ? '약 ' + won(loan) : '없음 (보유 현금으로 충당)';
    if (taxOn) {
      if (outTax) outTax.textContent = '약 ' + won(tax);
      if (outTaxSmall) outTaxSmall.textContent = '1주택 기준 간이 1.1%';
      if (outTaxNote) outTaxNote.textContent = '취득가액의 1.1%로 계산 · 감면·중과·보유 주택 수에 따라 달라질 수 있습니다.';
    } else {
      if (outTax) outTax.textContent = '해당 없음';
      if (outTaxSmall) outTaxSmall.textContent = '임대차 계약 · 취득세 대상 아님';
      if (outTaxNote) outTaxNote.textContent = leaseText + ' · 매매로 취득 시 간이 1.1% ≈ ' + won(tax);
    }
    if (outPay) outPay.textContent = loan > 0 ? '약 ' + won(pay) : '0원';
    if (outPayNote) outPayNote.textContent = years + '년 · 연 ' + (Math.round(rate * 10) / 10).toFixed(1) + '% 원리금균등 기준' + (loan <= 0 ? ' · 대출 없음' : '');
  }
  [typeSel, cashEl, rateEl, termEl].forEach(function (el) {
    if (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); }
  });
  calc();
  var go = document.getElementById('hrxGo');
  if (go) {
    go.addEventListener('click', function () {
      var t = document.getElementById('reserve');
      if (!t) { location.href = '/contact/'; return; }
      try { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { location.hash = '#reserve'; }
    });
  }
})();
