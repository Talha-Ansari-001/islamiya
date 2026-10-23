/**
 * Printable Fee Receipt Component
 * Formatted exactly according to school receipt printer specifications.
 */
export default function FeeReceiptPrint({ receipt }) {
  if (!receipt) return null;

  // Format Date DD-MM-YYYY if valid
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const formattedDate = formatDate(receipt.payment_date);

  // Extract or compute breakdown of fees paid per month
  // Check slot_allocations first, then fallback to months_paid or individual breakdown
  let breakdown = [];
  if (Array.isArray(receipt.slot_allocations) && receipt.slot_allocations.length > 0) {
    breakdown = receipt.slot_allocations
      .filter((s) => (s.allocatedInThisPayment ?? s.allocatedNow ?? 0) > 0)
      .map((s) => ({
        month: s.name || s.month || 'Month',
        amount: parseFloat(s.allocatedInThisPayment ?? s.allocatedNow) || 0,
      }));
  } else if (Array.isArray(receipt.months_paid) && receipt.months_paid.length > 0) {
    const totalPaid = parseFloat(receipt.amount_paid) || 0;
    const splitAmount = Math.round((totalPaid / receipt.months_paid.length) * 100) / 100;
    breakdown = receipt.months_paid.map((m) => ({
      month: String(m),
      amount: splitAmount,
    }));
  }

  const feesPaid = (parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN');
  const balance = (parseFloat(receipt.remaining_balance ?? receipt.balance_amount) || 0).toLocaleString('en-IN');

  return (
    <div id="fee-receipt-slip" className="font-mono text-black p-4 max-w-md mx-auto">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #fee-receipt-slip, #fee-receipt-slip * {
            visibility: visible !important;
          }
          #fee-receipt-slip {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 80mm !important;
            margin: 0 auto !important;
            padding: 10px !important;
            font-size: 12px !important;
            line-height: 1.4 !important;
            color: #000 !important;
            background: #fff !important;
          }
          @page {
            margin: 5mm;
            size: auto;
          }
        }
      `}</style>

      {/* Header: ONLY H.M.Y. MATRU ENGLISH SCHOOL */}
      <div className="text-center font-bold text-sm tracking-wide mb-2 uppercase">
        H.M.Y. MATRU ENGLISH SCHOOL
      </div>
      <div className="border-b border-dashed border-black mb-2" />

      {/* Meta Information */}
      <div className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span>Date: {formattedDate}</span>
          <span>Receipt No: {receipt.receipt_no}</span>
        </div>
        <div className="flex justify-between">
          <span>Std: {receipt.std}</span>
          <span>Division: {receipt.div_name || receipt.division}</span>
        </div>
        <div>Student Name: {receipt.full_name || receipt.student_name}</div>
        <div>GR No: {receipt.gr_no}</div>
      </div>

      <div className="border-b border-dashed border-black my-2" />

      {/* Breakdown of Fees Paid */}
      <div className="text-xs space-y-1">
        <div className="font-bold">Breakdown of Fees Paid:</div>
        {breakdown.length > 0 ? (
          breakdown.map((item, idx) => (
            <div key={idx} className="flex justify-between pl-2">
              <span>- {item.month}:</span>
              <span>₹{item.amount.toLocaleString('en-IN')}</span>
            </div>
          ))
        ) : (
          <div className="flex justify-between pl-2">
            <span>- Fee Payment:</span>
            <span>₹{feesPaid}</span>
          </div>
        )}
      </div>

      <div className="border-b border-dashed border-black my-2" />

      {/* Totals & Balance */}
      <div className="space-y-1 text-xs font-bold">
        <div className="flex justify-between">
          <span>Fees Paid:</span>
          <span>₹{feesPaid}</span>
        </div>
        <div className="flex justify-between">
          <span>Balance:</span>
          <span>₹{balance}</span>
        </div>
      </div>
      <div className="border-b border-dashed border-black mt-2" />
    </div>
  );
}
