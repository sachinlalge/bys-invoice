import React, { useState } from 'react';
import { compressAndConvertToBase64 } from '../utils/imageCompressor';
import { DEFAULT_COMPANY_SETTINGS, saveCompanySettings } from '../utils/storage';
import DEFAULT_LOGO_B64 from '../assets/defaultLogo';
import { Building, Upload, RotateCcw, CheckCircle2, X, Phone, Mail, MapPin, Landmark } from 'lucide-react';

export default function CompanySettingsModal({ isOpen, onClose, currentSettings, onSave }) {
  if (!isOpen) return null;

  const [formData, setFormData] = useState(() => ({
    ...DEFAULT_COMPANY_SETTINGS,
    ...currentSettings
  }));

  const [logoPreview, setLogoPreview] = useState(formData.logoDataUrl || DEFAULT_LOGO_B64);
  const [isCompressing, setIsCompressing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    try {
      const compressedB64 = await compressAndConvertToBase64(file, 600, 300, 0.88);
      setLogoPreview(compressedB64);
      setFormData(prev => ({ ...prev, logoDataUrl: compressedB64 }));
    } catch (err) {
      alert('Error reading logo file: ' + err.message);
    } finally {
      setIsCompressing(false);
    }
  };

  const handleResetLogo = () => {
    setLogoPreview(DEFAULT_LOGO_B64);
    setFormData(prev => ({ ...prev, logoDataUrl: DEFAULT_LOGO_B64 }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const updated = {
      ...formData,
      logoDataUrl: logoPreview
    };
    saveCompanySettings(updated);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      if (onSave) onSave(updated);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="relative bg-white w-full max-w-3xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="bg-[#0a1e36] text-white px-6 py-4 flex items-center justify-between border-b border-amber-600/40">
          <div className="flex items-center gap-2.5">
            <Building className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-bold text-base font-display">Company Settings & Branding</h2>
              <p className="text-xs text-amber-200/80">Manage official Bombay Yacht Sailing details and logo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Logo Branding Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
              Official Company Logo
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Your official Bombay Yacht Sailing logo is used on all Booking Invoices and Payment Receipts.
              You can upload an updated version or restore the original.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-center min-w-[180px] max-w-[220px] h-24">
                <img
                  src={logoPreview}
                  alt="Company Logo Preview"
                  className="max-h-20 w-auto object-contain"
                />
              </div>

              <div className="flex-1 space-y-2.5 text-xs">
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-sm transition">
                  <Upload className="w-4 h-4 text-amber-600" />
                  <span>{isCompressing ? 'Processing Image...' : 'Upload New Logo'}</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="ml-2 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-700 transition"
                  title="Restore original logo"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Original Logo</span>
                </button>

                <p className="text-[11px] text-slate-500">
                  Logo is automatically optimized and securely saved in your browser's LocalStorage.
                </p>
              </div>
            </div>
          </div>

          {/* Business Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Company Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Company Name</label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  name="tagline"
                  value={formData.tagline}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Boarding Address Line 1</label>
                <input
                  type="text"
                  name="addressLine1"
                  value={formData.addressLine1}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Address Line 2</label>
                <input
                  type="text"
                  name="addressLine2"
                  value={formData.addressLine2}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Primary Phone</label>
                <input
                  type="text"
                  name="phone1"
                  value={formData.phone1}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Secondary Phone</label>
                <input
                  type="text"
                  name="phone2"
                  value={formData.phone2}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Website</label>
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Bank & UPI Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-amber-600" />
              Banking & UPI Details (Printed on Invoices)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Holder Name</label>
                <input
                  type="text"
                  name="accountName"
                  value={formData.accountName}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  name="accountNumber"
                  value={formData.accountNumber}
                  onChange={handleChange}
                  className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">IFSC Code</label>
                <input
                  type="text"
                  name="ifscCode"
                  value={formData.ifscCode}
                  onChange={handleChange}
                  className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 uppercase"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">UPI ID for Direct Transfers</label>
                <input
                  type="text"
                  name="upiId"
                  value={formData.upiId}
                  onChange={handleChange}
                  className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-amber-900"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex items-center justify-between">
          <p className="text-[11px] text-slate-500">
            Changes will take effect immediately on all new and existing documents.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-bold text-white bg-[#0a1e36] rounded-xl hover:bg-[#122e50] shadow-md transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>{saveSuccess ? 'Saved!' : 'Save Settings'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
