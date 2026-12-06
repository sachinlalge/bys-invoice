import React, { useState, useEffect } from 'react';
import { 
  getStoredCounters, 
  getBookings, 
  saveBookings, 
  saveInvoices, 
  getInvoices, 
  saveReceipts, 
  getReceipts,
  POPULAR_YACHTS 
} from '../utils/storage.js';
import { 
  peekNextDocumentNumber, 
  consumeNextDocumentNumber, 
  getCurrentYear,
  syncCounterWithDocumentNumber
} from '../utils/numbering.js';
import { formatCurrency, getTodayDateString } from '../utils/formatters.js';
import { calculateBookingPayments } from '../utils/calculations.js';
import { Anchor, Calendar, Clock, DollarSign, FileText, User, Phone, Users, CheckCircle2 } from 'lucide-react';

const COMMON_TIME_SLOTS = [
  '07:00 AM – 09:00 AM (Morning Breeze Sail)',
  '09:30 AM – 11:30 AM (Mid-Morning Cruise)',
  '02:00 PM – 04:00 PM (Afternoon Harbor Sail)',
  '04:30 PM – 06:30 PM (Sunset Golden Hour Sail)',
  '06:45 PM – 08:45 PM (Twilight City Lights Sail)',
  '09:00 PM – 11:00 PM (Late Night Mumbai Harbor Cruise)'
];

const STANDARD_YACHT_NAMES = POPULAR_YACHTS.map(y => y.name);

export default function InvoiceForm({ initialInvoice = null, onSave, onCancel, onPreview }) {
  const isEditing = !!initialInvoice;
  const currentYear = getCurrentYear();

  const [formData, setFormData] = useState(() => {
    if (initialInvoice) {
      const isKnown = STANDARD_YACHT_NAMES.includes(initialInvoice.yachtName);
      return {
        ...initialInvoice,
        vesselType: initialInvoice.vesselType || (isKnown ? POPULAR_YACHTS.find(y => y.name === initialInvoice.yachtName)?.type : 'Luxury Yacht'),
        description: initialInvoice.description || '',
        autoCreateReceiptForAdvance: false
      };
    }

    const nextInvNumber = peekNextDocumentNumber('invoice', currentYear);
    const nextBkgId = peekNextDocumentNumber('booking', currentYear);

    return {
      invoiceNumber: nextInvNumber,
      bookingId: nextBkgId,
      invoiceDate: getTodayDateString(),
      customerName: '',
      customerPhone: '',
      yachtName: 'Aurelia',
      vesselType: 'Luxury Yacht',
      description: '',
      sailingDate: getTodayDateString(),
      sailingTime: '04:30 PM – 06:30 PM (Sunset Golden Hour Sail)',
      duration: '2 Hours',
      guests: 4,
      totalBookingAmount: 35000,
      advanceReceived: 17500,
      paymentStatus: 'Partially Paid',
      notes: 'Sunset sail with complimentary refreshments & safety crew.',
      autoCreateReceiptForAdvance: true,
      advancePaymentMethod: 'UPI',
      advanceTransactionRef: ''
    };
  });

  const [isCustomVessel, setIsCustomVessel] = useState(() => {
    if (initialInvoice && initialInvoice.yachtName) {
      return !STANDARD_YACHT_NAMES.includes(initialInvoice.yachtName);
    }
    return false;
  });

  const [errors, setErrors] = useState({});

  // Live calculations
  const total = Number(formData.totalBookingAmount) || 0;
  const advance = Number(formData.advanceReceived) || 0;
  const calculatedBalance = Math.max(0, total - advance);

  // Auto update status based on numbers
  useEffect(() => {
    let status = 'Unpaid';
    if (advance >= total && total > 0) {
      status = 'Fully Paid';
    } else if (advance > 0) {
      status = 'Partially Paid';
    }
    setFormData(prev => ({
      ...prev,
      remainingBalance: calculatedBalance,
      paymentStatus: status
    }));
  }, [total, advance, calculatedBalance]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleYachtSelect = (e) => {
    const val = e.target.value;
    if (val === 'CUSTOM') {
      setIsCustomVessel(true);
      setFormData(prev => ({
        ...prev,
        yachtName: STANDARD_YACHT_NAMES.includes(prev.yachtName) ? '' : prev.yachtName,
        vesselType: prev.vesselType || 'Custom Vessel'
      }));
    } else {
      setIsCustomVessel(false);
      const matched = POPULAR_YACHTS.find(y => y.name === val);
      setFormData(prev => ({
        ...prev,
        yachtName: val,
        vesselType: matched ? matched.type : prev.vesselType,
        guests: matched ? matched.capacity : prev.guests
      }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.customerName.trim()) newErrors.customerName = 'Customer Name is required';
    if (!formData.customerPhone.trim()) newErrors.customerPhone = 'Customer Phone is required';
    if (!formData.yachtName.trim() || formData.yachtName === 'Custom Yacht' || formData.yachtName === 'Custom / Other Vessel') {
      newErrors.yachtName = 'Please enter a valid Yacht / Vessel Name';
    }
    if (!formData.sailingDate) newErrors.sailingDate = 'Sailing Date is required';
    if (total <= 0) newErrors.totalBookingAmount = 'Total Booking Amount must be greater than 0';
    if (advance < 0) newErrors.advanceReceived = 'Advance received cannot be negative';
    if (advance > total) newErrors.advanceReceived = 'Advance cannot exceed total booking amount';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    let finalInvoiceNumber = formData.invoiceNumber;
    let finalBookingId = formData.bookingId;

    if (!isEditing) {
      finalInvoiceNumber = consumeNextDocumentNumber('invoice', currentYear);
      syncCounterWithDocumentNumber('booking', finalBookingId);
    }

    const invoiceToSave = {
      ...formData,
      invoiceNumber: finalInvoiceNumber,
      bookingId: finalBookingId,
      yachtName: formData.yachtName.trim(),
      vesselType: (formData.vesselType || '').trim(),
      description: (formData.description || '').trim(),
      totalBookingAmount: total,
      advanceReceived: advance,
      remainingBalance: calculatedBalance,
      updatedAt: new Date().toISOString(),
      createdAt: formData.createdAt || new Date().toISOString()
    };

    // Save to invoices
    const allInvoices = getInvoices();
    let updatedInvoices;
    if (isEditing) {
      updatedInvoices = allInvoices.map(inv => inv.invoiceNumber === finalInvoiceNumber ? invoiceToSave : inv);
    } else {
      updatedInvoices = [invoiceToSave, ...allInvoices];
    }
    saveInvoices(updatedInvoices);

    // Save/Update Booking record
    const allBookings = getBookings();
    const existingBookingIndex = allBookings.findIndex(b => b.bookingId === finalBookingId);
    const bookingRecord = {
      bookingId: finalBookingId,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      yachtName: formData.yachtName.trim(),
      vesselType: (formData.vesselType || '').trim(),
      sailingDate: formData.sailingDate,
      sailingTime: formData.sailingTime,
      duration: formData.duration,
      guests: Number(formData.guests) || 1,
      totalBookingAmount: total,
      updatedAt: new Date().toISOString()
    };

    if (existingBookingIndex >= 0) {
      allBookings[existingBookingIndex] = { ...allBookings[existingBookingIndex], ...bookingRecord };
      saveBookings(allBookings);
    } else {
      bookingRecord.createdAt = new Date().toISOString();
      saveBookings([bookingRecord, ...allBookings]);
    }

    // Auto-create matching Payment Receipt for Advance received if checked
    if (!isEditing && formData.autoCreateReceiptForAdvance && advance > 0) {
      const nextReceiptNumber = consumeNextDocumentNumber('receipt', currentYear);
      const advanceReceipt = {
        receiptNumber: nextReceiptNumber,
        bookingId: finalBookingId,
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        yachtName: formData.yachtName.trim(),
        paymentDate: formData.invoiceDate,
        amountReceived: advance,
        paymentMethod: formData.advancePaymentMethod || 'UPI',
        transactionRef: formData.advanceTransactionRef || 'Advance on Booking',
        totalBookingAmount: total,
        remainingBalance: calculatedBalance,
        notes: `Advance payment deposit for booking ${finalBookingId}`,
        createdAt: new Date().toISOString()
      };
      const allReceipts = getReceipts();
      saveReceipts([advanceReceipt, ...allReceipts]);
    }

    if (onSave) {
      onSave(invoiceToSave);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header Info */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between pb-4 mb-4 border-b border-slate-100 gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0a1e36] font-display flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-600" />
              {isEditing ? `Edit Invoice: ${formData.invoiceNumber}` : 'New Booking Invoice'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Create a formal booking invoice for charter clients with Bombay Yacht Sailing branding.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700">
              {formData.invoiceNumber}
            </span>
            <button
              type="button"
              onClick={() => onPreview && onPreview(formData)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
            >
              Live Preview
            </button>
          </div>
        </div>

        {/* Invoice & Booking Identifiers (Invoice Number field removed as requested) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Booking Reference ID *</label>
            <input
              type="text"
              name="bookingId"
              value={formData.bookingId}
              onChange={handleChange}
              required
              className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Date *</label>
            <input
              type="date"
              name="invoiceDate"
              value={formData.invoiceDate}
              onChange={handleChange}
              required
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Guest & Contact Section */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-amber-600" />
          Guest / Charterer Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer / Guest Name *
            </label>
            <input
              type="text"
              name="customerName"
              placeholder="e.g. Aditya Singhania"
              value={formData.customerName}
              onChange={handleChange}
              required
              className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                errors.customerName ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
              }`}
            />
            {errors.customerName && <p className="text-[11px] text-rose-600 mt-1">{errors.customerName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer Phone Number *
            </label>
            <input
              type="tel"
              name="customerPhone"
              placeholder="+91 98201 44552"
              value={formData.customerPhone}
              onChange={handleChange}
              required
              className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                errors.customerPhone ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
              }`}
            />
            {errors.customerPhone && <p className="text-[11px] text-rose-600 mt-1">{errors.customerPhone}</p>}
          </div>
        </div>
      </div>

      {/* Sailing & Yacht Details */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Anchor className="w-4 h-4 text-amber-600" />
          Vessel & Sailing Details
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Select Vessel / Custom Vessel Option */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Select Vessel or Custom</label>
            <select
              value={isCustomVessel ? 'CUSTOM' : formData.yachtName}
              onChange={handleYachtSelect}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 font-semibold text-[#0a1e36]"
            >
              {POPULAR_YACHTS.map(y => (
                <option key={y.name} value={y.name}>
                  {y.name} ({y.type})
                </option>
              ))}
              <option value="CUSTOM">+ Enter Custom Vessel Name</option>
            </select>
          </div>

          {/* Blank text field for Custom Vessel Name if Custom is selected */}
          {isCustomVessel ? (
            <div>
              <label className="block text-xs font-semibold text-amber-900 mb-1">
                Custom Vessel Name *
              </label>
              <input
                type="text"
                name="yachtName"
                placeholder="Enter vessel name (e.g. Majesty 66, Princess 54)"
                value={formData.yachtName}
                onChange={handleChange}
                required
                className={`w-full text-xs bg-amber-50/50 border rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  errors.yachtName ? 'border-rose-400 bg-rose-50' : 'border-amber-300'
                }`}
              />
              {errors.yachtName && <p className="text-[11px] text-rose-600 mt-1">{errors.yachtName}</p>}
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Selected Vessel Name</label>
              <input
                type="text"
                name="yachtName"
                value={formData.yachtName}
                onChange={handleChange}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-800"
              />
            </div>
          )}

          {/* Text Field to enter VESSEL Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vessel Type (Text Field)
            </label>
            <input
              type="text"
              name="vesselType"
              placeholder="e.g. Luxury Yacht, Speedboat, Catamaran"
              value={formData.vesselType || ''}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Optional Charter Description */}
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Charter Description (Appears in Description column on Invoice)
            </label>
            <input
              type="text"
              name="description"
              placeholder={`Defaults to vessel name ("${formData.yachtName || 'Vessel'}") if left empty`}
              value={formData.description || ''}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sailing Date *</label>
            <input
              type="date"
              name="sailingDate"
              value={formData.sailingDate}
              onChange={handleChange}
              required
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
            <input
              type="text"
              name="duration"
              placeholder="e.g. 2 Hours"
              value={formData.duration}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Number of Guests *</label>
            <input
              type="number"
              min="1"
              max="50"
              name="guests"
              value={formData.guests}
              onChange={handleChange}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sailing Time Slot</label>
            <input
              type="text"
              name="sailingTime"
              list="timeSlots"
              value={formData.sailingTime}
              onChange={handleChange}
              placeholder="e.g. 04:30 PM – 06:30 PM (Sunset Golden Hour)"
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <datalist id="timeSlots">
              {COMMON_TIME_SLOTS.map((slot, i) => (
                <option key={i} value={slot} />
              ))}
            </datalist>
          </div>
        </div>
      </div>

      {/* Financial Breakdown & Calculations */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-amber-600" />
          Booking Amount & Payment Calculations
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Total Booking Amount (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
              <input
                type="number"
                min="0"
                step="500"
                name="totalBookingAmount"
                value={formData.totalBookingAmount}
                onChange={handleChange}
                required
                className="w-full text-xs pl-7 pr-3 py-2 font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            {errors.totalBookingAmount && <p className="text-[11px] text-rose-600 mt-1">{errors.totalBookingAmount}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Advance Received (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
              <input
                type="number"
                min="0"
                step="500"
                name="advanceReceived"
                value={formData.advanceReceived}
                onChange={handleChange}
                className="w-full text-xs pl-7 pr-3 py-2 font-bold text-emerald-700 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            {errors.advanceReceived && <p className="text-[11px] text-rose-600 mt-1">{errors.advanceReceived}</p>}
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Calculated Balance:</span>
              <span className={`font-bold ${calculatedBalance > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                {formatCurrency(calculatedBalance)}
              </span>
            </div>
            <div className="flex justify-between text-xs items-center">
              <span className="text-slate-600">Payment Status:</span>
              <span className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                formData.paymentStatus === 'Fully Paid' 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : formData.paymentStatus === 'Partially Paid' 
                  ? 'bg-amber-100 text-amber-800' 
                  : 'bg-rose-100 text-rose-800'
              }`}>
                {formData.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Auto-generate Receipt option for Advance */}
        {!isEditing && advance > 0 && (
          <div className="mt-4 p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="autoCreateReceiptForAdvance"
                checked={formData.autoCreateReceiptForAdvance}
                onChange={handleChange}
                className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
              />
              <span className="text-xs font-semibold text-amber-950">
                Automatically generate official Payment Receipt for this Advance (₹{advance.toLocaleString('en-IN')})
              </span>
            </label>

            {formData.autoCreateReceiptForAdvance && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-6 pt-1 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-amber-900 mb-1">
                    Advance Payment Method
                  </label>
                  <select
                    name="advancePaymentMethod"
                    value={formData.advancePaymentMethod}
                    onChange={handleChange}
                    className="w-full text-xs bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-slate-800"
                  >
                    <option value="UPI">UPI (GooglePay / PhonePe / Paytm)</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT / IMPS)</option>
                    <option value="Cash">Cash at Jetty</option>
                    <option value="Credit / Debit Card">Credit / Debit Card</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-amber-900 mb-1">
                    Transaction / UTR Reference (Optional)
                  </label>
                  <input
                    type="text"
                    name="advanceTransactionRef"
                    placeholder="e.g. UPI/632890142839/CR"
                    value={formData.advanceTransactionRef}
                    onChange={handleChange}
                    className="w-full text-xs bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-slate-800"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notes */}
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Inclusions / Special Requests</label>
          <textarea
            name="notes"
            rows="2"
            value={formData.notes}
            onChange={handleChange}
            placeholder="e.g. Sunset sail with complimentary refreshments & safety crew."
            className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
          ></textarea>
        </div>
      </div>

      {/* Action Buttons */}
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
          className="px-5 py-2.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded-xl hover:bg-amber-100 transition"
        >
          Preview Invoice
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 text-xs font-bold text-white bg-[#0a1e36] rounded-xl hover:bg-[#122e50] shadow-md transition flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
          {isEditing ? 'Save Changes' : 'Create & Save Invoice'}
        </button>
      </div>
    </form>
  );
}
