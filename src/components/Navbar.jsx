import React, { useRef } from 'react';
import { 
  Building, 
  Plus, 
  Download, 
  Upload, 
  HardDrive, 
  FileText, 
  Receipt, 
  Waves,
  RefreshCw,
  Info
} from 'lucide-react';
import { exportBackupData, importBackupData } from '../utils/storage';

export default function Navbar({ 
  companySettings, 
  onOpenCreateSelector, 
  onOpenSettings, 
  onDataRefresh 
}) {
  const fileInputRef = useRef(null);

  const handleExportBackup = () => {
    exportBackupData();
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm('Importing this backup will restore your company settings, invoices, receipts, and bookings. Proceed?')) {
      return;
    }

    try {
      const summary = await importBackupData(file);
      alert(`Backup restored successfully!\n- Invoices: ${summary.invoicesCount}\n- Receipts: ${summary.receiptsCount}\n- Bookings: ${summary.bookingsCount}`);
      if (onDataRefresh) onDataRefresh();
    } catch (err) {
      alert('Failed to import backup: ' + err.message);
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  return (
    <header className="bg-[#0a1e36] text-white shadow-lg sticky top-0 z-40 border-b border-amber-600/30">
      {/* Top LocalStorage Notice Banner */}
      <div className="bg-amber-500/15 border-b border-amber-500/20 px-4 py-1.5 text-center text-[11px] text-amber-200 flex items-center justify-center gap-1.5">
        <HardDrive className="w-3.5 h-3.5 text-amber-400" />
        <span>
          <strong>Local Storage Notice:</strong> Your data is stored locally on this browser & device and is not cloud-synced. Use <strong>Export Backup</strong> to save backup files.
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3.5">
          {companySettings?.logoDataUrl ? (
            <img
              src={companySettings.logoDataUrl}
              alt="Bombay Yacht Sailing"
              className="h-10 sm:h-12 w-auto max-w-[150px] object-contain drop-shadow"
            />
          ) : (
            <div className="h-10 w-10 bg-amber-500 text-slate-950 font-bold rounded-lg flex items-center justify-center font-display text-lg">
              BYS
            </div>
          )}

          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-bold font-display uppercase tracking-wide text-white">
                {companySettings?.companyName || 'Bombay Yacht Sailing'}
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-400/20 text-amber-300 border border-amber-400/30 uppercase">
                Invoicing & Receipts
              </span>
            </div>
            <p className="text-[11px] text-slate-300 tracking-wider">
              Gateway of India, Mumbai • Luxury Yacht Charters
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Export Backup */}
          <button
            type="button"
            onClick={handleExportBackup}
            title="Download JSON backup of all records"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Export</span> Backup
          </button>

          {/* Import Backup */}
          <button
            type="button"
            onClick={handleImportClick}
            title="Restore data from a JSON backup file"
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Import</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            className="hidden"
          />

          {/* Company Settings */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
          >
            <Building className="w-3.5 h-3.5 text-amber-400" />
            <span>Settings</span>
          </button>

          {/* Create Document CTA */}
          <button
            type="button"
            onClick={onOpenCreateSelector}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md flex items-center gap-1.5 transition hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 text-slate-950" />
            <span>+ Create Document</span>
          </button>
        </div>
      </div>
    </header>
  );
}
