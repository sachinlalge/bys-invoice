import React from 'react';
import { formatCurrency, formatDate, numberToIndianWords } from '../utils/formatters';

export default function ReceiptTemplate({ receipt, companySettings, priorReceipts = [], id = 'printable-document' }) {
  if (!receipt || !companySettings) return null;

  const amountReceived = Number(receipt.amountReceived) || 0;
  const totalBookingAmount = Number(receipt.totalBookingAmount) || 0;
  const remainingBalance = Number(receipt.remainingBalance !== undefined ? receipt.remainingBalance : 0);

  return (
    <div
      id={id}
      className="bg-white text-slate-800 p-8 md:p-12 shadow-2xl mx-auto rounded-none print:shadow-none print:p-6 print:m-0 print:w-full"
      style={{
        width: '100%',
        maxWidth: '820px',
        minHeight: '1120px',
        fontFamily: "'Inter', sans-serif",
        boxSizing: 'border-box'
      }}
    >
      {/* Top Header Bar */}
      <div className="border-b-2 border-emerald-600/40 pb-6 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            {companySettings.logoDataUrl ? (
              <img
                src={companySettings.logoDataUrl}
                alt={companySettings.companyName}
                className="h-16 w-auto max-w-[190px] object-contain"
                crossOrigin="anonymous"
              />
            ) : (
              <div className="h-16 w-16 bg-[#0a1e36] text-amber-400 font-bold flex items-center justify-center text-xl rounded">
                BYS
              </div>
            )}
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0a1e36] font-display uppercase">
                {companySettings.companyName || 'Bombay Yacht Sailing'}
              </h1>
              <p className="text-xs text-emerald-800 tracking-wider uppercase font-semibold">
                Official Payment Receipt
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {companySettings.addressLine1}, {companySettings.addressLine2}, {companySettings.city} {companySettings.pincode}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right bg-emerald-50/60 sm:bg-transparent p-3 sm:p-0 rounded border sm:border-0 border-emerald-200 w-full sm:w-auto">
            <span className="inline-block px-3 py-1 text-xs font-bold tracking-wider rounded uppercase bg-emerald-800 text-white shadow-sm">
              Payment Receipt
            </span>
            <div className="mt-2 text-sm font-semibold text-slate-900 font-mono">
              {receipt.receiptNumber}
            </div>
            <div className="text-xs text-slate-500">
              Receipt Date: <span className="text-slate-800 font-medium">{formatDate(receipt.paymentDate)}</span>
            </div>
            <div className="text-xs text-slate-500">
              Booking Ref: <span className="text-[#0a1e36] font-semibold">{receipt.bookingId || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Highlights Box */}
      <div className="mb-8 p-6 bg-gradient-to-r from-emerald-50 via-teal-50/40 to-slate-50 rounded-xl border border-emerald-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <span className="text-xs uppercase font-semibold text-emerald-800 tracking-wider">
              Amount Received
            </span>
            <div className="text-3xl font-extrabold text-emerald-900 font-display mt-0.5">
              {formatCurrency(amountReceived)}
            </div>
            <div className="text-xs font-medium text-slate-700 mt-1 italic">
              {numberToIndianWords(amountReceived)}
            </div>
          </div>

          <div className="text-right sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-emerald-200">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
              <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              Payment Confirmed
            </span>
            <div className="text-xs text-slate-600 mt-1.5">
              Method: <span className="font-semibold text-slate-900">{receipt.paymentMethod || 'UPI'}</span>
            </div>
            {receipt.transactionRef && (
              <div className="text-[11px] font-mono text-slate-500">
                Ref: {receipt.transactionRef}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Guest & Booking Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-xs">
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <h2 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider mb-2">
            Received From
          </h2>
          <div className="space-y-1">
            <div className="text-sm font-bold text-slate-900">{receipt.customerName}</div>
            <div className="text-slate-600">Booking Reference: <span className="font-semibold text-[#0a1e36]">{receipt.bookingId}</span></div>
            {receipt.customerPhone && (
              <div className="text-slate-600">Phone: <span className="font-medium text-slate-800">{receipt.customerPhone}</span></div>
            )}
          </div>
        </div>

        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <h2 className="text-[11px] font-bold text-[#0a1e36] uppercase tracking-wider mb-2">
            Charter & Yacht Information
          </h2>
          <div className="space-y-1">
            <div>Vessel / Yacht: <span className="font-bold text-[#0a1e36]">{receipt.yachtName}</span></div>
            <div>Boarding Location: <span className="font-medium text-slate-800">Jetty 5, Gateway of India, Mumbai</span></div>
            {receipt.notes && (
              <div className="text-slate-600 text-[11px] pt-1">
                Remarks: <span className="italic">{receipt.notes}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Receipt Payment Ledger for this Booking */}
      <div className="mb-6 rounded-lg border border-slate-200 overflow-hidden">
        <div className="bg-[#0a1e36] text-white py-2.5 px-4 font-semibold text-xs uppercase tracking-wider flex justify-between items-center">
          <span>Booking Payment Statement</span>
          <span className="text-[10px] text-amber-300 font-normal">Booking ID: {receipt.bookingId}</span>
        </div>
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase font-semibold">
            <tr>
              <th className="py-2 px-4">Document / Payment</th>
              <th className="py-2 px-3 text-center">Date</th>
              <th className="py-2 px-3 text-center">Method</th>
              <th className="py-2 px-3 text-center">Ref ID</th>
              <th className="py-2 px-4 text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {/* Show other prior receipts if provided */}
            {priorReceipts.map((r, i) => (
              <tr key={i} className={r.receiptNumber === receipt.receiptNumber ? 'bg-emerald-50/70 font-semibold text-emerald-950' : 'bg-white'}>
                <td className="py-2.5 px-4">
                  <span className="font-mono text-slate-900">{r.receiptNumber}</span>
                  {r.receiptNumber === receipt.receiptNumber && (
                    <span className="ml-2 text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded">This Receipt</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-center">{formatDate(r.paymentDate)}</td>
                <td className="py-2.5 px-3 text-center">{r.paymentMethod || '—'}</td>
                <td className="py-2.5 px-3 text-center font-mono text-[11px]">{r.transactionRef || '—'}</td>
                <td className="py-2.5 px-4 text-right">{formatCurrency(r.amountReceived)}</td>
              </tr>
            ))}
            {priorReceipts.length === 0 && (
              <tr className="bg-emerald-50/60 font-semibold">
                <td className="py-2.5 px-4 font-mono">{receipt.receiptNumber}</td>
                <td className="py-2.5 px-3 text-center">{formatDate(receipt.paymentDate)}</td>
                <td className="py-2.5 px-3 text-center">{receipt.paymentMethod || 'UPI'}</td>
                <td className="py-2.5 px-3 text-center font-mono text-[11px]">{receipt.transactionRef || '—'}</td>
                <td className="py-2.5 px-4 text-right">{formatCurrency(amountReceived)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Payment Balance Calculation Card */}
      <div className="flex justify-end mb-8">
        <div className="w-full sm:w-80 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
          {totalBookingAmount > 0 && (
            <div className="flex justify-between items-center text-slate-600">
              <span>Total Booking Amount:</span>
              <span className="font-semibold text-slate-900">{formatCurrency(totalBookingAmount)}</span>
            </div>
          )}
          <div className="flex justify-between items-center text-emerald-800 font-semibold border-t border-slate-200 pt-1.5">
            <span>Payment on this Receipt:</span>
            <span>{formatCurrency(amountReceived)}</span>
          </div>
          {totalBookingAmount > 0 && (
            <div className="flex justify-between items-center text-slate-900 font-bold border-t-2 border-slate-300 pt-1.5">
              <span>Remaining Balance:</span>
              <span className={remainingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                {formatCurrency(remainingBalance)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Official Note */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] text-slate-600 leading-relaxed mb-6">
        <p className="font-semibold text-slate-800 mb-0.5">Important Notes:</p>
        <p>1. This is an official digital payment receipt issued by Bombay Yacht Sailing for private charter services.</p>
        <p>2. Please present this receipt or quote your Booking Reference ID ({receipt.bookingId}) at the time of boarding at Jetty 5, Gateway of India.</p>
        <p>3. All charters are subject to standard marine weather advisories and port clearance.</p>
      </div>

      {/* Signatory Footer */}
      <div className="mt-8 pt-4 border-t border-slate-200 flex justify-between items-end text-xs">
        <div className="text-slate-400 text-[10px]">
          <div>Official Electronic Receipt • Bombay Yacht Sailing</div>
          <div>Helpline: {companySettings.phone1} | {companySettings.email}</div>
        </div>
        <div className="text-center">
          <div className="w-36 border-b border-slate-400 mb-1"></div>
          <div className="font-semibold text-slate-800 text-[11px]">Authorized Signatory / Accounts</div>
          <div className="text-[10px] text-slate-500">Bombay Yacht Sailing</div>
        </div>
      </div>
    </div>
  );
}
