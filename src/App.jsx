import React, { useState, useEffect } from 'react';
import html2pdf from 'html2pdf.js';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import InvoiceForm from './components/InvoiceForm';
import ReceiptForm from './components/ReceiptForm';
import InvoiceTemplate from './components/InvoiceTemplate';
import ReceiptTemplate from './components/ReceiptTemplate';
import LivePreviewModal from './components/LivePreviewModal';
import CompanySettingsModal from './components/CompanySettingsModal';
import DocumentSelectorModal from './components/DocumentSelectorModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import { 
  getCompanySettings, 
  getInvoices, 
  getReceipts, 
  getBookings, 
  initializeSeedDataIfNeeded,
  deleteInvoice,
  deleteReceipt,
  getReceiptsByBookingId
} from './utils/storage';
import { ArrowLeft } from 'lucide-react';

export default function App() {
  // Initialize sample data on first run
  useEffect(() => {
    initializeSeedDataIfNeeded();
    refreshAllData();
  }, []);

  const [companySettings, setCompanySettings] = useState(() => getCompanySettings());
  const [invoices, setInvoices] = useState(() => getInvoices());
  const [receipts, setReceipts] = useState(() => getReceipts());
  const [bookings, setBookings] = useState(() => getBookings());

  // Views: 'dashboard' | 'create-invoice' | 'create-receipt' | 'edit-invoice' | 'edit-receipt'
  const [currentView, setCurrentView] = useState('dashboard');
  const [editingDocument, setEditingDocument] = useState(null);
  const [prefilledBookingId, setPrefilledBookingId] = useState(null);

  // Modals state
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [previewState, setPreviewState] = useState({
    isOpen: false,
    documentType: 'invoice',
    documentData: null,
    priorReceipts: []
  });
  const [deleteModalState, setDeleteModalState] = useState({
    isOpen: false,
    documentType: 'invoice',
    document: null
  });

  // Re-fetch all data from localStorage
  const refreshAllData = () => {
    setCompanySettings(getCompanySettings());
    setInvoices(getInvoices());
    setReceipts(getReceipts());
    setBookings(getBookings());
  };

  // Handlers for Views
  const handleOpenSelector = () => {
    setIsSelectorOpen(true);
  };

  const handleSelectDocumentType = (type) => {
    setEditingDocument(null);
    setPrefilledBookingId(null);
    if (type === 'invoice') {
      setCurrentView('create-invoice');
    } else {
      setCurrentView('create-receipt');
    }
  };

  const handleCreateReceiptForBooking = (bookingId = null) => {
    setEditingDocument(null);
    setPrefilledBookingId(bookingId);
    setCurrentView('create-receipt');
  };

  const handleEditInvoice = (inv) => {
    setEditingDocument(inv);
    setCurrentView('edit-invoice');
  };

  const handleEditReceipt = (rec) => {
    setEditingDocument(rec);
    setCurrentView('edit-receipt');
  };

  const handleDocumentSaved = () => {
    refreshAllData();
    setCurrentView('dashboard');
    setEditingDocument(null);
    setPrefilledBookingId(null);
  };

  // Preview Handling
  const handlePreview = (type, data) => {
    const prior = type === 'receipt' ? getReceiptsByBookingId(data.bookingId) : [];
    setPreviewState({
      isOpen: true,
      documentType: type,
      documentData: data,
      priorReceipts: prior
    });
  };

  // Direct Print
  const handlePrint = (type, data) => {
    handlePreview(type, data);
    setTimeout(() => {
      window.print();
    }, 400);
  };

  // Direct Download PDF
  const handleDownloadPdf = async (type, data) => {
    const prior = type === 'receipt' ? getReceiptsByBookingId(data.bookingId) : [];
    setPreviewState({
      isOpen: true,
      documentType: type,
      documentData: data,
      priorReceipts: prior
    });

    setTimeout(async () => {
      const element = document.getElementById('printable-document');
      if (!element) return;
      const isInv = type === 'invoice';
      const num = isInv ? data.invoiceNumber : data.receiptNumber;
      const guest = data.customerName?.replace(/[^a-zA-Z0-9]/g, '_') || 'Guest';

      try {
        if (document.fonts && document.fonts.ready) {
          await document.fonts.ready;
        }
        const opt = {
          margin: 0,
          filename: `${num}_${guest}.pdf`,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
            scrollY: 0,
            scrollX: 0,
            onclone: (clonedDoc) => {
              const docEl = clonedDoc.getElementById('printable-document');
              if (docEl && docEl.parentElement) {
                docEl.parentElement.style.transform = 'none';
                docEl.parentElement.style.transition = 'none';
              }
            }
          },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] }
        };
        await html2pdf().set(opt).from(element).save();
      } catch (e) {
        console.error('Direct download error:', e);
        window.print();
      }
    }, 400);
  };

  // Delete Handling
  const handleDeleteTrigger = (type, doc) => {
    setDeleteModalState({
      isOpen: true,
      documentType: type,
      document: doc
    });
  };

  const handleConfirmDelete = (docNumber) => {
    if (deleteModalState.documentType === 'invoice') {
      deleteInvoice(docNumber);
    } else {
      deleteReceipt(docNumber);
    }
    refreshAllData();
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        companySettings={companySettings}
        onOpenCreateSelector={handleOpenSelector}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onDataRefresh={refreshAllData}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back button if in create/edit view */}
        {currentView !== 'dashboard' && (
          <div className="mb-4">
            <button
              type="button"
              onClick={() => {
                setCurrentView('dashboard');
                setEditingDocument(null);
                setPrefilledBookingId(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-300 shadow-sm transition"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        )}

        {/* View Routing */}
        {currentView === 'dashboard' && (
          <Dashboard
            invoices={invoices}
            receipts={receipts}
            bookings={bookings}
            companySettings={companySettings}
            onCreateInvoice={() => setCurrentView('create-invoice')}
            onCreateReceipt={handleCreateReceiptForBooking}
            onEditInvoice={handleEditInvoice}
            onEditReceipt={handleEditReceipt}
            onDeleteDocument={handleDeleteTrigger}
            onPreviewDocument={handlePreview}
            onDownloadPdfDocument={handleDownloadPdf}
            onPrintDocument={handlePrint}
          />
        )}

        {currentView === 'create-invoice' && (
          <InvoiceForm
            onSave={handleDocumentSaved}
            onCancel={() => setCurrentView('dashboard')}
            onPreview={(data) => handlePreview('invoice', data)}
          />
        )}

        {currentView === 'edit-invoice' && (
          <InvoiceForm
            initialInvoice={editingDocument}
            onSave={handleDocumentSaved}
            onCancel={() => setCurrentView('dashboard')}
            onPreview={(data) => handlePreview('invoice', data)}
          />
        )}

        {currentView === 'create-receipt' && (
          <ReceiptForm
            prefilledBookingId={prefilledBookingId}
            onSave={handleDocumentSaved}
            onCancel={() => setCurrentView('dashboard')}
            onPreview={(data) => handlePreview('receipt', data)}
          />
        )}

        {currentView === 'edit-receipt' && (
          <ReceiptForm
            initialReceipt={editingDocument}
            onSave={handleDocumentSaved}
            onCancel={() => setCurrentView('dashboard')}
            onPreview={(data) => handlePreview('receipt', data)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <strong>Bombay Yacht Sailing</strong> • Luxury Yacht Charters & Experiences • Jetty 5, Gateway of India, Mumbai
          </div>
          <div className="text-slate-400">
            Helpline: {companySettings.phone1} | {companySettings.email}
          </div>
        </div>
      </footer>

      {/* Modals */}
      <DocumentSelectorModal
        isOpen={isSelectorOpen}
        onClose={() => setIsSelectorOpen(false)}
        onSelectType={handleSelectDocumentType}
      />

      <CompanySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentSettings={companySettings}
        onSave={(updated) => {
          setCompanySettings(updated);
          refreshAllData();
        }}
      />

      <LivePreviewModal
        isOpen={previewState.isOpen}
        onClose={() => setPreviewState(prev => ({ ...prev, isOpen: false }))}
        documentType={previewState.documentType}
        documentData={previewState.documentData}
        companySettings={companySettings}
        priorReceipts={previewState.priorReceipts}
      />

      <DeleteConfirmModal
        isOpen={deleteModalState.isOpen}
        onClose={() => setDeleteModalState(prev => ({ ...prev, isOpen: false }))}
        document={deleteModalState.document}
        documentType={deleteModalState.documentType}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
