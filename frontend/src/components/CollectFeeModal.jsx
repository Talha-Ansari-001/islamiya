import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Calendar,
  Receipt,
  User,
  GraduationCap,
  CreditCard,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Printer,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Tag,
  Check,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  getStudentsByClass,
  getStudentLedger,
  getStudentReceipts,
  collectFeePayment,
  getNextReceiptNumber,
} from '../api';
import StudentFeeLedger, { MONTH_DEFINITIONS } from './StudentFeeLedger';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

export const FEE_SLOTS = MONTH_DEFINITIONS.map((m) => ({
  key: m.key,
  name: m.name,
  sub: `${m.name} Monthly Fee`,
}));

const PAYMENT_MODES = ['Cash', 'UPI / Online', 'Cheque', 'Bank Transfer'];

/**
 * Format covered months into payment period
 */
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

  return isLastPartial
    ? `${first} to ${last} (Partially Covered)`
    : `${first} to ${last}`;
};

/**
 * Compute real-time waterfall allocation preview across 12 individual months.
 */
export function computeWaterfallPreview({ ledger, amountPaying = 0 }) {
  const parsedAmount = Math.max(0, parseFloat(amountPaying) || 0);
  const comp = Math.max(0, parseFloat(ledger?.compensation) || 0);
  let cumulativePaidSoFar = Math.max(0, (parseFloat(ledger?.paid_amount) || 0) + comp);
  let paymentLeft = parsedAmount;

  return FEE_SLOTS.map((slot) => {
    const slotCost = parseFloat(ledger?.months?.[slot.key] ?? ledger?.[slot.key]) || 0;

    const alreadyPaidForSlot = Math.min(slotCost, Math.max(0, cumulativePaidSoFar));
    cumulativePaidSoFar = Math.max(0, Math.round((cumulativePaidSoFar - slotCost) * 100) / 100);

    const slotRemainingNeeded = Math.max(0, Math.round((slotCost - alreadyPaidForSlot) * 100) / 100);

    if (slotRemainingNeeded <= 0) {
      return {
        ...slot,
        rate: slotCost,
        previouslyPaid: slotCost,
        allocatedNow: 0,
        currentPaid: slotCost,
        remainingForSlot: 0,
        status: 'PAID_PREVIOUSLY',
      };
    }

    if (paymentLeft <= 0) {
      return {
        ...slot,
        rate: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedNow: 0,
        currentPaid: alreadyPaidForSlot,
        remainingForSlot: slotRemainingNeeded,
        status: alreadyPaidForSlot > 0 ? 'PARTIAL_PREVIOUS' : 'UNPAID',
      };
    }

    const allocateToThisSlot = Math.min(paymentLeft, slotRemainingNeeded);
    paymentLeft = Math.max(0, Math.round((paymentLeft - allocateToThisSlot) * 100) / 100);
    const newPaidForSlot = Math.round((alreadyPaidForSlot + allocateToThisSlot) * 100) / 100;

    if (newPaidForSlot >= slotCost) {
      return {
        ...slot,
        rate: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedNow: allocateToThisSlot,
        currentPaid: slotCost,
        remainingForSlot: 0,
        status: 'FULLY_PAID',
      };
    } else {
      return {
        ...slot,
        rate: slotCost,
        previouslyPaid: alreadyPaidForSlot,
        allocatedNow: allocateToThisSlot,
        currentPaid: newPaidForSlot,
        remainingForSlot: Math.round((slotCost - newPaidForSlot) * 100) / 100,
        status: 'PARTIALLY_PAID',
      };
    }
  });
}

/**
 * Utility: Convert Indian Rupee numbers to words for receipt
 */
export function convertNumberToWords(amount) {
  const num = Math.floor(Math.abs(Number(amount) || 0));
  if (num === 0) return 'Zero Rupees Only';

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

  return `${inWords(num).trim()} Rupees Only`;
}

/**
 * Trigger receipt printing via isolated hidden iframe
 */
export function triggerReceiptPrint(receiptData) {
  if (!receiptData) return;

  const escapeHtml = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Dynamically create an offscreen hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const printWindow = iframe;
  const printDoc = printWindow.contentWindow?.document || printWindow.contentDocument;
  if (!printDoc) {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    return;
  }

  const studentName = receiptData.full_name || receiptData.student_name || 'N/A';
  const division = receiptData.div_name || receiptData.division || 'N/A';
  const academicYear = receiptData.academic_year || '2026-2027';
  const formattedDate = formatDate(receiptData.payment_date);
  const amountPaidNum = parseFloat(receiptData.amount_paid) || 0;
  const previousBalanceNum = parseFloat(receiptData.previous_balance) || 0;
  const remainingBalanceNum = parseFloat(receiptData.remaining_balance ?? receiptData.balance_amount) || 0;

  // Build itemized table rows
  let itemRows = '';
  const activeSlots = Array.isArray(receiptData.slot_allocations)
    ? receiptData.slot_allocations.filter((s) => (s.allocatedInThisPayment ?? s.allocatedNow ?? 0) > 0)
    : [];

  if (activeSlots.length > 0) {
    itemRows = activeSlots
      .map(
        (s) => `<tr>
          <td>${escapeHtml(s.name || s.month || 'Tuition Fee Slot')}</td>
          <td style="text-align: center;">${escapeHtml(receiptData.payment_mode || 'Cash')}</td>
          <td style="text-align: right;">₹${(parseFloat(s.allocatedInThisPayment ?? s.allocatedNow) || 0).toLocaleString('en-IN')}</td>
        </tr>`
      )
      .join('');
  } else if (Array.isArray(receiptData.months_paid) && receiptData.months_paid.length > 0) {
    const totalPaid = amountPaidNum;
    const splitAmount = Math.round((totalPaid / receiptData.months_paid.length) * 100) / 100;
    itemRows = receiptData.months_paid
      .map((m, idx) => {
        const rowAmt = idx === receiptData.months_paid.length - 1
          ? totalPaid - splitAmount * (receiptData.months_paid.length - 1)
          : splitAmount;
        return `<tr>
          <td>${escapeHtml(String(m))}</td>
          <td style="text-align: center;">${escapeHtml(receiptData.payment_mode || 'Cash')}</td>
          <td style="text-align: right;">₹${rowAmt.toLocaleString('en-IN')}</td>
        </tr>`;
      })
      .join('');
  } else {
    itemRows = `<tr>
      <td>${escapeHtml(receiptData.payment_period || 'Tuition Fee Payment')}</td>
      <td style="text-align: center;">${escapeHtml(receiptData.payment_mode || 'Cash')}</td>
      <td style="text-align: right;">₹${amountPaidNum.toLocaleString('en-IN')}</td>
    </tr>`;
  }

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt - ${escapeHtml(receiptData.receipt_no || '')}</title>
  <style>
    @page {
      size: auto;
      margin: 10mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #111827;
      background: #ffffff;
      padding: 16px;
      font-size: 12px;
      line-height: 1.4;
    }
    .receipt-container {
      max-width: 650px;
      margin: 0 auto;
      border: 1px solid #1f2937;
      padding: 24px;
      border-radius: 8px;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #044D3A;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .school-title {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #044D3A;
    }
    .receipt-subtitle {
      font-size: 11px;
      font-weight: 600;
      color: #4b5563;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .meta-section {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 16px;
      margin-bottom: 16px;
      font-size: 11px;
    }
    .meta-item {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px dashed #e5e7eb;
      padding-bottom: 3px;
    }
    .meta-item strong {
      color: #4b5563;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 11px;
    }
    th, td {
      border: 1px solid #e5e7eb;
      padding: 7px 10px;
      text-align: left;
    }
    th {
      background-color: #f3f4f6;
      font-weight: 700;
      color: #374151;
      text-transform: uppercase;
      font-size: 10px;
      letter-spacing: 0.5px;
    }
    .summary-section {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 20px;
      font-size: 11px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 3px 0;
    }
    .summary-remaining {
      border-top: 1px solid #d1d5db;
      margin-top: 4px;
      padding-top: 4px;
      font-weight: 800;
      font-size: 12px;
      color: #044D3A;
    }
    .signatures-section {
      display: flex;
      justify-content: space-between;
      margin-top: 40px;
      padding-top: 8px;
    }
    .signature-block {
      text-align: center;
      width: 40%;
    }
    .signature-line {
      border-top: 1px solid #374151;
      margin-bottom: 6px;
    }
    .signature-label {
      font-size: 10px;
      font-weight: 700;
      color: #374151;
    }
    .receipt-note {
      text-align: center;
      font-size: 9px;
      color: #9ca3af;
      margin-top: 16px;
    }
  </style>
</head>
<body>
  <div class="receipt-container">
    <div class="header">
      <h1 class="school-title">H.M.Y. MATRU ENGLISH SCHOOL</h1>
      <div class="receipt-subtitle">Fee Payment Receipt</div>
    </div>

    <div class="meta-section">
      <div class="meta-item"><strong>Receipt No:</strong> <span>${escapeHtml(receiptData.receipt_no || '-')}</span></div>
      <div class="meta-item"><strong>Payment Date:</strong> <span>${escapeHtml(formattedDate)}</span></div>
      <div class="meta-item"><strong>Student Name:</strong> <span>${escapeHtml(studentName)}</span></div>
      <div class="meta-item"><strong>GR No:</strong> <span>${escapeHtml(receiptData.gr_no || '-')}</span></div>
      <div class="meta-item"><strong>Standard:</strong> <span>${escapeHtml(receiptData.std || '-')}</span></div>
      <div class="meta-item"><strong>Division:</strong> <span>${escapeHtml(division)}</span></div>
      <div class="meta-item"><strong>Academic Year:</strong> <span>${escapeHtml(academicYear)}</span></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>List of Cleared Months / Description</th>
          <th style="text-align: center;">Payment Mode</th>
          <th style="text-align: right;">Amount Paid</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
      <tfoot>
        <tr style="font-weight: bold; background: #f9fafb;">
          <td colspan="2" style="text-align: right; padding: 7px 10px;">Total Amount Paid:</td>
          <td style="text-align: right; padding: 7px 10px;">₹${amountPaidNum.toLocaleString('en-IN')}</td>
        </tr>
      </tfoot>
    </table>

    <div class="summary-section">
      <div class="summary-row">
        <span>Previous Balance:</span>
        <span>₹${previousBalanceNum.toLocaleString('en-IN')}</span>
      </div>
      <div class="summary-row">
        <span>Amount Paid:</span>
        <span>₹${amountPaidNum.toLocaleString('en-IN')}</span>
      </div>
      <div class="summary-row summary-remaining">
        <span>Remaining Balance:</span>
        <span>₹${remainingBalanceNum.toLocaleString('en-IN')}${remainingBalanceNum < 0 ? ' (Adv)' : ''}</span>
      </div>
    </div>

    <div class="signatures-section">
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-label">Parent / Guardian Signature</div>
      </div>
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-label">Authorized Signatory</div>
      </div>
    </div>

    <div class="receipt-note">
      This is a computer-generated receipt issued by H.M.Y. Matru English School.
    </div>
  </div>
</body>
</html>`;

  printDoc.open();
  printDoc.write(receiptHtml);
  printDoc.close();

  const cleanup = () => {
    try {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    } catch (_) {}
  };

  if (printWindow.contentWindow) {
    printWindow.contentWindow.onafterprint = cleanup;
    setTimeout(() => {
      try {
        printWindow.contentWindow.focus();
        printWindow.contentWindow.print();
      } catch (err) {
        console.error('Print failed:', err);
        cleanup();
      }
    }, 150);

    // Fallback cleanup if onafterprint does not fire
    setTimeout(cleanup, 60000);
  }
}

export default function CollectFeeModal({
  isOpen = true,
  onClose,
  onSuccess,
  academicYear = '2026-2027',
  initialStd = '1st',
  initialDiv = 'Division A',
  initialStudent = null,
}) {
  // ── Form State ────────────────────────────────────────────────────────────
  // Issue 3 Fix: Use local timezone adjusted ISO date string
  const [paymentDate, setPaymentDate] = useState(() => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  const [receiptNoPreview, setReceiptNoPreview] = useState('HMY-RCP-2026-0001');
  const [fetchingReceiptNo, setFetchingReceiptNo] = useState(false);

  // Class & Student Selection
  const [std, setStd] = useState(initialStudent?.std || initialStd || '1st');
  const [division, setDivision] = useState(
    initialStudent?.div_name || initialStudent?.division || initialDiv || 'Division A'
  );
  const [studentList, setStudentList] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudent?.student_id || '');

  // Ledger & Payment State
  const [studentLedger, setStudentLedger] = useState(null);
  const [alreadyPaidMonths, setAlreadyPaidMonths] = useState(new Set());
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Selected Months for this payment
  const [selectedMonths, setSelectedMonths] = useState([]);
  const [amountPayingNow, setAmountPayingNow] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [remarks, setRemarks] = useState('');
  const [paymentInputMode, setPaymentInputMode] = useState('month-select');

  // Submission & Flow State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successToast, setSuccessToast] = useState('');
  const [generatedReceipt, setGeneratedReceipt] = useState(null);
  const [activeView, setActiveView] = useState('form');

  // ── 1. Fetch Next Receipt Number Preview ──────────────────────────────────
  const fetchReceiptNumber = useCallback(async () => {
    setFetchingReceiptNo(true);
    try {
      const data = await getNextReceiptNumber({
        academic_year: academicYear,
        date: paymentDate,
      });
      if (data?.next_receipt_no) {
        setReceiptNoPreview(data.next_receipt_no);
      } else {
        const year = paymentDate.slice(0, 4) || '2026';
        setReceiptNoPreview(`HMY-RCP-${year}-0001`);
      }
    } catch {
      const year = paymentDate.slice(0, 4) || '2026';
      setReceiptNoPreview(`HMY-RCP-${year}-0001`);
    } finally {
      setFetchingReceiptNo(false);
    }
  }, [academicYear, paymentDate]);

  useEffect(() => {
    fetchReceiptNumber();
  }, [fetchReceiptNumber]);

  // ── 2. Fetch Students when Standard or Division changes ───────────────────
  useEffect(() => {
    let isMounted = true;
    const fetchStudents = async () => {
      setLoadingStudents(true);
      try {
        const data = await getStudentsByClass({
          std,
          div_name: division,
          academic_year: academicYear,
        });
        if (isMounted) {
          setStudentList(data || []);
          if (initialStudent && initialStudent.student_id) {
            setSelectedStudentId(initialStudent.student_id);
          } else {
            const found = (data || []).some((s) => s.student_id === Number(selectedStudentId));
            if (!found) {
              setSelectedStudentId('');
              setStudentLedger(null);
              setSelectedMonths([]);
              setAmountPayingNow('');
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch students by class:', err);
        if (isMounted) setStudentList([]);
      } finally {
        if (isMounted) setLoadingStudents(false);
      }
    };

    fetchStudents();
    return () => {
      isMounted = false;
    };
  }, [std, division, academicYear, initialStudent]);

  const currentStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return studentList.find((s) => s.student_id === Number(selectedStudentId)) || null;
  }, [studentList, selectedStudentId]);

  // ── 3. Fetch Student Fee Ledger and Previous Receipts ─────────────────────
  useEffect(() => {
    if (!selectedStudentId) {
      setStudentLedger(null);
      setAlreadyPaidMonths(new Set());
      setSelectedMonths([]);
      setAmountPayingNow('');
      return;
    }

    let isMounted = true;
    const loadLedgerAndReceipts = async () => {
      setLoadingLedger(true);
      setFormError('');
      try {
        const [ledgerData, receiptsData] = await Promise.all([
          getStudentLedger(selectedStudentId, { academic_year: academicYear }),
          getStudentReceipts(selectedStudentId).catch(() => []),
        ]);

        if (!isMounted) return;

        setStudentLedger(ledgerData);

        const paidSet = new Set();
        if (Array.isArray(receiptsData)) {
          receiptsData.forEach((rcp) => {
            if (Array.isArray(rcp.months_paid)) {
              rcp.months_paid.forEach((m) => paidSet.add(m));
            }
          });
        }
        setAlreadyPaidMonths(paidSet);

        // Preselect the first unpaid/partially paid month
        const initialSlots = computeWaterfallPreview({ ledger: ledgerData, amountPaying: 0 });
        const firstPending = initialSlots.find((s) => s.remainingForSlot > 0);
        if (firstPending) {
          setSelectedMonths([firstPending.name]);
          setAmountPayingNow(firstPending.remainingForSlot > 0 ? String(firstPending.remainingForSlot) : '');
        } else {
          setSelectedMonths([]);
          setAmountPayingNow('');
        }
      } catch (err) {
        console.error('Failed to fetch student fee ledger:', err);
        if (isMounted) {
          setFormError('Failed to load student fee ledger. Please try again.');
        }
      } finally {
        if (isMounted) setLoadingLedger(false);
      }
    };

    loadLedgerAndReceipts();
    return () => {
      isMounted = false;
    };
  }, [selectedStudentId, academicYear]);

  const zeroAllocationPreview = useMemo(() => {
    if (!studentLedger) return null;
    return computeWaterfallPreview({ ledger: studentLedger, amountPaying: 0 });
  }, [studentLedger]);

  // ── 4. Contiguous Month Selection (Issue 1 Fix) ───────────────────────────
  const handleToggleMonth = (monthName) => {
    const slotIdx = FEE_SLOTS.findIndex((s) => s.name === monthName);
    if (slotIdx === -1) return;
    const slotStatus = zeroAllocationPreview?.[slotIdx];
    if (slotStatus?.status === 'PAID_PREVIOUSLY') return;

    setSelectedMonths((prev) => {
      const isCurrentlySelected = prev.includes(monthName);
      let nextSelected = [];

      if (isCurrentlySelected) {
        // Deselect this month and all later months
        nextSelected = FEE_SLOTS.slice(0, slotIdx)
          .map((s) => s.name)
          .filter((mName) => prev.includes(mName));
      } else {
        // Issue 1 Fix: Selecting a month automatically selects all preceding unpaid slots
        for (let i = 0; i <= slotIdx; i++) {
          const slot = zeroAllocationPreview?.[i];
          if (slot && slot.status !== 'PAID_PREVIOUSLY') {
            nextSelected.push(slot.name);
          }
        }
      }

      // Calculate total cost for contiguous selection
      const totalCost = nextSelected.reduce((sum, mName) => {
        const idx = FEE_SLOTS.findIndex((s) => s.name === mName);
        if (idx === -1) return sum;
        const needed = zeroAllocationPreview?.[idx]?.remainingForSlot ?? 0;
        return sum + needed;
      }, 0);

      setAmountPayingNow(totalCost > 0 ? String(Math.round(totalCost * 100) / 100) : '');
      return nextSelected;
    });
  };

  const handleSelectAllPending = () => {
    if (!zeroAllocationPreview) return;
    const pendingSlots = zeroAllocationPreview.filter((s) => s.remainingForSlot > 0);
    const pendingNames = pendingSlots.map((s) => s.name);
    setSelectedMonths(pendingNames);

    const totalCost = pendingSlots.reduce((sum, s) => sum + s.remainingForSlot, 0);
    setAmountPayingNow(totalCost > 0 ? String(Math.round(totalCost * 100) / 100) : '');
  };

  const handleClearSelectedMonths = () => {
    setSelectedMonths([]);
    setAmountPayingNow('');
  };

  const handleAmountChange = (e) => {
    const val = e.target.value;
    setAmountPayingNow(val);
    if (paymentInputMode !== 'custom') {
      setPaymentInputMode('custom');
    }
  };

  // ── 5. Live Financial Summary Calculations ────────────────────────────────
  const financialSummary = useMemo(() => {
    const totalNetFee = studentLedger ? parseFloat(studentLedger.net_payable) || 0 : 0;
    const totalPaidSoFar = studentLedger ? parseFloat(studentLedger.paid_amount) || 0 : 0;
    const currentBalance = studentLedger ? parseFloat(studentLedger.balance_amount) || 0 : 0;

    const parsedPayingNow = parseFloat(amountPayingNow);
    const amountPaying = Number.isNaN(parsedPayingNow) ? 0 : Math.max(0, parsedPayingNow);
    const remainingBalance = Math.round((currentBalance - amountPaying) * 100) / 100;

    return {
      totalNetFee,
      totalPaidSoFar,
      currentBalance,
      amountPaying,
      remainingBalance,
    };
  }, [studentLedger, amountPayingNow]);

  const waterfallPreview = useMemo(() => {
    const amountPaying = parseFloat(amountPayingNow);
    if (!studentLedger) return null;
    return computeWaterfallPreview({
      ledger: studentLedger,
      amountPaying: Number.isNaN(amountPaying) ? 0 : Math.max(0, amountPaying),
    });
  }, [studentLedger, amountPayingNow]);

  const waterfallMonthsCovered = useMemo(() => {
    if (!waterfallPreview) return [];
    const list = [];
    waterfallPreview.forEach((s) => {
      if (s.status === 'FULLY_PAID') list.push(s.name);
      else if (s.status === 'PARTIALLY_PAID') list.push(`${s.name} (Partial)`);
    });
    return list;
  }, [waterfallPreview]);

  // ── 6. Form Submission ────────────────────────────────────────────────────
  // withPrint=true → Save & Generate Receipt; false → Save only (no print dialog)
  const submitPayment = async (withPrint) => {
    setFormError('');

    if (!selectedStudentId) {
      setFormError('Please select a student to collect fee for.');
      return;
    }

    if (paymentInputMode === 'month-select' && selectedMonths.length === 0) {
      setFormError('Please select at least one fee month slot.');
      return;
    }

    const payingVal = parseFloat(amountPayingNow);
    if (Number.isNaN(payingVal) || payingVal <= 0) {
      setFormError('Amount Paying Now must be greater than ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        student_id: Number(selectedStudentId),
        payment_date: paymentDate,
        months_paid: paymentInputMode === 'custom' ? [] : selectedMonths,
        amount_paid: Math.round(payingVal * 100) / 100,
        payment_mode: paymentMode,
        remarks: remarks.trim() || null,
        academic_year: academicYear,
      };

      const res = await collectFeePayment(payload);

      const receiptData = res.receipt || res.data?.receipt || res;
      setGeneratedReceipt(receiptData);
      setSuccessToast(
        `Payment of ₹${payingVal.toLocaleString('en-IN')} collected successfully!`
      );

      if (onSuccess) {
        onSuccess(receiptData);
      }

      if (withPrint) {
        setActiveView('receipt');
        triggerReceiptPrint(receiptData);
      } else {
        onClose();
      }
    } catch (err) {
      console.error('Failed to submit fee payment:', err);
      const errMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Failed to record fee payment. Please check input values and retry.';
      setFormError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // handleSubmitPayment kept as form onSubmit → defaults to Save (no print)
  const handleSubmitPayment = (e) => {
    e.preventDefault();
    submitPayment(false);
  };

  // ── 7. Print Handler ──────────────────────────────────────────────────────
  const handlePrint = () => {
    if (generatedReceipt) {
      triggerReceiptPrint(generatedReceipt);
    }
  };

  const handleResetForAnother = () => {
    setGeneratedReceipt(null);
    setActiveView('form');
    setSelectedMonths([]);
    setAmountPayingNow('');
    setRemarks('');
    setPaymentInputMode('month-select');

    setSuccessToast('');
    fetchReceiptNumber();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-11/12 max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#044D3A] to-[#06634b] text-white flex items-center justify-between no-print">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 shadow-inner">
              <Receipt className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-bold tracking-tight">
                  Collect Fee / Add Payment
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-emerald-100 border border-white/10">
                  {academicYear}
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 font-medium mt-0.5">
                Issue official payment receipt, update fee ledgers, and clear student balances
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeView === 'receipt' && (
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-[#044D3A] text-xs font-bold hover:bg-emerald-50 transition shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success Toast Banner */}
        {successToast && (
          <div className="px-6 py-3 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between no-print animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successToast}</span>
            </div>
            <div className="flex items-center gap-3">
              {activeView === 'form' && (
                <button
                  type="button"
                  onClick={() => setActiveView('receipt')}
                  className="underline text-emerald-900 hover:text-emerald-950 font-bold cursor-pointer"
                >
                  View Receipt
                </button>
              )}
              <button
                type="button"
                onClick={() => setSuccessToast('')}
                className="text-emerald-600 hover:text-emerald-900 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Form View */}
        {activeView === 'form' && (
          <form
            onSubmit={handleSubmitPayment}
            className="p-6 space-y-6 max-h-[calc(90vh-9rem)] overflow-y-auto"
          >
            {formError && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Date & Receipt Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#044D3A]" />
                  Payment Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] transition cursor-pointer"
                  required
                />
              </div>

              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <Receipt className="w-3.5 h-3.5 text-[#044D3A]" />
                    Receipt Number (Preview)
                  </label>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Auto-Generated
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={receiptNoPreview}
                    className="w-full px-3 py-2 bg-slate-100/90 border border-slate-200 rounded-xl font-mono text-xs sm:text-sm font-bold text-slate-700 cursor-not-allowed select-all"
                  />
                  {fetchingReceiptNo && (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>
            </div>

            {/* Class & Pupil Selection */}
            <div className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4 sm:p-5 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#044D3A]" />
                Select Pupil & Academic Enrollment
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Standard <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={std}
                    onChange={(e) => setStd(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                  >
                    {STANDARDS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Division Dropdown (Includes A, B, C, D) */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Division <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Pupil (Student) <span className="text-red-500">*</span>
                    </label>
                    {loadingStudents && (
                      <Loader2 className="w-3 h-3 text-[#044D3A] animate-spin" />
                    )}
                  </div>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    disabled={loadingStudents || studentList.length === 0}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer disabled:bg-slate-100"
                    required
                  >
                    <option value="">
                      {loadingStudents
                        ? 'Loading active students...'
                        : studentList.length === 0
                          ? 'No active students found'
                          : '-- Select Pupil --'}
                    </option>
                    {studentList.map((st) => (
                      <option key={st.student_id} value={st.student_id}>
                        {st.full_name || st.name} (Roll No: {st.roll_no || 'N/A'} | GR: {st.gr_no})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Roll No (Auto-Filled)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={currentStudent?.roll_no ?? (studentLedger?.roll_no ?? '')}
                    placeholder="Auto-filled"
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-700 cursor-not-allowed"
                  />
                </div>
              </div>

              {currentStudent && (
                <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#044D3A]" />
                      {currentStudent.full_name || currentStudent.name}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      GR: {currentStudent.gr_no}
                    </span>
                    <span className="text-slate-500 font-medium">
                      Standard: <span className="font-semibold text-slate-700">{std}</span> • {division}
                    </span>
                  </div>

                  {studentLedger && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500 font-medium">Current Balance:</span>
                      <span
                        className={`font-black px-2.5 py-0.5 rounded-full ${parseFloat(studentLedger.balance_amount) <= 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                          }`}
                      >
                        ₹{(parseFloat(studentLedger.balance_amount) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Academic Fee Slots Grid */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#044D3A]" />
                    Academic Fee Slots (9 Months)
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {paymentInputMode === 'month-select'
                      ? 'Select fee months chronologically to calculate the payable amount automatically'
                      : 'Enter any custom payment amount to allocate chronologically starting from June/July'}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentInputMode('month-select');
                        setAmountPayingNow('');
                        setSelectedMonths([]);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${paymentInputMode === 'month-select'
                          ? 'bg-white text-[#044D3A] shadow-xs border border-slate-200'
                          : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                      Month Select
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentInputMode('custom');
                        setSelectedMonths([]);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${paymentInputMode === 'custom'
                          ? 'bg-white text-emerald-800 shadow-xs border border-emerald-300'
                          : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                      Custom Amount
                    </button>
                  </div>

                  {paymentInputMode === 'month-select' && selectedStudentId && !loadingLedger && (
                    <>
                      <button
                        type="button"
                        onClick={handleSelectAllPending}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#044D3A] bg-[#EAF8F4] hover:bg-[#d5f0e8] border border-[#044D3A]/20 transition cursor-pointer"
                      >
                        All Pending
                      </button>
                      {selectedMonths.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearSelectedMonths}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {paymentInputMode === 'custom' && parseFloat(amountPayingNow) > 0 && (
                <div className="p-3 bg-emerald-50/80 border border-emerald-300 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs animate-in fade-in duration-150">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="font-bold text-emerald-950">Waterfall Allocation:</span>
                    <span className="font-semibold text-emerald-800">
                      Period: <span className="font-black underline">{formatPaymentPeriod(waterfallMonthsCovered)}</span>
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-900 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                    ₹{parseFloat(amountPayingNow).toLocaleString('en-IN')} allocated chronologically
                  </div>
                </div>
              )}

              {loadingLedger ? (
                <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2 bg-slate-50 border border-slate-200 rounded-2xl">
                  <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
                  <span className="text-xs font-semibold">
                    Loading student fee ledger & payment history...
                  </span>
                </div>
              ) : !selectedStudentId ? (
                <div className="py-8 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-xs font-medium">
                  Please select a student above to view available installment slots
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {FEE_SLOTS.map(({ key, name, sub }, slotIndex) => {
                    const rate =
                      parseFloat(
                        studentLedger?.installments?.[key] ?? studentLedger?.[key]
                      ) || 0;

                    if (paymentInputMode === 'custom') {
                      const preview = waterfallPreview?.[slotIndex];
                      const status = preview?.status ?? 'UNPAID';

                      const isPrevPaid = status === 'PAID_PREVIOUSLY';
                      const isFullyCovered = status === 'FULLY_PAID';
                      const isPartiallyCovered = status === 'PARTIALLY_PAID';

                      return (
                        <div
                          key={key}
                          className={`
                            relative p-3 rounded-2xl border text-left flex items-start justify-between gap-3 transition-all
                            ${isPrevPaid
                              ? 'bg-slate-100/80 border-slate-200 opacity-70'
                              : isFullyCovered
                                ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                                : isPartiallyCovered
                                  ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400 shadow-2xs'
                                  : 'bg-white border-slate-200 opacity-60'
                            }
                          `}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-xs font-bold ${isPrevPaid
                                    ? 'text-slate-500 line-through'
                                    : isFullyCovered
                                      ? 'text-emerald-800'
                                      : isPartiallyCovered
                                        ? 'text-amber-800'
                                        : 'text-slate-400'
                                  }`}
                              >
                                {name}
                              </span>
                              {isPrevPaid && (
                                <span className="px-1.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                  Paid
                                </span>
                              )}
                              {isFullyCovered && (
                                <span className="px-1.5 rounded-md bg-emerald-500 text-white text-[10px] font-bold">
                                  ✓ Covered
                                </span>
                              )}
                              {isPartiallyCovered && (
                                <span className="px-1.5 rounded-md bg-amber-500 text-white text-[10px] font-bold animate-pulse">
                                  ~ Partial
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{sub}</p>
                            <div className="mt-1 text-xs font-extrabold text-slate-700">
                              ₹{rate.toLocaleString('en-IN')}
                            </div>
                            {isPartiallyCovered && (
                              <div className="mt-1 text-[11px] font-bold text-amber-700">
                                ₹{preview.currentPaid.toLocaleString('en-IN')} of ₹{rate.toLocaleString('en-IN')} paid
                                {preview.remainingForSlot > 0 && (
                                  <span className="text-[10px] text-amber-600 font-normal ml-1">
                                    (₹{preview.remainingForSlot.toLocaleString('en-IN')} left)
                                  </span>
                                )}
                              </div>
                            )}
                            {isFullyCovered && (
                              <div className="mt-1 text-[11px] font-bold text-emerald-700">
                                ₹{rate.toLocaleString('en-IN')} of ₹{rate.toLocaleString('en-IN')} paid
                              </div>
                            )}
                            {status === 'PARTIAL_PREVIOUS' && (
                              <div className="mt-1 text-[11px] font-semibold text-amber-800">
                                ₹{preview.previouslyPaid.toLocaleString('en-IN')} of ₹{rate.toLocaleString('en-IN')} paid previously
                              </div>
                            )}
                          </div>

                          <div
                            className={`
                              w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border transition-all mt-0.5
                              ${isPrevPaid
                                ? 'bg-emerald-100 border-emerald-300 text-emerald-600'
                                : isFullyCovered
                                  ? 'bg-emerald-500 border-emerald-600 text-white'
                                  : isPartiallyCovered
                                    ? 'bg-amber-400 border-amber-500 text-white'
                                    : 'bg-white border-slate-200'
                              }
                            `}
                          >
                            {(isPrevPaid || isFullyCovered) && <Check className="w-3 h-3 stroke-[3]" />}
                            {isPartiallyCovered && <span className="text-[9px] font-black leading-none">~</span>}
                          </div>
                        </div>
                      );
                    }

                    // Month-select clickable pill with contiguous lock
                    const slotBaseline = zeroAllocationPreview?.[slotIndex];
                    const isPaid = slotBaseline?.status === 'PAID_PREVIOUSLY';
                    const isPartialBefore = slotBaseline?.status === 'PARTIAL_PREVIOUS';
                    const isSelected = selectedMonths.includes(name);

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isPaid}
                        onClick={() => handleToggleMonth(name)}
                        className={`
                          relative p-3 rounded-2xl border text-left transition-all flex items-start justify-between gap-3
                          ${isPaid
                            ? 'bg-slate-100/80 border-slate-200 text-slate-400 cursor-not-allowed opacity-75'
                            : isSelected
                              ? 'bg-[#EAF8F4] border-[#044D3A] shadow-xs cursor-pointer ring-1 ring-[#044D3A]'
                              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/80 cursor-pointer shadow-2xs'
                          }
                        `}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-xs font-bold ${isPaid
                                  ? 'text-slate-500 line-through'
                                  : isSelected
                                    ? 'text-[#044D3A]'
                                    : 'text-slate-800'
                                }`}
                            >
                              {name}
                            </span>
                            {isPaid && (
                              <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Paid
                              </span>
                            )}
                            {isPartialBefore && (
                              <span className="px-1.5 py-0.2 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                                Partial Due
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">{sub}</p>
                          <div className="mt-1 text-xs font-extrabold text-slate-700">
                            {isPartialBefore ? (
                              <span>
                                ₹{slotBaseline.remainingForSlot.toLocaleString('en-IN')}{' '}
                                <span className="text-[10px] font-normal text-slate-400">
                                  due (of ₹{rate.toLocaleString('en-IN')})
                                </span>
                              </span>
                            ) : (
                              `₹${rate.toLocaleString('en-IN')}`
                            )}
                          </div>
                        </div>

                        <div
                          className={`
                            w-5 h-5 rounded-lg flex items-center justify-center shrink-0 border transition-all mt-0.5
                            ${isPaid
                              ? 'bg-slate-200 border-slate-300 text-slate-400'
                              : isSelected
                                ? 'bg-[#044D3A] border-[#044D3A] text-white'
                                : 'bg-white border-slate-300'
                            }
                          `}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          {isPaid && <Check className="w-3 h-3 stroke-[2]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Amount & Payment Mode Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-emerald-950">
                    Amount Paying Now <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-emerald-700">
                    Auto-Populated & Editable
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700 font-black text-sm">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="50"
                    value={amountPayingNow}
                    onChange={handleAmountChange}
                    placeholder="0.00"
                    className="w-full pl-8 pr-3.5 py-2.5 bg-white border border-emerald-300 rounded-xl text-base font-black text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-2xs"
                    required
                  />
                </div>
                <p className="text-[10px] text-emerald-700 font-medium mt-1.5">
                  {paymentInputMode === 'custom'
                    ? 'Enter any custom amount — chronologically allocated across academic slots'
                    : `${selectedMonths.length} month(s) selected: ${selectedMonths.join(', ') || 'None'}`}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Payment Mode <span className="text-red-500">*</span>
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                >
                  {PAYMENT_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1.5">
                  Counter cash, digital UPI, or cheque payment
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Remarks / Notes
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. UPI Ref / Cheque No / Sibling"
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                />
                <p className="text-[10px] text-slate-400 mt-1.5">
                  Printed on receipt for audit trail
                </p>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Live Financial Summary
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  AY {academicYear}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
                <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Total Net Fee
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-extrabold text-white">
                    ₹{financialSummary.totalNetFee.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Annual net dues</div>
                </div>

                <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Total Fees Paid
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-extrabold text-emerald-400">
                    ₹{financialSummary.totalPaidSoFar.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Prior receipts sum</div>
                </div>

                <div className="bg-slate-800/80 rounded-xl p-3 border border-slate-700/60">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Current Outstanding Balance
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-extrabold text-amber-400">
                    ₹{financialSummary.currentBalance.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Before this payment</div>
                </div>

                <div className="bg-emerald-950/70 rounded-xl p-3 border border-emerald-500/40">
                  <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                    Amount Being Paid
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-black text-emerald-200">
                    ₹{financialSummary.amountPaying.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-emerald-400/80 mt-0.5">
                    {paymentInputMode === 'custom'
                      ? 'Custom payment amount'
                      : `${selectedMonths.length} slot(s) selected`}
                  </div>
                </div>

                <div
                  className={`col-span-2 sm:col-span-1 rounded-xl p-3 border ${financialSummary.remainingBalance === 0
                      ? 'bg-emerald-900/60 border-emerald-500/60'
                      : financialSummary.remainingBalance < 0
                        ? 'bg-blue-950/60 border-blue-500/60'
                        : 'bg-red-950/60 border-red-500/60'
                    }`}
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    New Outstanding Balance
                  </div>
                  <div
                    className={`mt-1 text-sm sm:text-base font-black ${financialSummary.remainingBalance === 0
                        ? 'text-emerald-300'
                        : financialSummary.remainingBalance < 0
                          ? 'text-blue-300'
                          : 'text-red-300'
                      }`}
                  >
                    ₹{Math.abs(financialSummary.remainingBalance).toLocaleString('en-IN')}
                    {financialSummary.remainingBalance < 0 ? ' (Adv)' : ''}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {financialSummary.remainingBalance === 0
                      ? 'Cleared in Full 🎉'
                      : financialSummary.remainingBalance < 0
                        ? 'Advance payment credit'
                        : 'Post-payment pending'}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#044D3A]" />
                Transaction commits immediately and generates official receipt.
              </div>

              <div className="flex items-center gap-3">
                {/* Cancel — closes without saving */}
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>

                {/* Save — submits API, closes modal, no print dialog */}
                <button
                  type="button"
                  onClick={() => submitPayment(false)}
                  disabled={
                    submitting ||
                    !selectedStudentId ||
                    (paymentInputMode === 'month-select' && selectedMonths.length === 0) ||
                    !amountPayingNow || parseFloat(amountPayingNow) <= 0
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#044D3A] text-[#044D3A] bg-white text-xs font-bold hover:bg-[#EAF8F4] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Save
                </button>

                {/* Save & Generate Receipt — submits API then triggers window.print() */}
                <button
                  type="button"
                  onClick={() => submitPayment(true)}
                  disabled={
                    submitting ||
                    !selectedStudentId ||
                    (paymentInputMode === 'month-select' && selectedMonths.length === 0) ||
                    !amountPayingNow || parseFloat(amountPayingNow) <= 0
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#044D3A] text-white text-xs font-bold hover:bg-[#033c2d] shadow-md shadow-[#044D3A]/20 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Collecting...
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4" />
                      Save &amp; Generate Receipt
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Printable Receipt Preview */}
        {activeView === 'receipt' && generatedReceipt && (
          <div className="p-6 space-y-6 max-h-[calc(90vh-9rem)] overflow-y-auto">
            <div className="no-print bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-slate-800">
                  Receipt #{generatedReceipt.receipt_no} Generated Successfully
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetForAnother}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Collect Another Payment
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#044D3A] text-white text-xs font-bold hover:bg-[#033c2d] shadow-md shadow-[#044D3A]/20 transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Receipt
                </button>
              </div>
            </div>

            <div
              id="printable-receipt-modal"
              className="bg-white border-2 border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-slate-900 shadow-sm space-y-6 no-print"
            >
              <div className="text-center border-b-2 border-slate-800 pb-5 space-y-1">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Building2 className="w-6 h-6 text-[#044D3A]" />
                  <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#044D3A]">
                    H.M.Y. Matru English School
                  </h1>
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  Recognized by Govt. of Maharashtra (Reg No: MH/EDU/BHW-2004)
                </p>
                <p className="text-[11px] text-slate-500">
                  Old Thane Road, Bhiwandi, Maharashtra – 421302 • Ph: +91 2522 234567
                </p>
                <div className="pt-2">
                  <span className="inline-block px-4 py-1 rounded-full bg-slate-900 text-white text-xs font-black uppercase tracking-widest">
                    Fee Payment Receipt
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      Receipt No:
                    </span>
                    <div className="font-mono font-black text-slate-900 text-sm">
                      {generatedReceipt.receipt_no}
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      Student Name:
                    </span>
                    <div className="font-bold text-slate-900 text-sm">
                      {generatedReceipt.full_name}
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      Standard & Division:
                    </span>
                    <div className="font-bold text-slate-800">
                      {generatedReceipt.std} • {generatedReceipt.div_name || generatedReceipt.division}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-right">
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      Payment Date:
                    </span>
                    <div className="font-bold text-slate-900">
                      {generatedReceipt.payment_date}
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      GR No / Roll No:
                    </span>
                    <div className="font-mono font-bold text-slate-900">
                      GR: {generatedReceipt.gr_no} | Roll: {generatedReceipt.roll_no || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 uppercase text-[10px]">
                      Academic Year:
                    </span>
                    <div className="font-bold text-[#044D3A]">
                      {generatedReceipt.academic_year || academicYear}
                    </div>
                  </div>
                </div>

                <div className="col-span-2 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#044D3A]" />
                    <span className="font-bold text-slate-700 uppercase text-[10px] tracking-wider">
                      Adjusted Payment Period:
                    </span>
                    <span className="font-extrabold text-[#044D3A] text-xs sm:text-sm">
                      {generatedReceipt.payment_period || formatPaymentPeriod(generatedReceipt.months_paid)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-600 uppercase text-[10px] tracking-wider mr-2">
                      Amount Received:
                    </span>
                    <span className="font-black text-[#044D3A] text-xs sm:text-sm">
                      ₹{(parseFloat(generatedReceipt.amount_paid) || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 border-b border-slate-300 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    <tr>
                      <th className="py-2.5 px-3">Description / Installment Slots</th>
                      <th className="py-2.5 px-3 text-center">Payment Mode</th>
                      <th className="py-2.5 px-3 text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800">
                          Tuition & Academic Term Installments
                        </div>
                        <div className="text-[11px] font-semibold text-[#044D3A] mt-0.5">
                          Period: {generatedReceipt.payment_period || formatPaymentPeriod(generatedReceipt.months_paid)}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {(Array.isArray(generatedReceipt.months_paid)
                            ? generatedReceipt.months_paid
                            : []
                          ).map((m) => {
                            const isPartial = String(m).toLowerCase().includes('(partial)');
                            return (
                              <span
                                key={m}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${isPartial
                                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                                    : 'bg-[#EAF8F4] text-[#044D3A] border-[#044D3A]/20'
                                  }`}
                              >
                                {m}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">
                        {generatedReceipt.payment_mode || 'Cash'}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-slate-900 text-sm">
                        ₹{(parseFloat(generatedReceipt.amount_paid) || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                    <tr>
                      <td colSpan={2} className="py-2.5 px-3 text-right uppercase text-[11px] text-slate-600">
                        Total Amount Received:
                      </td>
                      <td className="py-2.5 px-3 text-right text-base font-black text-[#044D3A]">
                        ₹{(parseFloat(generatedReceipt.amount_paid) || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
                  Amount in Words:
                </span>
                <p className="font-bold text-slate-800 italic">
                  {convertNumberToWords(generatedReceipt.amount_paid)}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-100/80 border border-slate-200 rounded-xl text-center text-xs">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                    Previous Balance
                  </div>
                  <div className="font-bold text-slate-800 mt-0.5">
                    ₹{(parseFloat(generatedReceipt.previous_balance) || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">
                    Total Amount Received
                  </div>
                  <div className="font-black text-emerald-700 mt-0.5">
                    ₹{(parseFloat(generatedReceipt.amount_paid) || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">
                    Remaining Ledger Balance
                  </div>
                  <div className="font-black text-slate-900 mt-0.5">
                    ₹{(parseFloat(generatedReceipt.remaining_balance) || 0).toLocaleString('en-IN')}
                    {parseFloat(generatedReceipt.remaining_balance) < 0 ? ' (Adv)' : ''}
                  </div>
                </div>
              </div>

              {generatedReceipt.remarks && (
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-slate-700">Remarks: </span>
                  {generatedReceipt.remarks}
                </div>
              )}

              <div className="pt-8 grid grid-cols-2 gap-8 items-end text-center text-xs">
                <div>
                  <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
                    Parent / Guardian Signature
                  </div>
                </div>
                <div>
                  <div className="w-20 h-20 mx-auto mb-1 border-2 border-dashed border-[#044D3A]/40 rounded-full flex items-center justify-center text-[9px] font-bold text-[#044D3A]/60 uppercase tracking-widest rotate-[-12deg]">
                    Official Seal
                  </div>
                  <div className="border-t border-slate-400 pt-1.5 font-bold text-slate-700">
                    Cashier / Authorized Signatory
                  </div>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-200">
                This is a computer-generated fee receipt issued by H.M.Y. Matru English School ERP System.
              </div>
            </div>

            <div className="no-print pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Close & Return
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#044D3A] text-white text-xs font-bold hover:bg-[#033c2d] shadow-md shadow-[#044D3A]/20 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}