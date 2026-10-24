/**
 * Printable Fee Receipt Component (A5)
 * Same layout as the re-print receipt in FeeCollectionsHistory.jsx
 *
 * Usage: render <FeeReceiptPrint receipt={receipt} /> and call window.print().
 * Only #fee-receipt-slip is visible when printing.
 */
export default function FeeReceiptPrint({ receipt }) {
  if (!receipt) return null;

  const toNumber = (v) => parseFloat(v) || 0;
  const inr = (v) => `₹${toNumber(v).toLocaleString('en-IN')}`;

  const amountPaid = toNumber(receipt.amount_paid);
  const remaining = toNumber(receipt.remaining_balance ?? receipt.balance_amount);
  // Use the stored previous balance, otherwise derive it from paid + remaining
  const previous =
    receipt.previous_balance !== undefined && receipt.previous_balance !== null
      ? toNumber(receipt.previous_balance)
      : amountPaid + remaining;

  // Cleared months: prefer per-month allocations, fall back to months_paid
  let months = [];
  if (Array.isArray(receipt.slot_allocations) && receipt.slot_allocations.length > 0) {
    months = receipt.slot_allocations
      .filter((s) => toNumber(s.allocatedInThisPayment ?? s.allocatedNow) > 0)
      .map((s) => ({
        label: s.name || s.month || 'Month',
        amount: toNumber(s.allocatedInThisPayment ?? s.allocatedNow),
      }));
  } else if (Array.isArray(receipt.months_paid)) {
    months = receipt.months_paid.map((m) => ({ label: String(m), amount: null }));
  }
  const showMonthAmounts = months.length > 1 && months.every((m) => m.amount !== null);

  const isVoided = receipt.status === 'VOIDED';

  return (
    <div id="fee-receipt-slip">
      <style>{`
        #fee-receipt-slip {
          position: relative;
          box-sizing: border-box;
          width: 148mm;
          max-width: 100%;
          margin: 0 auto;
          padding: 10px;
          background: #fff;
          color: #0f172a;
          font-family: system-ui, -apple-system, sans-serif;
        }
        #fee-receipt-slip .fr-header { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; }
        #fee-receipt-slip .fr-title { font-size: 18px; font-weight: 900; letter-spacing: 1px; color: #044D3A; margin: 0; text-transform: uppercase; }
        #fee-receipt-slip .fr-sub { font-size: 11px; font-weight: 600; color: #475569; margin-top: 2px; }
        #fee-receipt-slip .fr-tag { display: inline-block; background: #0f172a; color: #fff; padding: 2px 12px; border-radius: 999px; font-size: 10px; font-weight: 800; text-transform: uppercase; margin-top: 6px; }
        #fee-receipt-slip .fr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11px; margin-bottom: 12px; }
        #fee-receipt-slip .fr-field { font-size: 10px; color: #64748b; font-weight: bold; text-transform: uppercase; }
        #fee-receipt-slip .fr-field.gap { margin-top: 6px; }
        #fee-receipt-slip .fr-val { font-size: 12px; font-weight: bold; color: #0f172a; }
        #fee-receipt-slip .fr-mono { font-family: monospace; }
        #fee-receipt-slip .fr-right { text-align: right; }
        #fee-receipt-slip .fr-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; }
        #fee-receipt-slip .fr-table th { background: #f1f5f9; text-align: left; padding: 6px 8px; border-bottom: 1px solid #cbd5e1; font-size: 10px; text-transform: uppercase; }
        #fee-receipt-slip .fr-table td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
        #fee-receipt-slip .fr-badge { display: inline-block; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; margin-right: 4px; margin-bottom: 4px; }
        #fee-receipt-slip .fr-summary { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; text-align: center; background: #f1f5f9; padding: 8px; border-radius: 6px; font-size: 11px; margin-bottom: 20px; }
        #fee-receipt-slip .fr-paid { color: #15803d; }
        #fee-receipt-slip .fr-footer { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; text-align: center; margin-top: 30px; font-size: 11px; }
        #fee-receipt-slip .fr-sig { border-top: 1px solid #94a3b8; padding-top: 4px; font-weight: bold; }
        #fee-receipt-slip .fr-void { position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); font-size: 64px; font-weight: 900; letter-spacing: 6px; color: rgba(220, 38, 38, 0.18); border: 6px solid rgba(220, 38, 38, 0.18); padding: 4px 24px; pointer-events: none; }

        @media print {
          @page { size: A5 portrait; margin: 10mm; }
          body * { visibility: hidden !important; }
          #fee-receipt-slip, #fee-receipt-slip * { visibility: visible !important; }
          #fee-receipt-slip {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
          }
          #fee-receipt-slip * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      {isVoided && <div className="fr-void">VOID</div>}

      <div className="fr-header">
        <h1 className="fr-title">H.M.Y. Matru English School</h1>
        <div className="fr-sub">Fee Collection &amp; Sales Audit Log</div>
        <div className="fr-tag">Fee Payment Receipt</div>
      </div>

      <div className="fr-grid">
        <div>
          <div className="fr-field">Receipt No:</div>
          <div className="fr-val fr-mono">{receipt.receipt_no}</div>
          <div className="fr-field gap">Student Name:</div>
          <div className="fr-val">{receipt.full_name || receipt.student_name}</div>
          <div className="fr-field gap">Standard &amp; Division:</div>
          <div className="fr-val">
            {receipt.std} • {receipt.div_name || receipt.division}
          </div>
        </div>
        <div className="fr-right">
          <div className="fr-field">Payment Date:</div>
          <div className="fr-val">{receipt.payment_date}</div>
          <div className="fr-field gap">GR No / Roll No:</div>
          <div className="fr-val">
            GR: {receipt.gr_no} | Roll: {receipt.roll_no || 'N/A'}
          </div>
        </div>
      </div>

      <table className="fr-table">
        <thead>
          <tr>
            <th>Description / Cleared Months</th>
            <th style={{ textAlign: 'center' }}>Mode</th>
            <th style={{ textAlign: 'right' }}>Amount Paid</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div style={{ fontWeight: 'bold' }}>Tuition &amp; Term Fees</div>
              <div style={{ marginTop: 4 }}>
                {months.map((m, i) => (
                  <span key={i} className="fr-badge">
                    {showMonthAmounts ? `${m.label} – ${inr(m.amount)}` : m.label}
                  </span>
                ))}
              </div>
            </td>
            <td style={{ textAlign: 'center', fontWeight: 'bold' }}>
              {receipt.payment_mode || 'Cash'}
            </td>
            <td style={{ textAlign: 'right', fontWeight: 'bold', fontSize: 13 }}>
              {inr(amountPaid)}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="fr-summary">
        <div>
          <div className="fr-field">Previous Balance</div>
          <div style={{ fontWeight: 'bold' }}>{inr(previous)}</div>
        </div>
        <div>
          <div className="fr-field fr-paid">Amount Paid</div>
          <div className="fr-paid" style={{ fontWeight: 'bold' }}>{inr(amountPaid)}</div>
        </div>
        <div>
          <div className="fr-field">Remaining Balance</div>
          <div style={{ fontWeight: 'bold' }}>{inr(remaining)}</div>
        </div>
      </div>

      <div className="fr-footer">
        <div className="fr-sig">Parent / Guardian Signature</div>
        <div className="fr-sig">Authorized Signatory</div>
      </div>
    </div>
  );
}