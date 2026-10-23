import { Building2, Calendar, Printer } from 'lucide-react';

/**
 * Utility: Convert Indian Rupee numbers to words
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

export default function FeeReceipt({
  receipt,
  academicYear = '2026-2027',
  onPrint,
}) {
  if (!receipt) return null;

  // Render paid months with their updated base amounts (including merged fine) without separate fine line items
  const coveredAllocations = Array.isArray(receipt.slot_allocations)
    ? receipt.slot_allocations.filter((s) => s.allocatedInThisPayment > 0 || s.allocatedNow > 0)
    : [];

  return (
    <div
      id="printable-receipt-modal"
      className="bg-white border-2 border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-slate-900 shadow-sm space-y-6"
    >
      {/* School Header */}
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

      {/* Pupil & Receipt Details */}
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div className="space-y-1.5">
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              Receipt No:
            </span>
            <div className="font-mono font-black text-slate-900 text-sm">
              {receipt.receipt_no}
            </div>
          </div>
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              Student Name:
            </span>
            <div className="font-bold text-slate-900 text-sm">
              {receipt.full_name}
            </div>
          </div>
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              Standard & Division:
            </span>
            <div className="font-bold text-slate-800">
              {receipt.std} • {receipt.div_name || receipt.division}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 text-right">
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              Payment Date:
            </span>
            <div className="font-bold text-slate-900">
              {receipt.payment_date}
            </div>
          </div>
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              GR No / Roll No:
            </span>
            <div className="font-mono font-bold text-slate-900">
              GR: {receipt.gr_no} | Roll: {receipt.roll_no || 'N/A'}
            </div>
          </div>
          <div>
            <span className="font-semibold text-slate-500 uppercase text-[10px]">
              Academic Year:
            </span>
            <div className="font-bold text-[#044D3A]">
              {receipt.academic_year || academicYear}
            </div>
          </div>
        </div>

        {/* Adjusted Payment Period Banner */}
        <div className="col-span-2 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#044D3A]" />
            <span className="font-bold text-slate-700 uppercase text-[10px] tracking-wider">
              Adjusted Payment Period:
            </span>
            <span className="font-extrabold text-[#044D3A] text-xs sm:text-sm">
              {receipt.payment_period || formatPaymentPeriod(receipt.months_paid)}
            </span>
          </div>
          <div className="text-right">
            <span className="font-bold text-slate-600 uppercase text-[10px] tracking-wider mr-2">
              Amount Received:
            </span>
            <span className="font-black text-[#044D3A] text-xs sm:text-sm">
              ₹{(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Itemized Table: Paid Months with their updated base amounts (including merged fine) */}
      <div className="border border-slate-300 rounded-xl overflow-hidden text-xs">
        <table className="w-full text-left">
          <thead className="bg-slate-100 border-b border-slate-300 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <tr>
              <th className="py-2.5 px-3">Month / Fee Description</th>
              <th className="py-2.5 px-3 text-right">Applicable Base Rate</th>
              <th className="py-2.5 px-3 text-right">Amount Settled</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {coveredAllocations.length > 0 ? (
              coveredAllocations.map((alloc) => {
                const allocated = parseFloat(alloc.allocatedInThisPayment ?? alloc.allocatedNow) || 0;
                const totalCost = parseFloat(alloc.totalCost ?? alloc.rate) || allocated;
                return (
                  <tr key={alloc.key || alloc.name}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-800">
                        {alloc.name} Fee
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {alloc.status === 'FULLY_PAID' ? 'Fully Settled' : 'Partial Settlement'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-700">
                      ₹{totalCost.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#044D3A]">
                      ₹{allocated.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td className="py-3 px-3">
                  <div className="font-bold text-slate-800">
                    Tuition & Academic Term Installments
                  </div>
                  <div className="text-[11px] font-semibold text-[#044D3A] mt-0.5">
                    Period: {receipt.payment_period || formatPaymentPeriod(receipt.months_paid)}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {(Array.isArray(receipt.months_paid) ? receipt.months_paid : []).map((m) => {
                      const isPartial = String(m).toLowerCase().includes('(partial)');
                      return (
                        <span
                          key={m}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            isPartial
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
                <td className="py-3 px-3 text-right font-medium text-slate-600">
                  {receipt.payment_mode || 'Cash'}
                </td>
                <td className="py-3 px-3 text-right font-black text-slate-900 text-sm">
                  ₹{(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold">
            <tr>
              <td colSpan={2} className="py-2.5 px-3 text-right uppercase text-[11px] text-slate-600">
                Total Amount Received:
              </td>
              <td className="py-2.5 px-3 text-right text-base font-black text-[#044D3A]">
                ₹{(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Amount in words */}
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
        <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
          Amount in Words:
        </span>
        <p className="font-bold text-slate-800 italic">
          {convertNumberToWords(receipt.amount_paid)}
        </p>
      </div>

      {/* Balance Summary Box */}
      <div className="grid grid-cols-3 gap-3 p-3 bg-slate-100/80 border border-slate-200 rounded-xl text-center text-xs">
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase">
            Previous Balance
          </div>
          <div className="font-bold text-slate-800 mt-0.5">
            ₹{(parseFloat(receipt.previous_balance) || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-emerald-800 uppercase">
            Total Amount Received
          </div>
          <div className="font-black text-emerald-700 mt-0.5">
            ₹{(parseFloat(receipt.amount_paid) || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-slate-500 uppercase">
            Remaining Ledger Balance
          </div>
          <div className="font-black text-slate-900 mt-0.5">
            ₹{(parseFloat(receipt.remaining_balance) || 0).toLocaleString('en-IN')}
            {parseFloat(receipt.remaining_balance) < 0 ? ' (Adv)' : ''}
          </div>
        </div>
      </div>

      {receipt.remarks && (
        <div className="text-xs text-slate-600">
          <span className="font-semibold text-slate-500">Remarks:</span> {receipt.remarks}
        </div>
      )}

      {/* Signatures */}
      <div className="pt-8 flex items-center justify-between text-xs font-semibold text-slate-600 border-t border-slate-200">
        <div>
          <div className="w-32 border-b border-slate-400 mb-1" />
          <span>Parent / Payer Signature</span>
        </div>
        <div className="text-right">
          <div className="w-36 border-b border-slate-400 mb-1 ml-auto" />
          <span>Accounts Officer / Authorized Signatory</span>
        </div>
      </div>
    </div>
  );
}
