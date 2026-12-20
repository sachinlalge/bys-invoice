import React, { useState, useMemo } from 'react';
import { 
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
import { 
  calculateInvoiceTotals, 
  resolveInvoicePricing, 
  parseNonNegativeAmount 
} from '../utils/calculations.js';
import { 
  Anchor, 
  DollarSign, 
  FileText, 
  User, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Layers,
  AlertCircle
} from 'lucide-react';

const COMMON_TIME_SLOTS = [
  '07:00 AM – 09:00 AM (Morning Breeze Sail)',
  '09:30 AM – 11:30 AM (Mid-Morning Cruise)',
  '02:00 PM – 04:00 PM (Afternoon Harbor Sail)',
  '04:30 PM – 06:30 PM (Sunset Golden Hour Sail)',
  '06:45 PM – 08:45 PM (Twilight City Lights Sail)',
  '09:00 PM – 11:00 PM (Late Night Mumbai Harbor Cruise)'
];

const STANDARD_YACHT_NAMES = POPULAR_YACHTS.map(y => y.name);

function createEmptyAddon(index = 0) {
  return {
    id: `addon-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${index}`,
    name: '',
    details: '',
    amount: ''
  };
}

export default function InvoiceForm({ initialInvoice = null, onSave, onCancel, onPreview }) {
  const isEditing = !!initialInvoice;
  const currentYear = getCurrentYear();
  const [originalInvoiceNumber] = useState(() => initialInvoice?.invoiceNumber || '');
  const [initialAutoInvoiceNumber] = useState(() =>
    initialInvoice ? '' : peekNextDocumentNumber('invoice', currentYear)
  );

  const [formData, setFormData] = useState(() => {
    if (initialInvoice) {
      const isKnown = STANDARD_YACHT_NAMES.includes(initialInvoice.yachtName);
      const resolved = resolveInvoicePricing(initialInvoice);
      return {
        ...initialInvoice,
        vesselType: initialInvoice.vesselType || (isKnown ? POPULAR_YACHTS.find(y => y.name === initialInvoice.yachtName)?.type : 'Luxury Yacht'),
        description: initialInvoice.description || '',
        charterBaseAmount: resolved.charterBaseAmount,
        additionalItems: resolved.additionalItems.map((item, idx) => ({
          id: item.id || `addon-init-${idx}`,
          name: item.name,
          details: item.details,
          amount: item.amount
        })),
        advanceReceived: resolved.advanceReceived,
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
      charterBaseAmount: 35000,
      additionalItems: [],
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
  const [itemErrors, setItemErrors] = useState({});

  // Single source of truth for live calculations
  const pricing = useMemo(() => {
    return calculateInvoiceTotals({
      charterBaseAmount: formData.charterBaseAmount,
      additionalItems: formData.additionalItems,
      advanceReceived: formData.advanceReceived
    });
  }, [formData.charterBaseAmount, formData.additionalItems, formData.advanceReceived]);

  const {
    charterBaseAmount,
    additionalItemsTotal,
    totalBookingAmount: total,
    advanceReceived: advance,
    balanceDue: calculatedBalance,
    overpaymentAmount,
    isOverpaid,
    paymentStatus
  } = pricing;

  // Builds the unified invoice object for both Preview and Save
  const buildInvoicePayload = (overrideNumbers = {}) => {
    const cleanItems = (formData.additionalItems || []).map((item, idx) => ({
      id: item.id || `addon-${idx + 1}`,
      name: (item.name || '').trim(),
      details: (item.details || '').trim(),
      amount: parseNonNegativeAmount(item.amount)
    }));

    const calculated = calculateInvoiceTotals({
      charterBaseAmount: formData.charterBaseAmount,
      additionalItems: cleanItems,
      advanceReceived: formData.advanceReceived
    });

    return {
      ...formData,
      ...overrideNumbers,
      invoiceNumber: (overrideNumbers.invoiceNumber ?? formData.invoiceNumber ?? '').trim(),
      bookingId: (overrideNumbers.bookingId ?? formData.bookingId ?? '').trim(),
      yachtName: (formData.yachtName || '').trim(),
      vesselType: (formData.vesselType || '').trim(),
      description: (formData.description || '').trim(),
      notes: formData.notes ?? '',
      charterBaseAmount: calculated.charterBaseAmount,
      additionalItems: calculated.additionalItems,
      additionalItemsTotal: calculated.additionalItemsTotal,
      totalBookingAmount: calculated.totalBookingAmount,
      advanceReceived: calculated.advanceReceived,
      remainingBalance: calculated.balanceDue,
      balanceDue: calculated.balanceDue,
      overpaymentAmount: calculated.overpaymentAmount,
      paymentStatus: calculated.paymentStatus
    };
  };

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

  const handleAddAddon = () => {
    setFormData(prev => ({
      ...prev,
      additionalItems: [...(prev.additionalItems || []), createEmptyAddon((prev.additionalItems || []).length)]
    }));
  };

  const handleAddonChange = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      additionalItems: (prev.additionalItems || []).map(item =>
        item.id === id ? { ...item, [field]: value } : item
      )
    }));
    if (itemErrors[id]?.[field]) {
      setItemErrors(prev => ({
        ...prev,
        [id]: { ...(prev[id] || {}), [field]: null }
      }));
    }
  };

  const handleRemoveAddon = (id) => {
    setFormData(prev => ({
      ...prev,
      additionalItems: (prev.additionalItems || []).filter(item => item.id !== id)
    }));
    if (itemErrors[id]) {
      setItemErrors(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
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
    const newItemErrors = {};

    const trimmedInvoiceNumber = (formData.invoiceNumber || '').trim();
    if (!trimmedInvoiceNumber) {
      newErrors.invoiceNumber = 'Invoice Number is required';
    } else {
      const duplicate = getInvoices().some(
        inv =>
          inv.invoiceNumber === trimmedInvoiceNumber &&
          (!isEditing || inv.invoiceNumber !== originalInvoiceNumber)
      );
      if (duplicate) {
        newErrors.invoiceNumber = 'An invoice with this number already exists';
      }
    }

    if (!formData.bookingId.trim()) newErrors.bookingId = 'Booking Reference ID is required';
    if (!formData.customerName.trim()) newErrors.customerName = 'Customer Name is required';
    if (!formData.customerPhone.trim()) newErrors.customerPhone = 'Customer Phone is required';
    if (!formData.yachtName.trim() || formData.yachtName === 'Custom Yacht' || formData.yachtName === 'Custom / Other Vessel') {
      newErrors.yachtName = 'Please enter a valid Yacht / Vessel Name';
    }
    if (!formData.sailingDate) newErrors.sailingDate = 'Sailing Date is required';

    // Charter base amount validation
    const rawBase = String(formData.charterBaseAmount ?? '').trim();
    const numericBase = Number(rawBase);
    if (rawBase === '' || !Number.isFinite(numericBase) || numericBase < 0) {
      newErrors.charterBaseAmount = 'Charter Base Amount must be a valid non-negative number';
    }

    // Additional items validation
    (formData.additionalItems || []).forEach(item => {
      const rowErr = {};
      if (!String(item.name || '').trim()) {
        rowErr.name = 'Item Name is required';
      }
      const rawAmt = String(item.amount ?? '').trim();
      const numAmt = Number(rawAmt);
      if (rawAmt === '' || !Number.isFinite(numAmt) || numAmt < 0) {
        rowErr.amount = 'Enter a valid non-negative amount';
      }
      if (Object.keys(rowErr).length > 0) {
        newItemErrors[item.id] = rowErr;
      }
    });

    if (total <= 0) {
      newErrors.totalBookingAmount = 'Total Booking Amount must be greater than ₹0';
    }

    const rawAdvance = String(formData.advanceReceived ?? '').trim();
    const numericAdvance = rawAdvance === '' ? 0 : Number(rawAdvance);
    if (!Number.isFinite(numericAdvance) || numericAdvance < 0) {
      newErrors.advanceReceived = 'Advance received cannot be negative';
    }

    setErrors(newErrors);
    setItemErrors(newItemErrors);
    return Object.keys(newErrors).length === 0 && Object.keys(newItemErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const finalInvoiceNumber = (formData.invoiceNumber || '').trim();
    const finalBookingId = (formData.bookingId || '').trim();

    if (!isEditing) {
      if (finalInvoiceNumber === initialAutoInvoiceNumber) {
        consumeNextDocumentNumber('invoice', currentYear);
      } else {
        syncCounterWithDocumentNumber('invoice', finalInvoiceNumber);
      }
      syncCounterWithDocumentNumber('booking', finalBookingId);
    } else {
      syncCounterWithDocumentNumber('invoice', finalInvoiceNumber);
    }

    const invoiceToSave = {
      ...buildInvoicePayload({
        invoiceNumber: finalInvoiceNumber,
        bookingId: finalBookingId
      }),
      updatedAt: new Date().toISOString(),
      createdAt: formData.createdAt || new Date().toISOString()
    };

    // Save to invoices
    const allInvoices = getInvoices();
    let updatedInvoices;
    if (isEditing) {
      updatedInvoices = allInvoices.map(inv => inv.invoiceNumber === originalInvoiceNumber ? invoiceToSave : inv);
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
      charterBaseAmount: invoiceToSave.charterBaseAmount,
      additionalItems: invoiceToSave.additionalItems,
      additionalItemsTotal: invoiceToSave.additionalItemsTotal,
      totalBookingAmount: invoiceToSave.totalBookingAmount,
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
        totalBookingAmount: invoiceToSave.totalBookingAmount,
        remainingBalance: invoiceToSave.remainingBalance,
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
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
              onClick={() => onPreview && onPreview(buildInvoicePayload())}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
            >
              Live Preview
            </button>
          </div>
        </div>

        {/* Invoice & Booking Identifiers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Number *</label>
            <input
              type="text"
              name="invoiceNumber"
              value={formData.invoiceNumber}
              onChange={handleChange}
              placeholder="e.g. BYS-INV-2026-002"
              required
              className={`w-full text-xs font-mono bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                errors.invoiceNumber ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
              }`}
            />
            {errors.invoiceNumber && <p className="text-[11px] text-rose-600 mt-1">{errors.invoiceNumber}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Booking Reference ID *</label>
            <input
              type="text"
              name="bookingId"
              value={formData.bookingId}
              onChange={handleChange}
              required
              className={`w-full text-xs font-mono bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                errors.bookingId ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
              }`}
            />
            {errors.bookingId && <p className="text-[11px] text-rose-600 mt-1">{errors.bookingId}</p>}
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
                placeholder="Enter vessel name (e.g. Lagoon (Catamaran), Majesty 66)"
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
              placeholder={`e.g. Private ${formData.yachtName || 'Yacht'} Charter`}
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
              className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                errors.sailingDate ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
              }`}
            />
            {errors.sailingDate && <p className="text-[11px] text-rose-600 mt-1">{errors.sailingDate}</p>}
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
              max="500"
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

      {/* ADDITIONAL ITEMS / ADD-ONS */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              ADDITIONAL ITEMS / ADD-ONS
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add itemized services or extra charges (e.g. Speed Boat, Sound System, Decor). Leave empty if none.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddAddon}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0a1e36] bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition shadow-sm"
          >
            <span>+ Add Item</span>
          </button>
        </div>

        {(formData.additionalItems || []).length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center bg-slate-50/70">
            <p className="text-xs text-slate-500">
              No additional items added. Click <span className="font-semibold text-slate-700">+ Add Item</span> if you want to include priced add-ons on this invoice.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Desktop Column Labels */}
            <div className="hidden md:grid md:grid-cols-12 gap-3 px-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <div className="md:col-span-4">Item Name *</div>
              <div className="md:col-span-5">Description / Details</div>
              <div className="md:col-span-2">Amount (₹) *</div>
              <div className="md:col-span-1 text-center">Remove</div>
            </div>

            {formData.additionalItems.map((item, idx) => {
              const rowErr = itemErrors[item.id] || {};
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-3 rounded-xl bg-slate-50/80 border border-slate-200"
                >
                  <div className="md:col-span-4">
                    <label className="block md:hidden text-[11px] font-semibold text-slate-700 mb-1">
                      Item Name #{idx + 1} *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Speed Boat Add-on"
                      value={item.name}
                      onChange={(e) => handleAddonChange(item.id, 'name', e.target.value)}
                      className={`w-full text-xs bg-white border rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        rowErr.name ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                      }`}
                    />
                    {rowErr.name && <p className="text-[11px] text-rose-600 mt-1">{rowErr.name}</p>}
                  </div>

                  <div className="md:col-span-5">
                    <label className="block md:hidden text-[11px] font-semibold text-slate-700 mb-1">
                      Description / Details (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Additional boat activity"
                      value={item.details}
                      onChange={(e) => handleAddonChange(item.id, 'details', e.target.value)}
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block md:hidden text-[11px] font-semibold text-slate-700 mb-1">
                      Amount (₹) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={item.amount}
                        onChange={(e) => handleAddonChange(item.id, 'amount', e.target.value)}
                        className={`w-full text-xs pl-7 pr-2.5 py-2 font-semibold text-slate-900 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                          rowErr.amount ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                        }`}
                      />
                    </div>
                    {rowErr.amount && <p className="text-[11px] text-rose-600 mt-1">{rowErr.amount}</p>}
                  </div>

                  <div className="md:col-span-1 flex items-center justify-end md:justify-center pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleRemoveAddon(item.id)}
                      aria-label={`Remove ${item.name || `item ${idx + 1}`}`}
                      title="Remove item"
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="md:hidden">Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-end pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-600 mr-2">Additional Items Total:</span>
              <span className="font-bold text-slate-900 text-sm">{formatCurrency(additionalItemsTotal)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Financial Breakdown & Payment Calculations */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-amber-600" />
          Booking Amount & Payment Calculations
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
          {/* Charter Base Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Charter Base Amount (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
              <input
                type="number"
                min="0"
                step="any"
                name="charterBaseAmount"
                value={formData.charterBaseAmount}
                onChange={handleChange}
                required
                className={`w-full text-xs pl-7 pr-3 py-2 font-bold text-slate-900 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  errors.charterBaseAmount ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                }`}
              />
            </div>
            {errors.charterBaseAmount && <p className="text-[11px] text-rose-600 mt-1">{errors.charterBaseAmount}</p>}
          </div>

          {/* Additional Items Total (Read-only) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Items Total (₹)
            </label>
            <div className="w-full text-xs px-3 py-2 font-bold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg select-none">
              {formatCurrency(additionalItemsTotal)}
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Auto-summed from add-ons</p>
          </div>

          {/* Total Booking Amount (Calculated Read-only) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Total Booking Amount (₹)
            </label>
            <input
              type="text"
              readOnly
              tabIndex={-1}
              value={formatCurrency(total)}
              aria-label="Total Booking Amount"
              className={`w-full text-xs px-3 py-2 font-extrabold text-[#0a1e36] bg-amber-50/70 border rounded-lg cursor-not-allowed focus:outline-none ${
                errors.totalBookingAmount ? 'border-rose-400' : 'border-amber-300'
              }`}
            />
            {errors.totalBookingAmount ? (
              <p className="text-[11px] text-rose-600 mt-1">{errors.totalBookingAmount}</p>
            ) : (
              <p className="text-[10px] text-slate-500 mt-1">Charter Base + Additional Items</p>
            )}
          </div>

          {/* Advance Received */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Advance Received (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-slate-400 font-semibold text-xs">₹</span>
              <input
                type="number"
                min="0"
                step="any"
                name="advanceReceived"
                value={formData.advanceReceived}
                onChange={handleChange}
                className={`w-full text-xs pl-7 pr-3 py-2 font-bold text-emerald-700 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  errors.advanceReceived ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                }`}
              />
            </div>
            {errors.advanceReceived && <p className="text-[11px] text-rose-600 mt-1">{errors.advanceReceived}</p>}
          </div>
        </div>

        {/* Summary Card */}
        <div className="mt-5 p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs items-center">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Charter Base</span>
              <span className="font-bold text-slate-900 text-sm">{formatCurrency(charterBaseAmount)}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Additional Items</span>
              <span className="font-bold text-slate-900 text-sm">{formatCurrency(additionalItemsTotal)}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total Booking</span>
              <span className="font-extrabold text-[#0a1e36] text-sm">{formatCurrency(total)}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Advance Received</span>
              <span className="font-bold text-emerald-700 text-sm">{formatCurrency(advance)}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Balance Due</span>
              <span className={`font-bold text-sm ${calculatedBalance > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                {formatCurrency(calculatedBalance)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold mb-1">Payment Status</span>
              <span className={`inline-block font-semibold px-2.5 py-0.5 rounded-full text-[11px] ${
                paymentStatus === 'Fully Paid' 
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                  : paymentStatus === 'Partially Paid' 
                  ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}>
                {paymentStatus}
              </span>
            </div>
          </div>

          {isOverpaid && (
            <div className="mt-3 pt-2.5 border-t border-amber-200 flex items-center gap-2 text-xs text-amber-900 bg-amber-50 px-3 py-2 rounded-lg border">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>
                Overpayment detected: Advance received exceeds Total Booking Amount by{' '}
                <strong>{formatCurrency(overpaymentAmount)}</strong>. Balance Due is capped at {formatCurrency(0)}.
              </span>
            </div>
          )}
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
                Automatically generate official Payment Receipt for this Advance ({formatCurrency(advance)})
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

        {/* Notes (Strictly non-priced information) */}
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Notes / Inclusions / Special Requests
          </label>
          <textarea
            name="notes"
            rows="2"
            value={formData.notes}
            onChange={handleChange}
            placeholder="e.g. Food and refreshments, decor preferences, or special guest requests (does not affect pricing)."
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
          onClick={() => onPreview && onPreview(buildInvoicePayload())}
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
