import { useEffect, useState } from 'react';

const REQUIRED_PHRASE = 'Delete Bonafide';

export function DeleteBonafideModal({ certificate, isDeleting, onCancel, onConfirm }) {
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    setConfirmText('');
  }, [certificate]);

  if (!certificate) return null;

  const isMatch = confirmText === REQUIRED_PHRASE;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isMatch || isDeleting) return;
    onConfirm(certificate);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-gray-900">Delete Bonafide Certificate</h3>
        <p className="mt-2 text-sm text-gray-600">
          This permanently removes reference{' '}
          <span className="font-mono font-semibold text-gray-900">{certificate.ref_no}</span> for{' '}
          <span className="font-medium text-gray-900">{certificate.full_name}</span>.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <label className="block text-sm text-gray-700">
            Type <span className="rounded bg-red-50 px-1.5 py-0.5 font-mono font-semibold text-red-700">{REQUIRED_PHRASE}</span> to confirm:
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={REQUIRED_PHRASE}
              autoFocus
              disabled={isDeleting}
              className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-red-500 focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isMatch || isDeleting}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isDeleting ? 'Deleting...' : 'Delete Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}