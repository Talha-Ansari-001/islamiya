/**
 * Shared fee-receipt printing.
 *
 * - Layout = the on-screen receipt shown in "Collect Fee" (header, period banner,
 *   table, amount in words, balance box, signatures + seal, footer note).
 * - Prints through a hidden <iframe> in the SAME tab: no popup window, no
 *   external scripts, nothing left open after Cancel.
 * - Every dynamic value is HTML-escaped.
 */

// ── Edit these in ONE place ────────────────────────────────────────────────
export const SCHOOL = {
  recognition: 'Govt. Recognized',
  name: 'H.M.Y. Matru English School',
  address: 'Hafiz Nagar, Diwan Shah, Narpoli, Bhiwandi',
};
const PAPER = 'A5'; // 'A4' or 'A5'  (A5 = compact layout, see A5_CSS below)
const DEFAULT_ACADEMIC_YEAR = '2026-2027';

// Month-wise slot table (updated format)
const MONTH_ORDER = ['August', 'September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May'];
const SHOW_ALL_MONTHS = false; // true = always list Aug–May (unpaid months show "-"); false = only months in this receipt

// ── Helpers ────────────────────────────────────────────────────────────────
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const num = (v) => parseFloat(v) || 0;
const money = (v) => `₹${num(v).toLocaleString('en-IN')}`;

export function convertNumberToWords(amount) {
  const n0 = Math.floor(Math.abs(Number(amount) || 0));
  if (n0 === 0) return 'Zero Rupees Only';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n) {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + inWords(n % 10000000) : '');
  }

  return `${inWords(n0).trim()} Rupees Only`;
}

export const formatPaymentPeriod = (monthsPaidArr) => {
  if (!Array.isArray(monthsPaidArr) || monthsPaidArr.length === 0) {
    return 'General Fee Payment';
  }

  const cleanMonth = (m) => String(m).replace(/\s*\(Partial\)/i, '').trim().replace(/\s*\/\s*/g, '/');

  if (monthsPaidArr.length === 1) {
    const single = String(monthsPaidArr[0]);
    if (single.toLowerCase().includes('(partial)')) {
      return `${cleanMonth(single)} (Partially Covered)`;
    }
    return cleanMonth(single);
  }

  const first = cleanMonth(monthsPaidArr[0]);
  const lastRaw = String(monthsPaidArr[monthsPaidArr.length - 1]);
  const isLastPartial = lastRaw.toLowerCase().includes('(partial)');
  const last = cleanMonth(lastRaw);

  if (first === last) {
    return isLastPartial ? `${first} (Partially Covered)` : first;
  }

  return isLastPartial ? `${first} to ${last} (Partially Covered)` : `${first} to ${last}`;
};

const BUILDING_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#044D3A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>';

const CSS = `
  @page { size: ${PAPER} portrait; margin: ${PAPER === 'A5' ? '6mm' : '10mm'}; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #0f172a;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .rc { position: relative; max-width: 680px; margin: 0 auto; padding: 16px; page-break-inside: avoid; box-sizing: border-box; }
  @media (min-width: 640px) { .rc { padding: 28px; } }
  @media print { .rc { padding: ${PAPER === 'A5' ? '6mm' : '10mm'}; width: 100%; max-width: none; } }
  .table-wrap { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; margin-bottom: 16px; }
  .table-wrap table { margin-bottom: 0; min-width: 260px; }
  @media print { .table-wrap { overflow: visible; } }
  @media screen and (max-width: 480px) {
    .rc { padding: 12px 10px; }
    .grid { gap: 8px; font-size: 11px; margin-bottom: 12px; }
    table { font-size: 11px; }
    th, td, table.slots th, table.dues th, table.slots td, table.dues td { padding: 6px 8px !important; }
    table.slots tr.sf td { padding: 8px 8px !important; }
    td.amt { font-size: 12.5px; }
    .recv { padding: 10px 12px; gap: 6px; }
    .recv .f { font-size: 13px; white-space: nowrap; }
  }
  .head { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 18px; margin-bottom: 18px; }
  .brand { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 4px; }
  .brand h1 { margin: 0; font-size: 22px; font-weight: 900; text-transform: uppercase; letter-spacing: .05em; color: #044D3A; }
  .rec { font-size: 11px; font-weight: 600; color: #334155; margin: 0 0 2px; }
  .addr { font-size: 10px; color: #64748b; margin: 0 0 12px; }
  .pill { display: inline-block; padding: 4px 16px; border-radius: 9999px; background: #0f172a; color: #fff; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: .1em; }
  .pill.dup { background: #fff; color: #0f172a; border: 1px solid #0f172a; margin-left: 6px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; font-size: 12px; margin-bottom: 18px; }
  .lbl { display: block; font-weight: 600; color: #64748b; font-size: 10px; text-transform: uppercase; }
  .v { font-weight: 700; color: #0f172a; }
  .mono { font-family: ui-monospace, Menlo, Consolas, monospace; }
  .item { margin-bottom: 10px; }
  .right { text-align: right; }
  .period { grid-column: span 2; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 10px 14px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; }
  .period .t { font-size: 10px; font-weight: 700; color: #044D3A; text-transform: uppercase; }
  .period .p { font-weight: 800; color: #044D3A; font-size: 12px; margin-top: 2px; }
  .period .a { font-weight: 900; color: #044D3A; font-size: 13px; }
  table { width: 100%; border-collapse: separate; border-spacing: 0; margin-bottom: 16px; font-size: 12px; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
  th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; text-transform: uppercase; font-size: 11px; font-weight: 700; color: #334155; padding: 10px 12px; }
  td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
  tfoot td { background: #f8fafc; border-bottom: 0; font-weight: 700; padding: 10px 12px; }
  .badge { display: inline-block; padding: 2px 8px; margin: 4px 6px 0 0; border-radius: 6px; font-size: 10px; font-weight: 700; background: #EAF8F4; color: #044D3A; border: 1px solid rgba(4,77,58,.2); }
  .badge.part { background: #fffbeb; color: #92400e; border-color: #fde68a; }
  .words { background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 12px; margin-bottom: 14px; font-size: 11px; }
  .words .lbl { font-size: 9px; margin-bottom: 2px; }
  .words .w { font-weight: 700; color: #1e293b; font-style: italic; }
  .sum { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; background: #f1f5f9; border: 1px solid #cbd5e1; padding: 12px; border-radius: 12px; text-align: center; font-size: 11px; margin-bottom: 16px; }
  .sum .lbl { font-size: 9px; font-weight: 700; }
  .sum .n { margin-top: 2px; font-weight: 700; color: #1e293b; }
  .sum .mid { border-left: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1; }
  .sumtitle { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #475569; margin: 0 0 4px 2px; }
  .sum.arrears { background: #fffbeb; border-color: #fde68a; margin-bottom: 12px; }
  .sum.arrears .mid { border-color: #fde68a; }
  .total-out { display: flex; justify-content: space-between; align-items: center; background: #0f172a; color: #fff; border-radius: 12px; padding: 10px 14px; margin-bottom: 16px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
  .total-out .amt { font-size: 15px; font-weight: 900; letter-spacing: 0; }
  .remarks { font-size: 11px; color: #475569; margin-bottom: 14px; }
  .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: end; margin-top: 28px; text-align: center; font-size: 11px; }
  .sig { border-top: 1px solid #94a3b8; padding-top: 6px; font-weight: 700; color: #334155; }
  .seal { width: 76px; height: 76px; margin: 0 auto 6px; border: 2px dashed rgba(4,77,58,.4); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 700; color: rgba(4,77,58,.6); text-transform: uppercase; letter-spacing: .1em; transform: rotate(-12deg); }
  .foot { text-align: center; font-size: 9px; color: #94a3b8; margin-top: 16px; padding-top: 10px; border-top: 1px dashed #cbd5e1; }
  .void { position: absolute; top: 40%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 72px; font-weight: 900; letter-spacing: 8px; color: rgba(220,38,38,.18); border: 6px solid rgba(220,38,38,.18); padding: 4px 28px; }

  /* ── Table in the new format: Description | Balance | Amount Paid ── */
  th { padding: 14px 16px; }
  td { padding: 14px 16px; vertical-align: middle; }
  td.num { text-align: right; white-space: nowrap; font-weight: 600; color: #1e293b; }
  td.amt { font-weight: 900; font-size: 14px; color: #0f172a; }
  tr.warn td { background: #fffbeb; }
  .d1 { font-weight: 700; color: #1e293b; font-size: 13px; }
  .d2 { font-size: 11px; font-weight: 600; margin-top: 2px; }
  .warn-t { color: #92400e; }
  .green { color: #044D3A; }
  .muted { color: #94a3b8; }
  tr.tf td { background: #f8fafc; border-bottom: 0; padding: 12px 16px; }
  tr.tf .lbl { font-size: 10px; }
  tr.tf .w { font-weight: 700; color: #1e293b; font-style: italic; font-size: 13px; }
  td.tl { text-transform: uppercase; font-size: 11px; font-weight: 600; color: #475569; }
  td.total { font-size: 18px; font-weight: 900; color: #044D3A; }
  .adv { font-size: 10px; font-weight: 700; color: #475569; }

  /* ── UPDATED FORMAT: month slots table + dues/balance table + total bar ── */
  table.slots, table.dues { table-layout: fixed; }
  table.slots th, table.dues th { padding: 12px 16px; }
  table.slots td { padding: 5px 16px; font-size: 12px; }
  table.slots td.mon { font-weight: 600; color: #1e293b; border-right: 1px solid #e2e8f0; }
  table.slots td.mode { text-align: center; font-weight: 500; color: #475569; white-space: nowrap; }
  table.slots tr.sf td { background: #f8fafc; border-bottom: 0; border-right: 0; font-weight: 800; color: #0f172a; padding: 10px 16px; }
  table.slots tr.sf td.mon { text-align: center; }
  table.dues td { padding: 10px 16px; }
  table.dues td.bal { text-align: center; font-weight: 700; color: #1e293b; white-space: nowrap; }
  table.dues tr.cur td { background: #f8fafc; border-bottom: 0; }
  .py { font-size: 11px; font-weight: 700; color: #0f172a; margin-left: 6px; }
  .sigs { margin-top: 14px; }
  .recv { display: grid; grid-template-columns: 1fr 2fr 1fr; gap: 12px; align-items: center; background: #000; color: #fff; border-radius: 16px; padding: 12px 18px; margin-bottom: 12px; font-size: 11px; font-weight: 700; }
  .recv .l { text-transform: none; }
  .recv .w { text-align: center; }
  .recv .f { text-align: right; font-size: 14px; font-weight: 900; }
`;

// ── A5 compact overrides (148 x 210 mm, 6 mm margins) ───────────────────────
// Same layout as A4, with smaller type and tighter spacing so the whole receipt
// (even 10 months + previous-year dues) stays on ONE A5 page.
const A5_CSS = `
  .rc { max-width: none; width: 100%; padding: 12px; box-sizing: border-box; }
  @media (min-width: 640px) { .rc { padding: 20px; } }
  @media print { .rc { padding: 6mm; } }
  .table-wrap { margin-bottom: 8px; }
  .head { padding-bottom: 7px; margin-bottom: 8px; border-bottom-width: 1.5px; }
  .brand { gap: 6px; margin-bottom: 2px; }
  .brand svg { width: 18px; height: 18px; }
  .brand h1 { font-size: 16px; letter-spacing: .04em; }
  .rec { font-size: 9px; margin-bottom: 1px; }
  .addr { font-size: 8.5px; margin-bottom: 6px; }
  .pill { font-size: 8.5px; padding: 3px 12px; }
  .grid { font-size: 10px; gap: 6px; margin-bottom: 8px; }
  .grid .v { font-size: 10.5px !important; }
  .grid .mono { font-size: 10.5px !important; }
  .lbl { font-size: 8px; }
  .item { margin-bottom: 4px; }
  table { margin-bottom: 8px; font-size: 10px; border-radius: 8px; }
  th, table.slots th, table.dues th { padding: 6px 10px; font-size: 8.5px; }
  td { padding: 6px 10px; }
  table.slots td { padding: 3px 10px; font-size: 10px; }
  table.slots tr.sf td { padding: 6px 10px; }
  table.dues td { padding: 6px 10px; }
  .d1 { font-size: 10.5px; }
  .d2 { font-size: 9px; margin-top: 1px; }
  .py { font-size: 9.5px; }
  td.num { font-size: 10px; }
  td.amt { font-size: 11.5px; }
  .recv { padding: 8px 12px; border-radius: 12px; gap: 8px; margin-bottom: 8px; font-size: 8.5px; }
  .recv .f { font-size: 13px; }
  .remarks { font-size: 9px; margin-bottom: 8px; }
  .sigs { gap: 18px; margin-top: 4px; font-size: 9px; }
  .sig { padding-top: 4px; }
  .seal { width: 48px; height: 48px; margin-bottom: 3px; font-size: 7px; border-width: 1.5px; }
  .foot { font-size: 7.5px; margin-top: 7px; padding-top: 5px; }
  .void { font-size: 46px; letter-spacing: 5px; border-width: 4px; padding: 2px 16px; }
`;

export function buildReceiptHtml(receipt, options = {}) {
  const r = receipt || {};
  const studentName = r.full_name || r.student_name || 'N/A';
  const division = r.div_name || r.division || 'N/A';
  const academicYear = r.academic_year || options.academicYear || DEFAULT_ACADEMIC_YEAR;
  const paid = num(r.amount_paid); // TOTAL received (current year + previous-year dues)
  const remaining = num(r.remaining_balance ?? r.balance_amount); // current-year balance after this payment
  const months = Array.isArray(r.months_paid) ? r.months_paid : [];

  // Balance cell: negative balance means the parent has paid in advance
  const balanceText = (v) =>
    v < 0 ? `${money(Math.abs(v))} <span class="adv">(Adv)</span>` : money(v);

  // ── Previous-year dues (arrears) ───────────────────────────────────────
  const pyBefore = num(r.previous_year_balance);
  const pyPaid = num(r.previous_year_paid);
  // Previous-year balance LEFT after this payment.
  // The backend sends it as previous_year_remaining; if it is missing, work it out.
  const pyBalance =
    r.previous_year_remaining !== undefined && r.previous_year_remaining !== null
      ? num(r.previous_year_remaining)
      : Math.max(0, pyBefore - pyPaid);
  const pyLabel = r.previous_year_label || 'Previous Year';
  const hasArrears = pyBefore > 0 || pyPaid > 0;
  const currentPaid = hasArrears ? Math.max(0, paid - pyPaid) : paid;

  const arrearsNote =
    pyPaid > 0
      ? pyBalance > 0
        ? `Arrears part-paid for ${pyLabel}`
        : `Arrears cleared for ${pyLabel}`
      : `Arrears pending for ${pyLabel}`;

  // ── Month-wise slots (Month | Mode | Amount) ───────────────────────────
  // Preferred input : r.installments = [{ month, mode, amount }]
  // Fallback        : r.months_paid + currentPaid split evenly across those months
  const defaultMode = r.payment_mode || r.payment_method || r.mode || '-';
  let slots;
  if (Array.isArray(r.installments) && r.installments.length) {
    slots = r.installments.map((s) => ({
      month: s.month,
      mode: s.mode || s.payment_mode || defaultMode,
      amount: num(s.amount),
    }));
  } else {
    const each = months.length ? Math.round((currentPaid / months.length) * 100) / 100 : 0;
    slots = months.map((m) => ({ month: m, mode: defaultMode, amount: each }));
  }

  if (SHOW_ALL_MONTHS) {
    const key = (m) => String(m).trim().slice(0, 3).toLowerCase();
    slots = MONTH_ORDER.map((m) => {
      const hit = slots.find((s) => key(s.month) === key(m));
      return hit || { month: m, mode: '-', amount: 0 };
    });
  }

  const slotRows = slots.length
    ? slots
        .map(
          (s) => `<tr>
        <td class="mon">${esc(s.month)}</td>
        <td class="mode">${esc(s.mode || '-')}</td>
        <td class="num">${s.amount > 0 ? money(s.amount) : '-'}</td>
      </tr>`
        )
        .join('')
    : `<tr><td class="mon muted">No installment paid in this receipt</td><td class="mode">-</td><td class="num">-</td></tr>`;

  // ── Dues / Balance table (Description | Balance | Amount Paid) ─────────
  const arrearsRow = hasArrears
    ? `<tr class="warn">
        <td>
          <div class="d1 warn-t">Previous Year Dues <span class="py">(${esc(pyLabel)})</span></div>
          <div class="d2 warn-t">${esc(arrearsNote)}</div>
        </td>
        <td class="bal">${money(pyBefore)}</td>
        <td class="num amt">${money(pyPaid)}</td>
      </tr>`
    : '';

  // Second row: with arrears -> previous-year balance left (prev balance - prev paid);
  // without arrears -> current-year balance.
  const balanceRow = hasArrears
    ? `<tr class="cur">
        <td>
          <div class="d1">Previous Year Balance <span class="py">(${esc(pyLabel)})</span></div>
        </td>
        <td class="bal">${money(pyBalance)}</td>
        <td class="num"></td>
      </tr>`
    : `<tr class="cur">
        <td>
          <div class="d1">Current Year Balance</div>
        </td>
        <td class="bal">${balanceText(remaining)}</td>
        <td class="num"></td>
      </tr>`;

  const isVoided = r.status === 'VOIDED';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Receipt - ${esc(r.receipt_no)}</title>
<style>${CSS}${PAPER === 'A5' ? A5_CSS : ''}</style>
</head>
<body>
<div class="rc">
  ${isVoided ? '<div class="void">VOID</div>' : ''}
  <div class="head">
  <p class="rec">${esc(SCHOOL.recognition)}</p>
    <div class="brand">${BUILDING_ICON}<h1>${esc(SCHOOL.name)}</h1></div>
    <p class="addr">${esc(SCHOOL.address)}</p>
    <span class="pill">Fee Payment Receipt</span>${options.duplicate ? '<span class="pill dup">Duplicate Copy</span>' : ''}
  </div>

  <div class="grid">
    <div>
      <div class="item"><span class="lbl">Receipt No:</span><div class="v mono" style="font-size:14px;font-weight:900">${esc(r.receipt_no)}</div></div>
      <div class="item"><span class="lbl">Student Name:</span><div class="v" style="font-size:13px">${esc(studentName)}</div></div>
      <div><span class="lbl">Standard &amp; Division:</span><div class="v">${esc(r.std || '-')} • ${esc(division)}</div></div>
    </div>
    <div class="right">
      <div class="item"><span class="lbl">Payment Date:</span><div class="v">${esc(r.payment_date || '-')}</div></div>
      <div class="item"><span class="lbl">GR No / Roll No:</span><div class="v mono">GR: ${esc(r.gr_no || '-')} | Roll: ${esc(r.roll_no || 'N/A')}</div></div>
      <div><span class="lbl">Academic Year:</span><div class="v" style="color:#044D3A">${esc(academicYear)}</div></div>
    </div>
  </div>

  <div class="table-wrap">
  <table class="slots">
    <colgroup><col style="width:48%"><col style="width:24%"><col style="width:28%"></colgroup>
    <thead>
      <tr>
        <th colspan="3" style="text-align:left">Description / Installment Slots</th>
      </tr>
    </thead>
    <tbody>
      ${slotRows}
    </tbody>
    <tfoot>
      <tr class="sf">
        <td class="mon">Balance: ${balanceText(remaining)}</td>
        <td class="mode">Total Amount Paid:</td>
        <td class="num">${money(currentPaid)}</td>
      </tr>
    </tfoot>
  </table>
  </div>

  <div class="table-wrap">
  <table class="dues">
    <colgroup><col style="width:44%"><col style="width:28%"><col style="width:28%"></colgroup>
    <thead>
      <tr>
        <th style="text-align:left">Description / Installment Slots</th>
        <th style="text-align:center">Balance</th>
        <th style="text-align:right">Amount Paid</th>
      </tr>
    </thead>
    <tbody>
      ${arrearsRow}${balanceRow}
    </tbody>
  </table>
  </div>

  <div class="recv">
    <div class="l">Total Amount<br>Received :</div>
    <div class="w">${esc(convertNumberToWords(paid))}</div>
    <div class="f">${money(paid)}</div>
  </div>

  ${r.remarks ? `<div class="remarks"><b style="color:#1e293b">Remarks:</b> ${esc(r.remarks)}</div>` : ''}

  <div class="sigs">
    <div><div class="sig">Parent / Guardian Signature</div></div>
    <div><div class="seal">Official Seal</div><div class="sig">Cashier / Authorized Signatory</div></div>
  </div>

  <div class="foot">This is a computer-generated fee receipt issued by ${esc(SCHOOL.name)} ERP System.</div>
</div>
</body>
</html>`;
}

/**
 * Print a receipt in the current tab (hidden iframe). Safe to call any time.
 * options: { duplicate?: boolean, academicYear?: string }
 */
export function printReceipt(receipt, options = {}) {
  if (!receipt || typeof document === 'undefined') return;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;pointer-events:none;';
  document.body.appendChild(iframe);

  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    iframe.remove();
  };

  const win = iframe.contentWindow;
  const doc = win.document;
  doc.open();
  doc.write(buildReceiptHtml(receipt, options));
  doc.close();

  win.onafterprint = cleanup;

  // The page has no external resources, so a short wait is enough to lay out.
  setTimeout(() => {
    win.focus();
    win.print();
  }, 150);

  // onafterprint fires on both Print and Cancel; the timer is only a late safety net.
  setTimeout(cleanup, 5 * 60 * 1000);
}