import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Receipt, 
  Search, 
  Filter, 
  Plus, 
  Eye, 
  Download, 
  Printer, 
  Edit3, 
  Trash2, 
  Anchor, 
  Calendar, 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Layers,
  ChevronRight,
  TrendingUp,
  CreditCard
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import { calculateBookingPayments, resolveInvoicePricing } from '../utils/calculations';

export default function Dashboard({
  invoices,
  receipts,
  bookings,
  companySettings,
  onCreateInvoice,
  onCreateReceipt,
  onEditInvoice,
  onEditReceipt,
  onDeleteDocument,
  onPreviewDocument,
  onDownloadPdfDocument,
  onPrintDocument,
}) {
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'invoices' | 'receipts' | 'ledger'
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [yachtFilter, setYachtFilter] = useState('ALL');

  // Compute overall KPI metrics
  const totalInvoiced = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + resolveInvoicePricing(inv).totalBookingAmount, 0);
  }, [invoices]);

  const totalReceiptsReceived = useMemo(() => {
    return receipts.reduce((sum, rec) => sum + (Number(rec.amountReceived) || 0), 0);
  }, [receipts]);

  const totalOutstanding = useMemo(() => {
    return Math.max(0, totalInvoiced - totalReceiptsReceived);
  }, [totalInvoiced, totalReceiptsReceived]);

  // Combined documents list with unified metadata
  const unifiedDocuments = useMemo(() => {
    const invDocs = invoices.map(inv => {
      const pricing = resolveInvoicePricing(inv);
      return {
        id: inv.invoiceNumber,
        docType: 'invoice',
        number: inv.invoiceNumber,
        bookingId: inv.bookingId,
        date: inv.invoiceDate,
        customerName: inv.customerName,
        customerPhone: inv.customerPhone,
        yachtName: inv.yachtName,
        amount: pricing.totalBookingAmount,
        secondaryAmount: pricing.advanceReceived,
        balance: pricing.balanceDue,
        status: pricing.paymentStatus,
        raw: inv
      };
    });

    const recDocs = receipts.map(rec => ({
      id: rec.receiptNumber,
      docType: 'receipt',
      number: rec.receiptNumber,
      bookingId: rec.bookingId,
      date: rec.paymentDate,
      customerName: rec.customerName,
      customerPhone: rec.customerPhone,
      yachtName: rec.yachtName,
      amount: Number(rec.amountReceived) || 0,
      secondaryAmount: null,
      balance: Number(rec.remainingBalance) || 0,
      paymentMethod: rec.paymentMethod || 'UPI',
      status: 'Confirmed',
      raw: rec
    }));

    // Sort by date descending
    return [...invDocs, ...recDocs].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [invoices, receipts]);

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    return unifiedDocuments.filter(doc => {
      // Tab filter
      if (activeTab === 'invoices' && doc.docType !== 'invoice') return false;
      if (activeTab === 'receipts' && doc.docType !== 'receipt') return false;

      // Status filter
      if (statusFilter !== 'ALL') {
        if (doc.docType === 'invoice' && doc.status !== statusFilter) return false;
      }

      // Yacht filter
      if (yachtFilter !== 'ALL' && doc.yachtName !== yachtFilter) return false;

      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchNumber = doc.number?.toLowerCase().includes(q);
        const matchBooking = doc.bookingId?.toLowerCase().includes(q);
        const matchName = doc.customerName?.toLowerCase().includes(q);
        const matchPhone = doc.customerPhone?.toLowerCase().includes(q);
        const matchYacht = doc.yachtName?.toLowerCase().includes(q);
        return matchNumber || matchBooking || matchName || matchPhone || matchYacht;
      }

      return true;
    });
  }, [unifiedDocuments, activeTab, statusFilter, yachtFilter, searchTerm]);

  // Unique yachts for filter
  const uniqueYachts = useMemo(() => {
    const set = new Set();
    unifiedDocuments.forEach(d => {
      if (d.yachtName) set.add(d.yachtName);
    });
    return Array.from(set);
  }, [unifiedDocuments]);

  // Bookings with multiple receipts breakdown
  const bookingLedgers = useMemo(() => {
    return bookings.map(bkg => {
      const relatedReceipts = receipts.filter(r => r.bookingId === bkg.bookingId);
      const invoice = invoices.find(i => i.bookingId === bkg.bookingId);
      const totalAmount = Number(bkg.totalBookingAmount) || Number(invoice?.totalBookingAmount) || 0;
      const totalReceived = relatedReceipts.reduce((sum, r) => sum + (Number(r.amountReceived) || 0), 0);
      const balance = Math.max(0, totalAmount - totalReceived);
      
      let status = 'Unpaid';
      if (totalReceived >= totalAmount && totalAmount > 0) {
        status = 'Fully Paid';
      } else if (totalReceived > 0) {
        status = 'Partially Paid';
      }

      return {
        booking: bkg,
        invoice,
        receipts: relatedReceipts,
        totalAmount,
        totalReceived,
        balance,
        status
      };
    });
  }, [bookings, invoices, receipts]);

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Invoiced */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Invoiced
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-display text-[#0a1e36]">
            {formatCurrency(totalInvoiced)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {invoices.length} Booking {invoices.length === 1 ? 'Invoice' : 'Invoices'}
          </p>
        </div>

        {/* Total Receipts */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Payments Received
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-display text-emerald-800">
            {formatCurrency(totalReceiptsReceived)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Across {receipts.length} Official {receipts.length === 1 ? 'Receipt' : 'Receipts'}
          </p>
        </div>

        {/* Outstanding Balance */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Outstanding Balance
            </span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-2 text-2xl font-bold font-display ${totalOutstanding > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
            {formatCurrency(totalOutstanding)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Pending charter receivables
          </p>
        </div>

        {/* Active Charters */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Charters
            </span>
            <div className="p-2 bg-[#0a1e36]/10 text-[#0a1e36] rounded-xl">
              <Anchor className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-display text-[#0a1e36]">
            {bookings.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Registered Yacht Bookings
          </p>
        </div>
      </div>

      {/* Tabs & Search Filter Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-3 gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'all'
                  ? 'bg-[#0a1e36] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>All Documents ({unifiedDocuments.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('invoices')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'invoices'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Booking Invoices ({invoices.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('receipts')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'receipts'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Payment Receipts ({receipts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'ledger'
                  ? 'bg-indigo-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-amber-400" />
              <span>Multi-Receipt Bookings Ledger ({bookingLedgers.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateInvoice}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 transition flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-amber-700" />
              <span>+ Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateReceipt()}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200 transition flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-700" />
              <span>+ Receipt</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Bar (Visible for documents tabs) */}
        {activeTab !== 'ledger' && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            {/* Search Input */}
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by Customer, Phone, Yacht, Invoice or Receipt No, Booking Ref..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* Status Filter */}
            <div className="sm:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Payment Statuses</option>
                <option value="Fully Paid">Fully Paid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>

            {/* Yacht Filter */}
            <div className="sm:col-span-3">
              <select
                value={yachtFilter}
                onChange={(e) => setYachtFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">All Vessels / Yachts</option>
                {uniqueYachts.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {/* Reset Filters */}
            <div className="sm:col-span-1 flex items-center justify-end">
              {(searchTerm || statusFilter !== 'ALL' || yachtFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('ALL');
                    setYachtFilter('ALL');
                  }}
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition"
                  title="Clear Filters"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {activeTab === 'ledger' ? (
        /* Multi-Receipt Bookings Ledger View */
        <div className="space-y-4">
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-xs text-indigo-950 flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-indigo-700 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm">Multiple Payment Receipts per Charter Booking</h4>
              <p className="mt-0.5 text-indigo-900">
                Each booking can have multiple payment receipts (e.g. 50% advance booking deposit + 50% balance settlement).
                The remaining balance is computed accurately and payments are never counted twice.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {bookingLedgers.map((ledger) => (
              <div 
                key={ledger.booking.bookingId} 
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:border-slate-300 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold bg-[#0a1e36] text-amber-300 px-2.5 py-1 rounded-md">
                        {ledger.booking.bookingId}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">
                        {ledger.booking.customerName}
                      </h3>
                      <span className="text-xs text-slate-500">
                        • {ledger.booking.customerPhone}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-600">
                      <span className="flex items-center gap-1 font-semibold text-[#0a1e36]">
                        <Anchor className="w-3.5 h-3.5 text-amber-600" />
                        {ledger.booking.yachtName}
                      </span>
                      <span>•</span>
                      <span>{formatDate(ledger.booking.sailingDate)}</span>
                      <span>•</span>
                      <span>{ledger.booking.sailingTime || '2 Hours'}</span>
                      <span>•</span>
                      <span>{ledger.booking.guests || 4} Guests</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      ledger.status === 'Fully Paid'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : ledger.status === 'Partially Paid'
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}>
                      {ledger.status}
                    </span>

                    <button
                      type="button"
                      onClick={() => onCreateReceipt(ledger.booking.bookingId)}
                      className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-sm transition flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Issue Payment Receipt</span>
                    </button>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 bg-slate-50/70 rounded-xl px-4 my-3 text-xs">
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] block">Total Charter Amount</span>
                    <span className="font-bold text-slate-900 text-sm">{formatCurrency(ledger.totalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] block">Total Received to Date</span>
                    <span className="font-bold text-emerald-700 text-sm">{formatCurrency(ledger.totalReceived)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] block">Remaining Balance</span>
                    <span className={`font-bold text-sm ${ledger.balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {formatCurrency(ledger.balance)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 uppercase text-[10px] block">Receipts Count</span>
                    <span className="font-bold text-slate-800 text-sm">{ledger.receipts.length} Payment Receipts</span>
                  </div>
                </div>

                {/* Receipts list for this booking */}
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Payment Receipts Log
                  </h4>

                  {ledger.receipts.length > 0 ? (
                    <div className="space-y-2">
                      {ledger.receipts.map((rec) => (
                        <div 
                          key={rec.receiptNumber}
                          className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-emerald-900 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              {rec.receiptNumber}
                            </span>
                            <span className="text-slate-600">
                              Date: <strong className="text-slate-800">{formatDate(rec.paymentDate)}</strong>
                            </span>
                            <span className="text-slate-500">•</span>
                            <span className="text-slate-600">
                              Via: <span className="font-semibold text-slate-800">{rec.paymentMethod}</span>
                              {rec.transactionRef && <span className="font-mono text-slate-500 text-[11px] ml-1">({rec.transactionRef})</span>}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-bold text-emerald-700 text-sm">
                              +{formatCurrency(rec.amountReceived)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onPreviewDocument('receipt', rec)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                              title="Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadPdfDocument('receipt', rec)}
                              className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No payment receipts issued yet for this booking. Click "Issue Payment Receipt" above.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Unified Documents Table */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {filteredDocuments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0a1e36] text-white">
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider">Document No</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider">Date</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider">Guest & Contact</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider">Yacht</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider text-center">Status / Method</th>
                    <th className="py-3 px-4 font-semibold uppercase text-[10px] tracking-wider text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredDocuments.map((doc) => {
                    const isInv = doc.docType === 'invoice';
                    return (
                      <tr 
                        key={doc.id}
                        className="hover:bg-slate-50/80 transition group"
                      >
                        {/* Doc Number & Type */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className={`p-1.5 rounded-lg ${
                              isInv ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                            }`}>
                              {isInv ? <FileText className="w-4 h-4" /> : <Receipt className="w-4 h-4" />}
                            </span>
                            <div>
                              <span className="font-mono font-bold text-slate-900 block">
                                {doc.number}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Ref: {doc.bookingId}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {formatDate(doc.date)}
                        </td>

                        {/* Customer */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{doc.customerName}</div>
                          <div className="text-slate-500 text-[11px]">{doc.customerPhone || '—'}</div>
                        </td>

                        {/* Yacht */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0a1e36]">
                            <Anchor className="w-3.5 h-3.5 text-amber-600" />
                            {doc.yachtName}
                          </span>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4 text-right">
                          <div className={`font-bold text-sm ${isInv ? 'text-slate-900' : 'text-emerald-700'}`}>
                            {formatCurrency(doc.amount)}
                          </div>
                          {isInv && doc.secondaryAmount > 0 && (
                            <div className="text-[10px] text-slate-500">
                              Adv: {formatCurrency(doc.secondaryAmount)}
                            </div>
                          )}
                          {isInv && (
                            <div className={`text-[10px] font-semibold ${doc.balance > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                              Bal: {formatCurrency(doc.balance)}
                            </div>
                          )}
                        </td>

                        {/* Status / Method */}
                        <td className="py-3.5 px-4 text-center">
                          {isInv ? (
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              doc.status === 'Fully Paid'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : doc.status === 'Partially Paid'
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : 'bg-rose-100 text-rose-800 border border-rose-300'
                            }`}>
                              {doc.status}
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {doc.paymentMethod}
                            </span>
                          )}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {/* Live Preview */}
                            <button
                              type="button"
                              onClick={() => onPreviewDocument(doc.docType, doc.raw)}
                              className="p-1.5 text-slate-600 hover:text-[#0a1e36] hover:bg-slate-200 rounded-lg transition"
                              title="Live A4 Preview"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Download PDF */}
                            <button
                              type="button"
                              onClick={() => onDownloadPdfDocument(doc.docType, doc.raw)}
                              className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </button>

                            {/* Print */}
                            <button
                              type="button"
                              onClick={() => onPrintDocument(doc.docType, doc.raw)}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition"
                              title="Print Document"
                            >
                              <Printer className="w-4 h-4" />
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => isInv ? onEditInvoice(doc.raw) : onEditReceipt(doc.raw)}
                              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => onDeleteDocument(doc.docType, doc.raw)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Delete (Retired Number)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            {/* If Invoice and not fully paid, quick shortcut to issue receipt */}
                            {isInv && doc.balance > 0 && (
                              <button
                                type="button"
                                onClick={() => onCreateReceipt(doc.bookingId)}
                                className="ml-1 px-2 py-1 text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 rounded-md transition"
                                title="Issue Payment Receipt against this booking"
                              >
                                + Receipt
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center text-slate-500">
              <Layers className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-700">No documents found matching criteria</p>
              <p className="text-xs text-slate-400 mt-1">Try modifying your search or filters, or create a new document.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
