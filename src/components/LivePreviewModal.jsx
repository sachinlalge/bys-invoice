import React, { useRef, useState } from 'react';
import html2pdf from 'html2pdf.js';
import { Download, Printer, X, ZoomIn, ZoomOut, Check, Sparkles } from 'lucide-react';
import InvoiceTemplate from './InvoiceTemplate';
import ReceiptTemplate from './ReceiptTemplate';

export default function LivePreviewModal({ isOpen, onClose, documentType, documentData, companySettings, priorReceipts = [] }) {
  if (!isOpen || !documentData) return null;

  const [scale, setScale] = useState(0.9);
  const [isExporting, setIsExporting] = useState(false);
  const printAreaRef = useRef(null);

  const isInvoice = documentType === 'invoice';
  const docNumber = isInvoice ? documentData.invoiceNumber : documentData.receiptNumber;
  const customerName = documentData.customerName?.replace(/[^a-zA-Z0-9]/g, '_') || 'Guest';
  const fileName = `${docNumber}_${customerName}.pdf`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    const element = document.getElementById('printable-document');
    if (!element) return;

    setIsExporting(true);
    const prevScale = scale;
    // Reset scale to 1 for crisp unscaled 1:1 canvas rasterization
    setScale(1);
    await new Promise(r => setTimeout(r, 120));

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const opt = {
        margin: 0,
        filename: fileName,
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
    } catch (err) {
      console.error('PDF export failed:', err);
      // Fallback to print dialog
      alert('Could not generate direct PDF file. Opening print dialog as fallback.');
      window.print();
    } finally {
      setScale(prevScale);
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="relative bg-slate-100 w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[96vh] overflow-hidden">
        {/* Modal Top Bar */}
        <div className="bg-[#0a1e36] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-amber-600/40">
          <div className="flex items-center gap-3">
            <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
              isInvoice ? 'bg-slate-200 text-slate-900' : 'bg-emerald-400 text-slate-900'
            }`}>
              {isInvoice ? 'Invoice Preview' : 'Payment Receipt Preview'}
            </span>
            <span className="font-mono text-sm text-slate-200">{docNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Scale controls */}
            <div className="hidden sm:flex items-center bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs mr-2">
              <button
                type="button"
                onClick={() => setScale(s => Math.max(0.6, s - 0.1))}
                className="p-1 hover:text-amber-400 text-slate-300"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 font-mono text-[11px] text-slate-400">{Math.round(scale * 100)}%</span>
              <button
                type="button"
                onClick={() => setScale(s => Math.min(1.2, s + 0.1))}
                className="p-1 hover:text-amber-400 text-slate-300"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-600 flex items-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print</span>
            </button>

            {/* Download PDF Button */}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 shadow transition disabled:opacity-50"
            >
              {isExporting ? (
                <span>Generating PDF...</span>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Container */}
        <div className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center bg-slate-800/40">
          <div
            ref={printAreaRef}
            style={{
              transform: isExporting ? 'none' : `scale(${scale})`,
              transformOrigin: 'top center',
              transition: isExporting ? 'none' : 'transform 0.15s ease-out'
            }}
          >
            {isInvoice ? (
              <InvoiceTemplate
                invoice={documentData}
                companySettings={companySettings}
              />
            ) : (
              <ReceiptTemplate
                receipt={documentData}
                companySettings={companySettings}
                priorReceipts={priorReceipts}
              />
            )}
          </div>
        </div>

        {/* Bottom Banner */}
        <div className="bg-white border-t border-slate-200 px-6 py-2.5 text-center text-xs text-slate-500 flex justify-between items-center">
          <span>Standard A4 Sheet Format (210 × 297 mm)</span>
          <span className="text-amber-800 font-medium">Bombay Yacht Sailing • Gateway of India, Mumbai</span>
        </div>
      </div>
    </div>
  );
}
