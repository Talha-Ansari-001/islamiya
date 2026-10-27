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
  name: 'H.M.Y. Matru English School',
  recognition: 'Recognized by Govt. of Maharashtra (Reg No: MH/EDU/BHW-2004)',
  address: 'Old Thane Road, Bhiwandi, Maharashtra – 421302 • Ph: +91 2522 234567',
};
const PAPER = 'A4'; // 'A4' or 'A5'
const DEFAULT_ACADEMIC_YEAR = '2026-2027';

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
  @page { size: ${PAPER} portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body {
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #0f172a;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .rc { position: relative; max-width: 680px; margin: 0 auto; border: 2px solid #1e293b; border-radius: 24px; padding: 28px; page-break-inside: avoid; }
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
`;

export function buildReceiptHtml(receipt, options = {}) {
  const r = receipt || {};
  const studentName = r.full_name || r.student_name || 'N/A';
  const division = r.div_name || r.division || 'N/A';
  const academicYear = r.academic_year || options.academicYear || DEFAULT_ACADEMIC_YEAR;
  const paid = num(r.amount_paid);
  const previous = num(r.previous_balance);
  const remaining = num(r.remaining_balance ?? r.balance_amount);
  const months = Array.isArray(r.months_paid) ? r.months_paid : [];

  const badges = months.length
    ? months
        .map((m) => {
          const part = String(m).toLowerCase().includes('(partial)');
          return `<span class="badge${part ? ' part' : ''}">${esc(m)}</span>`;
        })
        .join('')
    : '';

  // ── Previous-year dues (arrears) ───────────────────────────────────────
  // amount_paid = TOTAL received; previous_year_paid = the part that cleared old dues.
  const pyBefore = num(r.previous_year_balance);
  const pyPaid = num(r.previous_year_paid);
  const pyRemaining =
    r.previous_year_remaining !== undefined && r.previous_year_remaining !== null
      ? num(r.previous_year_remaining)
      : Math.max(0, pyBefore - pyPaid);
  const pyLabel = r.previous_year_label || 'Previous Year';
  const hasArrears = pyBefore > 0 || pyPaid > 0;
  const currentPaid = hasArrears ? Math.max(0, paid - pyPaid) : paid;
  const showCurrentRow = !hasArrears || currentPaid > 0 || months.length > 0;

  const basePeriod = r.payment_period || formatPaymentPeriod(months);
  let period = basePeriod;
  if (pyPaid > 0 && currentPaid > 0) period = `${pyLabel} dues + ${basePeriod}`;
  else if (pyPaid > 0) period = `${pyLabel} dues`;

  const arrearsRow =
    pyPaid > 0
      ? `<tr>
        <td>
          <div style="font-weight:700;color:#92400e">Previous Year Dues</div>
          <div style="font-size:11px;font-weight:600;color:#92400e;margin-top:2px">Arrears cleared for ${esc(pyLabel)}</div>
        </td>
        <td style="text-align:center;font-weight:700;color:#334155">${esc(r.payment_mode || 'Cash')}</td>
        <td style="text-align:right;font-weight:900;font-size:13px">${money(pyPaid)}</td>
      </tr>`
      : '';

  const currentRow = showCurrentRow
    ? `<tr>
        <td>
          <div style="font-weight:700;color:#1e293b">Tuition &amp; Academic Term Installments${hasArrears ? ` (${esc(academicYear)})` : ''}</div>
          <div style="font-size:11px;font-weight:600;color:#044D3A;margin-top:2px">Period: ${esc(basePeriod)}</div>
          <div>${badges}</div>
        </td>
        <td style="text-align:center;font-weight:700;color:#334155">${esc(r.payment_mode || 'Cash')}</td>
        <td style="text-align:right;font-weight:900;font-size:13px">${money(currentPaid)}</td>
      </tr>`
    : '';

  const arrearsSummary = hasArrears
    ? `<div class="sumtitle">Previous year dues – ${esc(pyLabel)}</div>
  <div class="sum arrears">
    <div><span class="lbl">Balance Before</span><div class="n">${money(pyBefore)}</div></div>
    <div class="mid"><span class="lbl" style="color:#92400e">Paid Now</span><div class="n" style="font-weight:900;color:#92400e">${money(pyPaid)}</div></div>
    <div><span class="lbl">Remaining</span><div class="n" style="font-weight:900;color:#0f172a">${money(pyRemaining)}</div></div>
  </div>
  <div class="sumtitle">Current year – ${esc(academicYear)}</div>`
    : '';

  const totalOutstanding = hasArrears
    ? `<div class="total-out"><span>Total Outstanding (All Years)</span><span class="amt">${money(remaining + pyRemaining)}</span></div>`
    : '';

  const isVoided = r.status === 'VOIDED';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Receipt - ${esc(r.receipt_no)}</title>
<style>${CSS}</style>
</head>
<body>
<div class="rc">
  ${isVoided ? '<div class="void">VOID</div>' : ''}
  <div class="head">
    <div class="brand">${BUILDING_ICON}<h1>${esc(SCHOOL.name)}</h1></div>
    <p class="rec">${esc(SCHOOL.recognition)}</p>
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
    <div class="period">
      <div><span class="t">Adjusted Payment Period:</span><div class="p">${esc(period)}</div></div>
      <div class="right"><span class="t" style="color:#334155">Amount Received:</span><div class="a">${money(paid)}</div></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="text-align:left">Description / Installment Slots</th>
        <th style="text-align:center">Payment Mode</th>
        <th style="text-align:right">Amount Paid</th>
      </tr>
    </thead>
    <tbody>
      ${arrearsRow}${currentRow}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align:right;text-transform:uppercase;font-size:11px;color:#475569">Total Amount Received:</td>
        <td style="text-align:right;font-size:15px;font-weight:900;color:#044D3A">${money(paid)}</td>
      </tr>
    </tfoot>
  </table>

  <div class="words">
    <span class="lbl">Amount in Words:</span>
    <span class="w">${esc(convertNumberToWords(paid))}</span>
  </div>

  ${arrearsSummary}<div class="sum">
    <div><span class="lbl">Previous Balance</span><div class="n">${money(previous)}</div></div>
    <div class="mid"><span class="lbl" style="color:#044D3A">${hasArrears ? 'Paid (Current Year)' : 'Total Amount Received'}</span><div class="n" style="font-weight:900;color:#044D3A">${money(currentPaid)}</div></div>
    <div><span class="lbl">Remaining Ledger Balance</span><div class="n" style="font-weight:900;color:#0f172a">${money(remaining)}${remaining < 0 ? ' (Adv)' : ''}</div></div>
  </div>
  ${totalOutstanding}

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