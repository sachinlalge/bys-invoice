import React from 'react';
import { formatCurrency, formatDate, numberToIndianWords } from '../utils/formatters.js';

export default function InvoiceTemplate({ invoice, companySettings, id = 'printable-document' }) {
  if (!invoice || !companySettings) return null;

  const total = Number(invoice.totalBookingAmount) || 0;
  // If yacht name was set to "Custom Yacht" or "Custom / Other Vessel", fallback to custom name or vessel
  const vesselDisplayName = (invoice.yachtName === 'Custom Yacht' || invoice.yachtName === 'Custom / Other Vessel')
    ? (invoice.customYachtName || invoice.vesselName || 'Charter Vessel')
    : (invoice.yachtName || 'Charter Vessel');

  const vesselTypeDisplay = invoice.vesselType ? ` (${invoice.vesselType})` : '';

  return (
    <div
      id={id}
      className="bg-white text-slate-900 mx-auto rounded-none print:shadow-none print:m-0 print:p-0 flex flex-col justify-between"
      style={{
        width: '210mm',
        minHeight: '297mm',
        height: '297mm',
        padding: '16mm 20mm',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        boxSizing: 'border-box',
        backgroundColor: '#ffffff',
        position: 'relative'
      }}
    >
      {/* Top Section */}
      <div>
        {/* Header: Company Info with Address (Left) | INVOICE with Aligned Details (Right) */}
        <div className="flex justify-between items-start pb-6 border-b border-slate-300">
          {/* Left: Logo + Company Name + Address & Contacts */}
          <div className="max-w-[340px]">
            <div className="flex items-center gap-3">
              {companySettings.logoDataUrl ? (
                <img
                  src={companySettings.logoDataUrl}
                  alt={companySettings.companyName || 'Bombay Yacht Sailing'}
                  className="h-14 w-14 object-contain rounded-full flex-shrink-0"
                  crossOrigin="anonymous"
                />
              ) : null}
              <h1
                className="text-xl font-bold tracking-normal text-slate-900 leading-tight"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {companySettings.companyName || 'Bombay Yacht Sailing'}
              </h1>
            </div>

            {/* Address & Contact Information */}
            <div className="text-[11px] text-slate-600 mt-2.5 space-y-0.5 leading-relaxed">
              <div>{companySettings.addressLine1}, {companySettings.addressLine2}</div>
              <div>{companySettings.city} {companySettings.pincode}, Maharashtra, India</div>
              <div>Phone: <span className="font-medium text-slate-800">{companySettings.phone1}{companySettings.phone2 ? `, ${companySettings.phone2}` : ''}</span></div>
              <div>Email: <span className="font-medium text-slate-800">{companySettings.email}</span></div>
              <div>Web: <span className="font-medium text-slate-800">{companySettings.website}</span></div>
            </div>
          </div>

          {/* Right: INVOICE title + Cleanly aligned 2-column key-value grid (No status tag) */}
          <div className="w-[260px] flex flex-col items-end">
            <div className="w-full">
              <h2 className="text-xl font-bold tracking-wider text-slate-900 uppercase mb-2">
                INVOICE
              </h2>
              <div className="space-y-1.5 text-xs text-slate-800">
                <div className="grid grid-cols-[100px_1fr] items-baseline">
                  <span className="text-slate-500">Invoice #:</span>
                  <span className="font-mono font-bold text-slate-900">{invoice.invoiceNumber}</span>
                </div>
                <div className="grid grid-cols-[100px_1fr] items-baseline">
                  <span className="text-slate-500">Invoice Date:</span>
                  <span className="font-medium text-slate-900">{formatDate(invoice.invoiceDate)}</span>
                </div>
                <div className="grid grid-cols-[100px_1fr] items-baseline">
                  <span className="text-slate-500">Booking Ref:</span>
                  <span className="font-mono font-medium text-slate-900">{invoice.bookingId || '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Billed To (Left) & Charter Details (Right) */}
        <div className="grid grid-cols-2 gap-8 my-8 text-xs">
          {/* Left Column: Billed To (Guest Name & Phone only) */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              BILLED TO:
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900">
                {invoice.customerName}
              </div>
              <div className="text-slate-600">
                <span className="text-slate-500">Phone: </span>
                <span className="font-medium text-slate-900">{invoice.customerPhone || '—'}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Charter Details with aligned 2-column key-value grid */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
              CHARTER DETAILS:
            </div>
            <div className="space-y-1.5 text-xs text-slate-800">
              <div className="grid grid-cols-[105px_1fr] items-baseline">
                <span className="text-slate-500">Vessel / Yacht:</span>
                <span className="font-semibold text-slate-900">
                  {vesselDisplayName}{vesselTypeDisplay}
                </span>
              </div>
              <div className="grid grid-cols-[105px_1fr] items-baseline">
                <span className="text-slate-500">Sailing Date:</span>
                <span className="font-medium text-slate-900">{formatDate(invoice.sailingDate)}</span>
              </div>
              <div className="grid grid-cols-[105px_1fr] items-baseline">
                <span className="text-slate-500">Time Slot:</span>
                <span className="font-medium text-slate-900">{invoice.sailingTime || '—'}</span>
              </div>
              <div className="grid grid-cols-[105px_1fr] items-baseline">
                <span className="text-slate-500">Duration:</span>
                <span className="font-medium text-slate-900">{invoice.duration || '2 Hours'}</span>
              </div>
              <div className="grid grid-cols-[105px_1fr] items-baseline">
                <span className="text-slate-500">Guests:</span>
                <span className="font-medium text-slate-900">{invoice.guests} Guests</span>
              </div>
            </div>
          </div>
        </div>

        {/* Minimal Itemized Table */}
        <div className="mb-8">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="text-slate-900 bg-gray-100">
                <th className="py-2.5 px-3 font-bold uppercase text-[11px] tracking-wider text-left border border-slate-300">
                  DESCRIPTION
                </th>
                <th className="py-2.5 px-3 font-bold uppercase text-[11px] tracking-wider text-center border border-slate-300">
                  VESSEL
                </th>
                <th className="py-2.5 px-3 font-bold uppercase text-[11px] tracking-wider text-center border border-slate-300">
                  DURATION
                </th>
                <th className="py-2.5 px-3 font-bold uppercase text-[11px] tracking-wider text-center border border-slate-300">
                  GUESTS
                </th>
                <th className="py-2.5 px-3 font-bold uppercase text-[11px] tracking-wider text-right border border-slate-300">
                  AMOUNT (INR)
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-4 px-3 border border-slate-300">
                  <div className="font-semibold text-slate-900 text-sm">
                    {invoice.description || vesselDisplayName}
                  </div>
                  {invoice.notes && (
                    <div className="text-slate-500 text-[11px] mt-0.5">
                      {invoice.notes}
                    </div>
                  )}
                </td>
                <td className="py-4 px-3 text-center text-slate-700 font-medium border border-slate-300">
                  {vesselDisplayName}
                </td>
                <td className="py-4 px-3 text-center text-slate-700 font-medium border border-slate-300">
                  {invoice.duration || '2 Hours'}
                </td>
                <td className="py-4 px-3 text-center text-slate-700 font-medium border border-slate-300">
                  {invoice.guests}
                </td>
                <td className="py-4 px-3 text-right font-bold text-slate-900 text-sm border border-slate-300">
                  {formatCurrency(total)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Financial Summary (Only Amount in Words on left; Subtotal & TOTAL on right; Payment details REMOVED) */}
        <div className="grid grid-cols-2 gap-8 items-start mb-6">
          {/* Left: Amount in Words only (No bank, ac, ifsc, upi details) */}
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Amount in Words:
            </div>
            <div className="text-xs font-semibold text-slate-800 mt-0.5 italic">
              {numberToIndianWords(total)}
            </div>
          </div>

          {/* Right: Only Total (Final Invoice - clean right-aligned totals) */}
          <div className="flex justify-end">
            <div className="w-64 space-y-2 text-xs">
              <div className="flex justify-between items-center text-slate-600 pb-1">
                <span>Subtotal:</span>
                <span className="font-medium text-slate-900">{formatCurrency(total)}</span>
              </div>
              <div className="flex justify-between items-center border-t-2 border-slate-900 pt-2 text-sm font-extrabold text-slate-900">
                <span>TOTAL:</span>
                <span className="text-base">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Polite Post-Sail Thank You Message */}
        <div className="mt-8">
          <div className="text-xs font-semibold text-slate-800">
            Thank you for sailing with Bombay Yacht Sailing!
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            We truly appreciate your patronage and trust you had a wonderful, memorable experience on board with us. We look forward to welcoming you back again soon.
          </div>
        </div>
      </div>

      {/* Bottom Footer Section */}
      <div className="pt-3 border-t border-slate-200 text-[10px] text-slate-400 text-center">
        System Generated Invoice • Bombay Yacht Sailing • Gateway of India, Mumbai
      </div>
    </div>
  );
}
