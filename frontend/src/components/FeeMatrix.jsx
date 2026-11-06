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
  { key: 'june', label: 'June', sub: 'M1' },
  { key: 'july', label: 'July', sub: 'M2' },
  { key: 'august', label: 'Aug', sub: 'M3' },
  { key: 'september', label: 'Sep', sub: 'M4' },
  { key: 'october', label: 'Oct', sub: 'M5' },
  { key: 'november', label: 'Nov', sub: 'M6' },
  { key: 'december', label: 'Dec', sub: 'M7' },
  { key: 'january', label: 'Jan', sub: 'M8' },
  { key: 'february', label: 'Feb', sub: 'M9' },
  { key: 'march', label: 'Mar', sub: 'M10' },
  { key: 'april', label: 'Apr', sub: 'M11' },
  { key: 'may', label: 'May', sub: 'M12' },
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
      setNotification('Class fee structure updated');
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
    <div className="bg-white border border-[#E2E8F0] rounded-lg shadow-sm overflow-hidden space-y-4 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A] flex items-center gap-2">
            <FileSpreadsheet className="w-3 h-3 text-[#044D3A]" />
            Class Default Fee Matrix (12 Individual Months: June – May)
          </h3>
          <p className="text-[10px] text-[#475569]">
            Standard 12 distinct monthly inputs. Base monthly fees are automatically assigned when enrolling or initializing student fee schedules.
          </p>
        </div>

        {notification && (
          <div className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#044D3A]/20 text-[#044D3A] text-[10px] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
            <span>{notification}</span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-10 flex items-center justify-center text-[#475569] gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#044D3A]" />
          <span className="text-[10px] font-medium">Loading 12-month fee matrix...</span>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
          <table className="w-full text-left text-[10px] border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-medium uppercase tracking-tight text-[#475569]">
                <th className="py-3 px-3 sticky left-0 bg-white z-10">Standard</th>
                {MONTH_HEADERS.map(({ key, label, sub }) => (
                  <th key={key} className="py-3 px-2 text-right whitespace-nowrap">
                    <div>{label}</div>
                    <div className="text-[9px] text-[#475569] font-normal lowercase">{sub}</div>
                  </th>
                ))}
                <th className="py-3 px-3 text-right font-semibold text-[#0F172A] whitespace-nowrap">
                  Total Base Fee
                </th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {structures.map((struct) => {
                const isEditing = editingStructureId === struct.id;

                return (
                  <tr
                    key={struct.id}
                    className={
                      isEditing
                        ? 'bg-[#ECFDF5]/50'
                        : 'hover:bg-[#F8FAFC]/50 transition-colors'
                    }
                  >
                    <td className="py-3 px-3 font-medium text-[#0F172A] whitespace-nowrap sticky left-0 bg-white group-hover:bg-[#F8FAFC] z-10">
                      <span className="px-2.5 py-1 rounded-md bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0]">
                        {struct.std}
                      </span>
                    </td>

                    {MONTH_HEADERS.map(({ key }) => (
                      <td key={key} className="py-2.5 px-2 text-right whitespace-nowrap">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="50"
                            value={editedMatrixRow[key] ?? ''}
                            onChange={(e) => handleMatrixCellChange(key, e.target.value)}
                            className="w-16 px-1.5 py-1 text-right text-[10px] font-medium text-[#0F172A] bg-white border border-[#044D3A] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#044D3A]"
                          />
                        ) : (
                          <span className="font-medium text-[#475569]">
                            ₹{(parseFloat(struct[key]) || 0).toLocaleString('en-IN')}
                          </span>
                        )}
                      </td>
                    ))}

                    <td className="py-3 px-3 text-right font-semibold text-[#0F172A] whitespace-nowrap">
                      ₹
                      {(isEditing
                        ? editedMatrixRow.total_base_fee || 0
                        : parseFloat(struct.total_base_fee) || 0
                      ).toLocaleString('en-IN')}
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={savingStructure}
                            onClick={() => handleSaveStructure(struct.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium text-white bg-[#044D3A] hover:bg-[#033c2d] transition-colors shadow-sm cursor-pointer"
                          >
                            {savingStructure ? (
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            ) : (
                              <Save className="w-2.5 h-2.5" />
                            )}
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={savingStructure}
                            onClick={handleCancelEditStructure}
                            className="px-2 py-1 rounded-lg text-[10px] font-medium text-[#475569] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEditStructure(struct)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium text-[#475569] hover:text-[#044D3A] hover:bg-[#F1F5F9] border border-[#E2E8F0] transition-colors cursor-pointer"
                        >
                          <Edit className="w-2 h-2" />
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
