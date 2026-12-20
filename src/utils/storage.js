import DEFAULT_LOGO_B64 from '../assets/defaultLogo.js';

// Versioned storage keys
export const STORAGE_KEYS = {
  SCHEMA_VERSION: 'BYS_SCHEMA_VERSION',
  SETTINGS: 'BYS_V1_SETTINGS',
  BOOKINGS: 'BYS_V1_BOOKINGS',
  INVOICES: 'BYS_V1_INVOICES',
  RECEIPTS: 'BYS_V1_RECEIPTS',
  COUNTERS: 'BYS_V1_COUNTERS',
};

export const CURRENT_SCHEMA_VERSION = '1.0.0';

// Default Authentic Company Settings
export const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'Bombay Yacht Sailing',
  tagline: 'Premier Luxury Yacht Charters & Sailing Experiences',
  addressLine1: 'Jetty 5, Gateway of India',
  addressLine2: 'P J Ramchandani Marg, Apollo Bunder, Colaba',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400001',
  phone1: '+91 79773 50691',
  phone2: '+91 95945 35445',
  email: 'bombayyachtsailing@gmail.com',
  website: 'www.bombayyachtsailing.com',
  instagram: '@Bombay_yacht_sailing',
  gstin: '27AABCU9603R1ZM', // Optional / Registered GST format
  pan: 'AABCU9603R',
  bankName: 'HDFC Bank',
  accountName: 'Bombay Yacht Sailing',
  accountNumber: '50200067891234',
  ifscCode: 'HDFC0000060',
  branch: 'Colaba, Mumbai',
  upiId: 'bombayyachtsailing@hdfcbank',
  logoDataUrl: DEFAULT_LOGO_B64,
  termsAndConditions: [
    'Reporting time is strictly 15 minutes prior to scheduled sailing time at Jetty 5, Gateway of India.',
    'Sailing is subject to sea conditions, weather clearances, and Mumbai Port Authority regulations.',
    'Wearing safety life jackets is mandatory during boat transfer and boarding.',
    'Advance deposit is non-refundable for cancellations made within 48 hours of scheduled sail.',
    'Outside footwear is not allowed on-board; clean soft deck shoes or bare feet permitted.',
    'Route and sailing duration depend on wind conditions and tidal currents.'
  ]
};

// Popular Yachts operated by Bombay Yacht Sailing
export const POPULAR_YACHTS = [
  { name: 'Aurelia', type: 'Luxury Yacht', capacity: 6, defaultDuration: '2 Hours' },
  { name: 'Taanti', type: 'Cabin Sailboat', capacity: 8, defaultDuration: '2 Hours' },
  { name: 'Plavaka', type: 'Cruiser Yacht', capacity: 10, defaultDuration: '2 Hours' },
  { name: 'Sea Breeze', type: 'Speedboat', capacity: 6, defaultDuration: '1 Hour' },
  { name: 'Grand Horizon', type: 'Luxury Catamaran', capacity: 15, defaultDuration: '2 Hours' }
];

// Helper: safe JSON parse
function safeParse(jsonStr, fallback) {
  if (!jsonStr) return fallback;
  try {
    return JSON.parse(jsonStr);
  } catch (err) {
    console.error('Failed to parse localStorage data:', err);
    return fallback;
  }
}

// ----------------- Company Settings -----------------
export function getCompanySettings() {
  const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  if (!data) {
    saveCompanySettings(DEFAULT_COMPANY_SETTINGS);
    return DEFAULT_COMPANY_SETTINGS;
  }
  const parsed = safeParse(data, DEFAULT_COMPANY_SETTINGS);
  // Ensure default logo if logo is missing
  if (!parsed.logoDataUrl) {
    parsed.logoDataUrl = DEFAULT_LOGO_B64;
  }
  return parsed;
}

export function saveCompanySettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

// ----------------- Counters -----------------
export function getStoredCounters() {
  const data = localStorage.getItem(STORAGE_KEYS.COUNTERS);
  return safeParse(data, {
    invoice: { '2026': 0 },
    receipt: { '2026': 0 },
    booking: { '2026': 0 }
  });
}

export function saveStoredCounters(counters) {
  localStorage.setItem(STORAGE_KEYS.COUNTERS, JSON.stringify(counters));
}

// ----------------- Bookings -----------------
export function getBookings() {
  const data = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
  return safeParse(data, []);
}

export function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
}

export function getBookingById(bookingId) {
  const bookings = getBookings();
  return bookings.find(b => b.bookingId === bookingId) || null;
}

// ----------------- Invoices -----------------
export function getInvoices() {
  const data = localStorage.getItem(STORAGE_KEYS.INVOICES);
  return safeParse(data, []);
}

export function saveInvoices(invoices) {
  localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
}

export function getInvoiceById(invoiceNumber) {
  const invoices = getInvoices();
  return invoices.find(inv => inv.invoiceNumber === invoiceNumber) || null;
}

export function deleteInvoice(invoiceNumber) {
  const invoices = getInvoices();
  const filtered = invoices.filter(inv => inv.invoiceNumber !== invoiceNumber);
  saveInvoices(filtered);
  return filtered;
}

// ----------------- Receipts -----------------
export function getReceipts() {
  const data = localStorage.getItem(STORAGE_KEYS.RECEIPTS);
  return safeParse(data, []);
}

export function saveReceipts(receipts) {
  localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(receipts));
}

export function getReceiptById(receiptNumber) {
  const receipts = getReceipts();
  return receipts.find(rec => rec.receiptNumber === receiptNumber) || null;
}

export function getReceiptsByBookingId(bookingId) {
  if (!bookingId) return [];
  const receipts = getReceipts();
  return receipts.filter(r => r.bookingId === bookingId);
}

export function deleteReceipt(receiptNumber) {
  const receipts = getReceipts();
  const filtered = receipts.filter(rec => rec.receiptNumber !== receiptNumber);
  saveReceipts(filtered);
  return filtered;
}

// ----------------- Seed Initial Demo Data -----------------
export function initializeSeedDataIfNeeded() {
  const existingInvoices = localStorage.getItem(STORAGE_KEYS.INVOICES);
  if (existingInvoices) {
    return; // Already initialized
  }

  // Set default settings
  saveCompanySettings(DEFAULT_COMPANY_SETTINGS);

  // Example booking matching the specification:
  // Total Booking Amount: ₹35,000
  // First Payment: ₹17,500
  // Second Payment: ₹17,500
  // Total Received: ₹35,000
  // Remaining Balance: ₹0
  const sampleBooking = {
    bookingId: 'BYS-BKG-2026-001',
    customerName: 'Aditya & Riya Singhania',
    customerPhone: '+91 98201 44552',
    customerEmail: 'aditya.singhania@gmail.com',
    yachtName: 'Aurelia',
    sailingDate: '2026-11-28',
    sailingTime: '04:30 PM - 06:30 PM',
    duration: '2 Hours',
    guests: 4,
    occasion: 'Sunset Anniversary Celebration',
    totalBookingAmount: 35000,
    createdAt: '2026-11-20T10:00:00.000Z'
  };

  const sampleInvoice = {
    invoiceNumber: 'BYS-INV-2026-001',
    bookingId: sampleBooking.bookingId,
    invoiceDate: '2026-11-20',
    customerName: sampleBooking.customerName,
    customerPhone: sampleBooking.customerPhone,
    customerEmail: sampleBooking.customerEmail,
    yachtName: sampleBooking.yachtName,
    sailingDate: sampleBooking.sailingDate,
    sailingTime: sampleBooking.sailingTime,
    duration: sampleBooking.duration,
    guests: sampleBooking.guests,
    charterBaseAmount: 35000,
    additionalItems: [],
    additionalItemsTotal: 0,
    totalBookingAmount: 35000,
    advanceReceived: 17500,
    remainingBalance: 0,
    paymentStatus: 'Fully Paid',
    notes: 'Includes exclusive yacht charter, fruit champagne basket, customized cake, and onboard crew.',
    createdAt: '2026-11-20T10:15:00.000Z'
  };

  const sampleReceipt1 = {
    receiptNumber: 'BYS-REC-2026-001',
    bookingId: sampleBooking.bookingId,
    customerName: sampleBooking.customerName,
    yachtName: sampleBooking.yachtName,
    paymentDate: '2026-11-20',
    amountReceived: 17500,
    paymentMethod: 'UPI',
    transactionRef: 'UPI/632890142839/CR',
    totalBookingAmount: 35000,
    remainingBalance: 17500,
    notes: 'Advance booking confirmation deposit (50%)',
    createdAt: '2026-11-20T10:20:00.000Z'
  };

  const sampleReceipt2 = {
    receiptNumber: 'BYS-REC-2026-002',
    bookingId: sampleBooking.bookingId,
    customerName: sampleBooking.customerName,
    yachtName: sampleBooking.yachtName,
    paymentDate: '2026-11-26',
    amountReceived: 17500,
    paymentMethod: 'Bank Transfer',
    transactionRef: 'NEFT-HDFC-9938102',
    totalBookingAmount: 35000,
    remainingBalance: 0,
    notes: 'Final balance clearance prior to sail date',
    createdAt: '2026-11-26T14:30:00.000Z'
  };

  // Seed counters
  const initialCounters = {
    invoice: { '2026': 1 },
    receipt: { '2026': 2 },
    booking: { '2026': 1 }
  };

  saveBookings([sampleBooking]);
  saveInvoices([sampleInvoice]);
  saveReceipts([sampleReceipt1, sampleReceipt2]);
  saveStoredCounters(initialCounters);
  localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
}

// ----------------- Export & Import Backup -----------------
export function exportBackupData() {
  const backup = {
    metadata: {
      appName: 'Bombay Yacht Sailing Invoicing',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      exportTimestamp: Date.now()
    },
    settings: getCompanySettings(),
    counters: getStoredCounters(),
    bookings: getBookings(),
    invoices: getInvoices(),
    receipts: getReceipts()
  };

  const jsonStr = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `Bombay_Yacht_Sailing_Backup_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importBackupData(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No backup file selected'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read backup file'));
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!data || typeof data !== 'object') {
          return reject(new Error('Invalid backup file format'));
        }

        // Validate essential sections
        if (data.settings) {
          saveCompanySettings({
            ...DEFAULT_COMPANY_SETTINGS,
            ...data.settings,
            logoDataUrl: data.settings.logoDataUrl || DEFAULT_LOGO_B64
          });
        }
        if (data.counters) {
          saveStoredCounters(data.counters);
        }
        if (Array.isArray(data.bookings)) {
          saveBookings(data.bookings);
        }
        if (Array.isArray(data.invoices)) {
          saveInvoices(data.invoices);
        }
        if (Array.isArray(data.receipts)) {
          saveReceipts(data.receipts);
        }

        localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, data.metadata?.version || CURRENT_SCHEMA_VERSION);
        resolve({
          invoicesCount: (data.invoices || []).length,
          receiptsCount: (data.receipts || []).length,
          bookingsCount: (data.bookings || []).length,
        });
      } catch (err) {
        reject(new Error('Failed to parse backup JSON: ' + err.message));
      }
    };
    reader.readAsText(file);
  });
}
