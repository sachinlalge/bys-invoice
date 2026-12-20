import React, { useState, useEffect } from 'react';
import { 
  getStoredCounters, 
  getBookings, 
  getReceipts, 
  saveReceipts, 
  getInvoices, 
  saveInvoices, 
  POPULAR_YACHTS 
} from '../utils/storage';
import { 
  peekNextDocumentNumber, 
  consumeNextDocumentNumber, 
  getCurrentYear,
  syncCounterWithDocumentNumber
} from '../utils/numbering';
import { formatCurrency, getTodayDateString, formatDate } from '../utils/formatters';
import { calculateBookingPayments, calculateReceiptRemainingBalance, resolveInvoicePricing } from '../utils/calculations';
import { Receipt, DollarSign, User, Anchor, CheckCircle2, AlertCircle, History } from 'lucide-react';

const PAYMENT_METHODS = [
  'UPI',
  'Bank Transfer',
  'Cash',
  'Other'
];

export default function ReceiptForm({ initialReceipt = null, prefilledBookingId = null, onSave, onCancel, onPreview }) {
  const isEditing = !!initialReceipt;
  const currentYear = getCurrentYear();
  const bookings = getBookings();
  const invoices = getInvoices();

  const [formData, setFormData] = useState(() => {
    if (initialReceipt) {
      return { ...initialReceipt };
    }

    const nextReceiptNumber = peekNextDocumentNumber('receipt', currentYear);
    
    // If a prefilled booking exists
    let defaultBooking = null;
    if (prefilledBookingId) {
      defaultBooking = bookings.find(b => b.bookingId === prefilledBookingId);
    } else if (bookings.length > 0) {
      defaultBooking = bookings[0];
    }

    let defaultTotal = defaultBooking ? Number(defaultBooking.totalBookingAmount) || 0 : 35000;
    
    return {
      receiptNumber: nextReceiptNumber,
      bookingId: defaultBooking ? defaultBooking.bookingId : 'BYS-BKG-2026-001',
      customerName: defaultBooking ? defaultBooking.customerName : '',
      customerPhone: defaultBooking ? defaultBooking.customerPhone : '',
      yachtName: defaultBooking ? defaultBooking.yachtName : 'Aurelia',
      paymentDate: getTodayDateString(),
      amountReceived: 17500,
      paymentMethod: 'UPI',
      transactionRef: '',
      totalBookingAmount: defaultTotal,
      remainingBalance: 0,
      notes: 'Payment received towards yacht charter.'
    };
  });

  const [existingBookingReceipts, setExistingBookingReceipts] = useState([]);
  const [priorTotalReceived, setPriorTotalReceived] = useState(0);
  const [errors, setErrors] = useState({});

  // When selected bookingId changes, auto-fill and fetch receipts history
  useEffect(() => {
    if (!formData.bookingId) return;

    const allReceipts = getReceipts();
    const relatedReceipts = allReceipts.filter(r => 
      r.bookingId === formData.bookingId && (!isEditing || r.receiptNumber !== formData.receiptNumber)
    );
    setExistingBookingReceipts(relatedReceipts);

    const sumPrior = relatedReceipts.reduce((sum, r) => sum + (Number(r.amountReceived) || 0), 0);
    setPriorTotalReceived(sumPrior);

    // If not editing, auto-fill details from booking record or invoice record
    if (!isEditing) {
      const bkg = bookings.find(b => b.bookingId === formData.bookingId);
      const inv = invoices.find(i => i.bookingId === formData.bookingId);

      const totalBooking = (bkg && bkg.totalBookingAmount) || (inv && inv.totalBookingAmount) || formData.totalBookingAmount;
      const customer = (bkg && bkg.customerName) || (inv && inv.customerName) || formData.customerName;
      const phone = (bkg && bkg.customerPhone) || (inv && inv.customerPhone) || formData.customerPhone;
      const yacht = (bkg && bkg.yachtName) || (inv && inv.yachtName) || formData.yachtName;

      const remainingBeforeThis = Math.max(0, totalBooking - sumPrior);

      setFormData(prev => ({
        ...prev,
        customerName: customer,
        customerPhone: phone,
        yachtName: yacht,
        totalBookingAmount: totalBooking,
        amountReceived: prev.amountReceived > 0 ? prev.amountReceived : remainingBeforeThis,
        remainingBalance: Math.max(0, remainingBeforeThis - (Number(prev.amountReceived) || 0))
      }));
    }
  }, [formData.bookingId]);

  // Dynamically calculate remaining balance after this receipt
  const totalAmount = Number(formData.totalBookingAmount) || 0;
  const paymentNow = Number(formData.amountReceived) || 0;
  const newTotalReceived = priorTotalReceived + paymentNow;
  const dynamicRemainingBalance = Math.max(0, totalAmount - newTotalReceived);

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      remainingBalance: dynamicRemainingBalance
    }));
  }, [dynamicRemainingBalance]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleBookingSelect = (e) => {
    const selectedId = e.target.value;
    const bkg = bookings.find(b => b.bookingId === selectedId);
    const inv = invoices.find(i => i.bookingId === selectedId);

    setFormData(prev => ({
      ...prev,
      bookingId: selectedId,
      customerName: (bkg && bkg.customerName) || (inv && inv.customerName) || prev.customerName,
      customerPhone: (bkg && bkg.customerPhone) || (inv && inv.customerPhone) || prev.customerPhone,
      yachtName: (bkg && bkg.yachtName) || (inv && inv.yachtName) || prev.yachtName,
      totalBookingAmount: (bkg && bkg.totalBookingAmount) || (inv && inv.totalBookingAmount) || prev.totalBookingAmount,
    }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.bookingId.trim()) newErrors.bookingId = 'Booking ID is required';
    if (!formData.customerName.trim()) newErrors.customerName = 'Customer Name is required';
    if (!formData.yachtName.trim()) newErrors.yachtName = 'Yacht Name is required';
    if (paymentNow <= 0) newErrors.amountReceived = 'Amount Received must be greater than 0';
    if (!formData.paymentDate) newErrors.paymentDate = 'Payment Date is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    let finalReceiptNumber = formData.receiptNumber;
    if (!isEditing) {
      finalReceiptNumber = consumeNextDocumentNumber('receipt', currentYear);
    }

    const receiptToSave = {
      ...formData,
      receiptNumber: finalReceiptNumber,
      amountReceived: paymentNow,
      totalBookingAmount: totalAmount,
      remainingBalance: dynamicRemainingBalance,
      updatedAt: new Date().toISOString(),
      createdAt: formData.createdAt || new Date().toISOString()
    };

    const allReceipts = getReceipts();
    let updatedReceipts;
    if (isEditing) {
      updatedReceipts = allReceipts.map(r => r.receiptNumber === finalReceiptNumber ? receiptToSave : r);
    } else {
      updatedReceipts = [receiptToSave, ...allReceipts];
    }
    saveReceipts(updatedReceipts);

    // Update associated invoice status and balance if one exists
    const allInvoices = getInvoices();
    const matchingInvoiceIndex = allInvoices.findIndex(inv => inv.bookingId === formData.bookingId);
    if (matchingInvoiceIndex >= 0) {
      const inv = allInvoices[matchingInvoiceIndex];
      const invTotal = resolveInvoicePricing(inv).totalBookingAmount || totalAmount;
      const invReceipts = updatedReceipts.filter(r => r.bookingId === formData.bookingId);
      const totalRec = invReceipts.reduce((sum, r) => sum + (Number(r.amountReceived) || 0), 0);
      const bal = Math.max(0, invTotal - totalRec);

      allInvoices[matchingInvoiceIndex] = {
        ...inv,
        advanceReceived: totalRec,
        remainingBalance: bal,
        balanceDue: bal,
        paymentStatus: bal <= 0 && invTotal > 0 ? 'Fully Paid' : totalRec > 0 ? 'Partially Paid' : 'Unpaid'
      };
      saveInvoices(allInvoices);
    }

    if (onSave) {
      onSave(receiptToSave);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Card: Receipt Metadata */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between pb-4 mb-4 border-b border-slate-100 gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0a1e36] font-display flex items-center gap-2">
              <Receipt className="w-5 h-5 text-emerald-600" />
              {isEditing ? `Edit Receipt: ${formData.receiptNumber}` : 'New Payment Receipt'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Issue an official payment receipt for money actually received. Supports multiple receipts per booking.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200">
              {formData.receiptNumber}
            </span>
            <button
              type="button"
              onClick={() => onPreview && onPreview(formData)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition"
            >
              Live Preview
            </button>
          </div>
        </div>

        {/* Booking Selection & Receipt Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Receipt Number</label>
            <input
              type="text"
              name="receiptNumber"
              value={formData.receiptNumber}
              disabled={!isEditing}
              onChange={handleChange}
              className="w-full text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Linked Booking / Invoice Ref *
            </label>
            {bookings.length > 0 ? (
              <select
                name="bookingId"
                value={formData.bookingId}
                onChange={handleBookingSelect}
                className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {bookings.map(b => (
                  <option key={b.bookingId} value={b.bookingId}>
                    {b.bookingId} — {b.customerName} ({b.yachtName})
                  </option>
                ))}
                <option value="NEW_MANUAL_REF">+ Enter Custom Booking Ref</option>
              </select>
            ) : (
              <input
                type="text"
                name="bookingId"
                value={formData.bookingId}
                onChange={handleChange}
                placeholder="e.g. BYS-BKG-2026-001"
                className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            )}
            {formData.bookingId === 'NEW_MANUAL_REF' && (
              <input
                type="text"
                placeholder="Type Custom Booking ID"
                onChange={(e) => setFormData(prev => ({ ...prev, bookingId: e.target.value }))}
                className="mt-2 w-full text-xs font-mono bg-white border border-emerald-400 rounded-lg px-3 py-2 text-slate-800"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Date *</label>
            <input
              type="date"
              name="paymentDate"
              value={formData.paymentDate}
              onChange={handleChange}
              required
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Booking Financial Ledger & Multiple Receipts Summary */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700" />
            Booking Payment Ledger (Ref: {formData.bookingId})
          </span>
          <span className="text-xs font-normal text-slate-500">
            Total Booking: <span className="font-bold text-slate-900">{formatCurrency(totalAmount)}</span>
          </span>
        </h3>

        {existingBookingReceipts.length > 0 ? (
          <div className="space-y-2 mb-4">
            <div className="text-[11px] font-semibold text-slate-600">
              Existing receipts already recorded for this booking:
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-200 rounded-lg bg-white overflow-hidden">
                <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase">
                  <tr>
                    <th className="py-2 px-3 text-left">Receipt No</th>
                    <th className="py-2 px-3 text-center">Date</th>
                    <th className="py-2 px-3 text-center">Method</th>
                    <th className="py-2 px-3 text-right">Amount Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {existingBookingReceipts.map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 px-3 font-mono font-medium text-slate-800">{r.receiptNumber}</td>
                      <td className="py-2 px-3 text-center text-slate-600">{formatDate(r.paymentDate)}</td>
                      <td className="py-2 px-3 text-center text-slate-600">{r.paymentMethod}</td>
                      <td className="py-2 px-3 text-right font-semibold text-emerald-700">{formatCurrency(r.amountReceived)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic mb-4">
            No prior payment receipts found for this booking. This will be Receipt #1.
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3.5 rounded-lg border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Total Charter</span>
            <span className="font-bold text-slate-900">{formatCurrency(totalAmount)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Prior Received</span>
            <span className="font-semibold text-slate-700">{formatCurrency(priorTotalReceived)}</span>
          </div>
          <div>
            <span className="text-emerald-800 block text-[10px] uppercase font-bold">This Receipt</span>
            <span className="font-extrabold text-emerald-700">{formatCurrency(paymentNow)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Remaining After</span>
            <span className={`font-bold ${dynamicRemainingBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              {formatCurrency(dynamicRemainingBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* Customer & Yacht Details */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-emerald-600" />
          Guest & Yacht Reference
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Customer / Guest Name *</label>
            <input
              type="text"
              name="customerName"
              value={formData.customerName}
              onChange={handleChange}
              required
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Phone</label>
            <input
              type="tel"
              name="customerPhone"
              value={formData.customerPhone}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Yacht Name *</label>
            <input
              type="text"
              name="yachtName"
              value={formData.yachtName}
              onChange={handleChange}
              required
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-600" />
          Payment Received Details
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Amount Received (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
              <input
                type="number"
                min="1"
                step="500"
                name="amountReceived"
                value={formData.amountReceived}
                onChange={handleChange}
                required
                className="w-full text-xs pl-7 pr-3 py-2 font-bold text-emerald-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            {errors.amountReceived && <p className="text-[11px] text-rose-600 mt-1">{errors.amountReceived}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method *</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
            >
              {PAYMENT_METHODS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Transaction / Reference ID (Optional)
            </label>
            <input
              type="text"
              name="transactionRef"
              placeholder="e.g. UPI/632890142839/CR or NEFT-1234"
              value={formData.transactionRef}
              onChange={handleChange}
              className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Notes / Remarks</label>
            <input
              type="text"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="e.g. 50% Advance booking confirmation or Final settlement"
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onPreview && onPreview(formData)}
          className="px-5 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-xl hover:bg-emerald-100 transition"
        >
          Preview Receipt
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 text-xs font-bold text-white bg-emerald-800 rounded-xl hover:bg-emerald-900 shadow-md transition flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          {isEditing ? 'Save Changes' : 'Issue & Save Receipt'}
        </button>
      </div>
    </form>
  );
}
