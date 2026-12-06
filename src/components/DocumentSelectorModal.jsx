import React from 'react';
import { FileText, Receipt, ArrowRight, X, ShieldCheck, Waves } from 'lucide-react';
import { peekNextDocumentNumber, getCurrentYear } from '../utils/numbering';

export default function DocumentSelectorModal({ isOpen, onClose, onSelectType }) {
  if (!isOpen) return null;

  const currentYear = getCurrentYear();
  const nextInvoiceNumber = peekNextDocumentNumber('invoice', currentYear);
  const nextReceiptNumber = peekNextDocumentNumber('receipt', currentYear);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#0a1e36] text-white px-6 py-5 flex items-center justify-between border-b border-amber-600/40">
          <div>
            <h2 className="text-lg font-bold font-display flex items-center gap-2">
              <Waves className="w-5 h-5 text-amber-400" />
              Select Document Type
            </h2>
            <p className="text-xs text-amber-200/80 mt-0.5">
              Choose the type of document you want to generate
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selection Cards */}
        <div className="p-6 space-y-4">
          {/* Card 1: Booking Invoice */}
          <button
            type="button"
            onClick={() => {
              onSelectType('invoice');
              onClose();
            }}
            className="w-full text-left p-5 rounded-xl border-2 border-slate-200 hover:border-amber-500 bg-white hover:bg-amber-50/40 transition group flex items-start gap-4 shadow-sm"
          >
            <div className="p-3 rounded-xl bg-amber-100 text-amber-800 group-hover:bg-amber-500 group-hover:text-white transition">
              <FileText className="w-6 h-6" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-amber-900">
                  1. Booking Invoice
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 group-hover:bg-amber-100 text-slate-700">
                  Next: {nextInvoiceNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Issue a charter invoice with sailing schedule, guest count, yacht name, total amount, advance received, and remaining balance.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-amber-700 group-hover:translate-x-1 transition">
                <span>Create Booking Invoice</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </button>

          {/* Card 2: Payment Receipt */}
          <button
            type="button"
            onClick={() => {
              onSelectType('receipt');
              onClose();
            }}
            className="w-full text-left p-5 rounded-xl border-2 border-slate-200 hover:border-emerald-500 bg-white hover:bg-emerald-50/40 transition group flex items-start gap-4 shadow-sm"
          >
            <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white transition">
              <Receipt className="w-6 h-6" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-900">
                  2. Payment Receipt
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 group-hover:bg-emerald-100 text-slate-700">
                  Next: {nextReceiptNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Issue an official payment receipt for money received (UPI, Bank Transfer, Cash). Supports multiple receipts per booking with automatic balance updates.
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:translate-x-1 transition">
                <span>Issue Payment Receipt</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-100 px-6 py-3 text-center text-xs text-slate-500">
          Sequential document numbers are automatically managed and never duplicated.
        </div>
      </div>
    </div>
  );
}
