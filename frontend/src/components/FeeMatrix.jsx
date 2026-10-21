import { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Edit,
  Save,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { updateFeeStructure } from '../api';

export const MONTH_HEADERS = [
  { key: 'june', label: 'JUNE', sub: 'M1' },
  { key: 'july', label: 'JULY', sub: 'M2' },
  { key: 'august', label: 'AUG', sub: 'M3' },
  { key: 'september', label: 'SEPT', sub: 'M4' },
  { key: 'october', label: 'OCT', sub: 'M5' },
  { key: 'november', label: 'NOV', sub: 'M6' },
  { key: 'december', label: 'DEC', sub: 'M7' },
  { key: 'january', label: 'JAN', sub: 'M8' },
  { key: 'february', label: 'FEB', sub: 'M9' },
  { key: 'march', label: 'MAR', sub: 'M10' },
  { key: 'april', label: 'APR', sub: 'M11' },
  { key: 'may', label: 'MAY', sub: 'M12' },
];

export default function FeeMatrix({
  structures = [],
  loading = false,
  onRefresh,
}) {
  const [editingStructureId, setEditingStructureId] = useState(null);
  const [editedMatrixRow, setEditedMatrixRow] = useState({});
  const [savingStructure, setSavingStructure] = useState(false);
  const [notification, setNotification] = useState(null);

  const handleStartEditStructure = (struct) => {
    setEditingStructureId(struct.id);
    const rowValues = { ...struct };
    MONTH_HEADERS.forEach(({ key }) => {
      rowValues[key] = parseFloat(struct[key]) || 0;
    });
    setEditedMatrixRow(rowValues);
  };

  const handleCancelEditStructure = () => {
    setEditingStructureId(null);
    setEditedMatrixRow({});
  };

  const handleMatrixCellChange = (key, val) => {
    const num = parseFloat(val);
    const cleanNum = Number.isNaN(num) ? 0 : Math.max(0, num);

    setEditedMatrixRow((prev) => {
      const updated = { ...prev, [key]: val === '' ? '' : cleanNum };
      const total = MONTH_HEADERS.reduce((sum, { key: k }) => {
        const itemVal = k === key ? cleanNum : parseFloat(updated[k]) || 0;
        return sum + itemVal;
      }, 0);
      updated.total_base_fee = Math.round(total * 100) / 100;
      return updated;
    });
  };

  const handleSaveStructure = async (structureId) => {
    setSavingStructure(true);
    try {
      const payload = {};
      MONTH_HEADERS.forEach(({ key }) => {
        payload[key] = parseFloat(editedMatrixRow[key]) || 0;
      });

      await updateFeeStructure(structureId, payload);
      setEditingStructureId(null);
      setEditedMatrixRow({});
      setNotification('Class 12-month fee structure updated successfully.');
      setTimeout(() => setNotification(null), 3500);
      if (onRefresh) await onRefresh();
    } catch (err) {
      console.error('Failed to save structure:', err);
      alert('Failed to save fee structure. Please verify amounts.');
    } finally {
      setSavingStructure(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden space-y-4 p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#044D3A]" />
            Class Default Fee Matrix (12 Individual Months: June – May)
          </h3>
          <p className="text-xs text-slate-500">
            Standard 12 distinct monthly inputs. Base monthly fees are automatically assigned when enrolling or initializing student fee schedules.
          </p>
        </div>

        {notification && (
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{notification}</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-slate-500 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#044D3A]" />
          <span className="text-xs font-semibold">Loading 12-month fee matrix...</span>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-3.5 sticky left-0 bg-slate-50 z-10">Standard</th>
                {MONTH_HEADERS.map(({ key, label, sub }) => (
                  <th key={key} className="py-3 px-2 text-right whitespace-nowrap">
                    <div>{label}</div>
                    <div className="text-[9px] text-slate-400 font-normal lowercase">{sub}</div>
                  </th>
                ))}
                <th className="py-3 px-3.5 text-right font-extrabold text-slate-800 whitespace-nowrap">
                  Total Base Fee
                </th>
                <th className="py-3 px-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {structures.map((struct) => {
                const isEditing = editingStructureId === struct.id;

                return (
                  <tr
                    key={struct.id}
                    className={
                      isEditing
                        ? 'bg-emerald-50/50'
                        : 'hover:bg-slate-50/60 transition-colors'
                    }
                  >
                    {/* Standard Name */}
                    <td className="py-3 px-3.5 font-bold text-slate-800 whitespace-nowrap sticky left-0 bg-white group-hover:bg-slate-50 z-10">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                        {struct.std}
                      </span>
                    </td>

                    {/* 12 Individual Monthly Inputs / Text */}
                    {MONTH_HEADERS.map(({ key }) => (
                      <td key={key} className="py-2.5 px-2 text-right whitespace-nowrap">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={editedMatrixRow[key] ?? ''}
                            onChange={(e) => handleMatrixCellChange(key, e.target.value)}
                            className="w-16 px-1.5 py-1 text-right text-xs font-bold text-slate-800 bg-white border border-[#044D3A] rounded focus:outline-none focus:ring-1 focus:ring-[#044D3A]"
                          />
                        ) : (
                          <span className="font-medium text-slate-700">
                            ₹{(parseFloat(struct[key]) || 0).toLocaleString('en-IN')}
                          </span>
                        )}
                      </td>
                    ))}

                    {/* Total Base Fee */}
                    <td className="py-3 px-3.5 text-right font-black text-slate-900 whitespace-nowrap">
                      ₹
                      {(isEditing
                        ? editedMatrixRow.total_base_fee || 0
                        : parseFloat(struct.total_base_fee) || 0
                      ).toLocaleString('en-IN')}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingStructure}
                            onClick={() => handleSaveStructure(struct.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold text-white bg-[#044D3A] hover:bg-[#033c2d] transition shadow-xs cursor-pointer"
                          >
                            {savingStructure ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Save className="w-3 h-3" />
                            )}
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={savingStructure}
                            onClick={handleCancelEditStructure}
                            className="px-2 py-1 rounded-md text-[11px] font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEditStructure(struct)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-700 hover:text-[#044D3A] hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
                        >
                          <Edit className="w-3 h-3" />
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
