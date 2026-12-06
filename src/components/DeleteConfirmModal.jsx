import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export default function DeleteConfirmModal({ isOpen, onClose, document, documentType, onConfirm }) {
  if (!isOpen || !document) return null;

  const isInvoice = documentType === 'invoice';
  const docNumber = isInvoice ? document.invoiceNumber : document.receiptNumber;
  const customerName = document.customerName;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-full bg-rose-100 text-rose-600 flex-shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="flex-1">
              <h3 className="text-base font-bold text-slate-900">
                Delete {isInvoice ? 'Booking Invoice' : 'Payment Receipt'}?
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to delete <span className="font-mono font-bold text-slate-900">{docNumber}</span> ({customerName})?
              </p>

              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 leading-relaxed">
                <strong>Sequential Numbering Policy:</strong> Document number <span className="font-mono font-bold">{docNumber}</span> will be permanently retired and will <u>never</u> be reused for future documents.
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm(docNumber);
                onClose();
              }}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 shadow transition flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Confirm Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
