import { useMemo } from 'react';
import { CheckCircle2, Clock, AlertCircle, Sparkles } from 'lucide-react';

export const MONTH_DEFINITIONS = [
  { key: 'june', name: 'June', sub: 'M1' },
  { key: 'july', name: 'July', sub: 'M2' },
  { key: 'august', name: 'August', sub: 'M3' },
  { key: 'september', name: 'September', sub: 'M4' },
  { key: 'october', name: 'October', sub: 'M5' },
  { key: 'november', name: 'November', sub: 'M6' },
  { key: 'december', name: 'December', sub: 'M7' },
  { key: 'january', name: 'January', sub: 'M8' },
  { key: 'february', name: 'February', sub: 'M9' },
  { key: 'march', name: 'March', sub: 'M10' },
  { key: 'april', name: 'April', sub: 'M11' },
  { key: 'may', name: 'May', sub: 'M12' },
];

/**
 * Calculates per-month status: Base Fee, Paid Amount, Balance, and Status ('Paid', 'Partial', 'Overdue')
 * Waterfall settles available credit (paid_amount + compensation) across the 12 months in order.
 */
export function calculate12MonthLedgerStatuses(ledger) {
  if (!ledger) return [];

  const paidAmount = parseFloat(ledger.paid_amount) || 0;
  const compensation = parseFloat(ledger.compensation) || 0;
  let availableCredit = Math.max(0, paidAmount + compensation);

  let fineFlags = {};
  if (ledger.fine_flags) {
    try {
      fineFlags = typeof ledger.fine_flags === 'string'
        ? JSON.parse(ledger.fine_flags)
        : ledger.fine_flags;
    } catch (_) {
      fineFlags = {};
    }
  }

  // Determine current academic month position to flag Overdue
  const now = new Date();
  const currentDay = now.getDate();
  const currentCalMonth = now.getMonth(); // 0 = Jan, 5 = June
  const currentAcademicIdx = (currentCalMonth + 7) % 12; // June = 0, May = 11

  return MONTH_DEFINITIONS.map((mDef, idx) => {
    const baseFee = parseFloat(ledger.months?.[mDef.key] ?? ledger[mDef.key]) || 0;

    const paidForMonth = Math.min(baseFee, Math.max(0, availableCredit));
    availableCredit = Math.max(0, Math.round((availableCredit - baseFee) * 100) / 100);

    const balance = Math.max(0, Math.round((baseFee - paidForMonth) * 100) / 100);
    const hasFine = Boolean(fineFlags[mDef.key]);

    // Check if month is overdue
    const isPastDue = idx < currentAcademicIdx || (idx === currentAcademicIdx && currentDay >= 15);

    let status = 'Overdue';
    if (balance <= 0 && baseFee > 0) {
      status = 'Paid';
    } else if (paidForMonth > 0 && balance > 0) {
      status = 'Partial';
    } else if (!isPastDue && balance > 0) {
      status = 'Pending';
    } else {
      status = 'Overdue';
    }

    return {
      key: mDef.key,
      name: mDef.name,
      sub: mDef.sub,
      index: idx,
      baseFee,
      paidAmount: paidForMonth,
      balance,
      status,
      hasFine,
    };
  });
}

export default function StudentFeeLedger({
  ledger,
  selectedMonths = [],
  onToggleMonth,
  selectable = true,
}) {
  const monthStatuses = useMemo(() => {
    return calculate12MonthLedgerStatuses(ledger);
  }, [ledger]);

  if (!ledger) {
    return (
      <div className="py-8 text-center text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-xs font-medium">
        Select a student to display the 12-month fee ledger
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-700 uppercase tracking-wider">
          12-Month Academic Fee Ledger (June – May)
        </span>
        <span className="text-[11px] text-slate-500">
          Click any card to select/deselect specific month for payment
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {monthStatuses.map((m) => {
          const isSelected = selectedMonths.includes(m.name);
          const isPaid = m.status === 'Paid';
          const isPartial = m.status === 'Partial';
          const isOverdue = m.status === 'Overdue';

          return (
            <div
              key={m.key}
              onClick={() => {
                if (selectable && !isPaid && onToggleMonth) {
                  onToggleMonth(m.name);
                }
              }}
              className={`
                relative p-3.5 rounded-2xl border text-left flex flex-col justify-between transition-all
                ${selectable && !isPaid ? 'cursor-pointer hover:shadow-xs' : ''}
                ${
                  isPaid
                    ? 'bg-slate-50/80 border-slate-200 opacity-75'
                    : isSelected
                    ? 'bg-[#EAF8F4] border-[#044D3A] ring-2 ring-[#044D3A]/30 shadow-xs'
                    : isOverdue
                    ? 'bg-red-50/40 border-red-200 hover:border-red-300'
                    : isPartial
                    ? 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }
              `}
            >
              {/* Header: Month name & Status Badge */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-800">{m.name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({m.sub})</span>
                  </div>
                  {m.hasFine && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700 bg-amber-100/80 px-1.5 py-0.2 rounded mt-0.5">
                      <Sparkles className="w-2.5 h-2.5" /> Late fee included
                    </span>
                  )}
                </div>

                {isPaid ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Paid
                  </span>
                ) : isPartial ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    <Clock className="w-3 h-3 text-amber-600" />
                    Partial
                  </span>
                ) : isOverdue ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                    <AlertCircle className="w-3 h-3 text-red-600" />
                    Overdue
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    Pending
                  </span>
                )}
              </div>

              {/* Fee Breakdown */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-3 gap-1.5 text-center">
                <div>
                  <span className="block text-[9px] font-semibold uppercase text-slate-400">
                    Base Fee
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    ₹{m.baseFee.toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-semibold uppercase text-emerald-700">
                    Paid
                  </span>
                  <span className="text-xs font-bold text-emerald-800">
                    ₹{m.paidAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-semibold uppercase text-red-600">
                    Balance
                  </span>
                  <span className={`text-xs font-extrabold ${m.balance > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                    ₹{m.balance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Selection Checkbox indicator */}
              {selectable && !isPaid && (
                <div className="mt-2.5 pt-2 border-t border-slate-100/80 flex items-center justify-between text-[11px]">
                  <span className={isSelected ? 'font-bold text-[#044D3A]' : 'text-slate-500'}>
                    {isSelected ? '✓ Selected for Payment' : 'Click to select'}
                  </span>
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-[#044D3A] border-[#044D3A] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <span className="text-[10px] font-black">✓</span>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
