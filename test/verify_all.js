import assert from 'node:assert';

// Mock localStorage for Node environment
class MockLocalStorage {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return this.store[key] || null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

globalThis.localStorage = new MockLocalStorage();

console.log('--- STARTING VERIFICATION TESTS ---');

// Test 1: Number to Indian words & Currency Formatters
import { numberToIndianWords, formatCurrency } from '../src/utils/formatters.js';

console.log('Testing Formatters...');
assert.strictEqual(numberToIndianWords(35000), 'Thirty Five Thousand Rupees Only');
assert.strictEqual(numberToIndianWords(17500), 'Seventeen Thousand Five Hundred Rupees Only');
assert.strictEqual(numberToIndianWords(100000), 'One Lakh Rupees Only');
assert.strictEqual(numberToIndianWords(2500000), 'Twenty Five Lakh Rupees Only');
assert.strictEqual(numberToIndianWords(0), 'Zero Rupees Only');

const formattedCur = formatCurrency(35000);
assert.ok(formattedCur.includes('35,000'), `Expected 35,000 in currency format, got: ${formattedCur}`);
console.log('✓ Formatters passed');

// Test 2: Sequential Document Numbering & Never Reusing Deleted Numbers
import { 
  peekNextDocumentNumber, 
  consumeNextDocumentNumber, 
  getCurrentYear 
} from '../src/utils/numbering.js';
import { 
  getStoredCounters, 
  saveStoredCounters,
  getInvoices,
  saveInvoices,
  deleteInvoice,
  getReceipts,
  saveReceipts,
  deleteReceipt
} from '../src/utils/storage.js';

console.log('Testing Document Numbering Sequential Logic...');
const year = getCurrentYear();

// Invoice numbering
const peek1 = peekNextDocumentNumber('invoice', year);
assert.strictEqual(peek1, `BYS-INV-${year}-001`);

const num1 = consumeNextDocumentNumber('invoice', year);
assert.strictEqual(num1, `BYS-INV-${year}-001`);

const num2 = consumeNextDocumentNumber('invoice', year);
assert.strictEqual(num2, `BYS-INV-${year}-002`);

// Receipt numbering is independent
const rec1 = consumeNextDocumentNumber('receipt', year);
assert.strictEqual(rec1, `BYS-REC-${year}-001`);

const rec2 = consumeNextDocumentNumber('receipt', year);
assert.strictEqual(rec2, `BYS-REC-${year}-002`);

// Simulate saving and deleting documents
saveInvoices([
  { invoiceNumber: num1, totalBookingAmount: 35000 },
  { invoiceNumber: num2, totalBookingAmount: 40000 }
]);

// Delete document #2
deleteInvoice(num2);
const remainingInvoices = getInvoices();
assert.strictEqual(remainingInvoices.length, 1);
assert.strictEqual(remainingInvoices[0].invoiceNumber, num1);

// Ensure next document NEVER reuses num2 (002), but produces 003!
const num3 = consumeNextDocumentNumber('invoice', year);
assert.strictEqual(num3, `BYS-INV-${year}-003`, 'Numbering must never reuse deleted document numbers!');
console.log('✓ Sequential numbering and deletion non-reuse test passed');

// Test 3: Multiple Receipts and Payment Calculations
import { calculateBookingPayments, calculateReceiptRemainingBalance } from '../src/utils/calculations.js';

console.log('Testing Payment Calculations and Multi-Receipt Ledger...');
const bookingId = 'BYS-BKG-2026-TEST';
const totalBookingAmount = 35000;

// Initially no receipts
const calc0 = calculateBookingPayments(bookingId, totalBookingAmount, []);
assert.strictEqual(calc0.totalReceived, 0);
assert.strictEqual(calc0.remainingBalance, 35000);
assert.strictEqual(calc0.paymentStatus, 'Unpaid');

// Receipt 1: First payment of ₹17,500
const receipt1 = {
  receiptNumber: 'BYS-REC-2026-001',
  bookingId,
  amountReceived: 17500,
  paymentMethod: 'UPI'
};
const calc1 = calculateBookingPayments(bookingId, totalBookingAmount, [receipt1]);
assert.strictEqual(calc1.totalReceived, 17500);
assert.strictEqual(calc1.remainingBalance, 17500);
assert.strictEqual(calc1.paymentStatus, 'Partially Paid');

// Receipt 2: Second payment of ₹17,500
const receipt2 = {
  receiptNumber: 'BYS-REC-2026-002',
  bookingId,
  amountReceived: 17500,
  paymentMethod: 'Bank Transfer'
};
const calc2 = calculateBookingPayments(bookingId, totalBookingAmount, [receipt1, receipt2]);
assert.strictEqual(calc2.totalReceived, 35000, 'Total received must be exactly 35,000');
assert.strictEqual(calc2.remainingBalance, 0, 'Remaining balance must be 0');
assert.strictEqual(calc2.paymentStatus, 'Fully Paid', 'Status must be Fully Paid');
console.log('✓ Multi-receipt exact payment test passed (₹35,000 split in ₹17,500 + ₹17,500 = ₹0 balance)');

// Test 4: Logo and Company Settings Branding
import { getCompanySettings, saveCompanySettings, DEFAULT_COMPANY_SETTINGS } from '../src/utils/storage.js';

console.log('Testing Company Branding and Logo persistence...');
const initialSettings = getCompanySettings();
assert.ok(initialSettings.companyName.includes('Bombay Yacht Sailing'));
assert.ok(initialSettings.logoDataUrl.startsWith('data:image/png;base64,'));

// Update settings with custom logo data URL
const customLogoB64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
saveCompanySettings({
  ...initialSettings,
  logoDataUrl: customLogoB64,
  phone1: '+91 79773 50691'
});

const reloadedSettings = getCompanySettings();
assert.strictEqual(reloadedSettings.logoDataUrl, customLogoB64);
assert.strictEqual(reloadedSettings.phone1, '+91 79773 50691');
console.log('✓ Company branding & logo persistence test passed');

// Test 5: Itemized Add-ons, Pricing Calculations, Payment Statuses & Backwards Compatibility
import {
  calculateInvoiceTotals,
  resolveInvoicePricing,
  normalizeAdditionalItems
} from '../src/utils/calculations.js';

console.log('Testing Itemized Add-ons and Backwards Compatibility...');

// 5a. Invoice without additional items
const noAddons = calculateInvoiceTotals({
  charterBaseAmount: 35000,
  additionalItems: [],
  advanceReceived: 0
});
assert.strictEqual(noAddons.charterBaseAmount, 35000);
assert.strictEqual(noAddons.additionalItemsTotal, 0);
assert.strictEqual(noAddons.totalBookingAmount, 35000);
assert.strictEqual(noAddons.balanceDue, 35000);
assert.strictEqual(noAddons.paymentStatus, 'Unpaid');

// 5b. Invoice with one additional item (Partially Paid)
const oneAddon = calculateInvoiceTotals({
  charterBaseAmount: 50000,
  additionalItems: [{ name: 'Decor Add-on', details: 'Floral yacht decor', amount: 5000 }],
  advanceReceived: 20000
});
assert.strictEqual(oneAddon.additionalItemsTotal, 5000);
assert.strictEqual(oneAddon.totalBookingAmount, 55000);
assert.strictEqual(oneAddon.balanceDue, 35000);
assert.strictEqual(oneAddon.paymentStatus, 'Partially Paid');

// 5c. Section 8 exact scenario: Private Lagoon Yacht Charter + 2 add-ons (Fully Paid)
const vinayakPricing = calculateInvoiceTotals({
  charterBaseAmount: 145000,
  additionalItems: [
    { name: 'Speed Boat Add-on', details: 'Additional boat activity', amount: 3000 },
    { name: 'Sound System Add-on', details: 'Sound system facility', amount: 3000 }
  ],
  advanceReceived: 151000
});
assert.strictEqual(vinayakPricing.charterBaseAmount, 145000);
assert.strictEqual(vinayakPricing.additionalItemsTotal, 6000);
assert.strictEqual(vinayakPricing.totalBookingAmount, 151000);
assert.strictEqual(vinayakPricing.advanceReceived, 151000);
assert.strictEqual(vinayakPricing.balanceDue, 0);
assert.strictEqual(vinayakPricing.paymentStatus, 'Fully Paid');
assert.strictEqual(numberToIndianWords(vinayakPricing.totalBookingAmount), 'One Lakh Fifty One Thousand Rupees Only');
assert.ok(formatCurrency(vinayakPricing.totalBookingAmount).includes('1,51,000'));

// 5d. Overpayment handling (never negative balance due)
const overpaid = calculateInvoiceTotals({
  charterBaseAmount: 100000,
  additionalItems: [{ name: 'Catering', details: '', amount: 10000 }],
  advanceReceived: 120000
});
assert.strictEqual(overpaid.totalBookingAmount, 110000);
assert.strictEqual(overpaid.balanceDue, 0);
assert.strictEqual(overpaid.overpaymentAmount, 10000);
assert.strictEqual(overpaid.isOverpaid, true);
assert.strictEqual(overpaid.paymentStatus, 'Fully Paid');

// 5e. Legacy invoice backwards compatibility (notes must NOT become add-ons, no double counting)
const legacyInvoice = {
  invoiceNumber: 'BYS-INV-2026-000',
  totalBookingAmount: 35000,
  advanceReceived: 17500,
  notes: 'Speed Boat, Sound System'
};
const resolvedLegacy = resolveInvoicePricing(legacyInvoice);
assert.strictEqual(resolvedLegacy.charterBaseAmount, 35000);
assert.strictEqual(resolvedLegacy.additionalItems.length, 0);
assert.strictEqual(resolvedLegacy.additionalItemsTotal, 0);
assert.strictEqual(resolvedLegacy.totalBookingAmount, 35000);
assert.strictEqual(resolvedLegacy.balanceDue, 17500);
assert.strictEqual(resolvedLegacy.paymentStatus, 'Partially Paid');

// 5f. Persistence roundtrip for structured additionalItems
saveInvoices([
  {
    invoiceNumber: 'BYS-INV-2026-002',
    bookingId: 'BYS-BKG-2026-003',
    customerName: 'Vinayak Pable',
    charterBaseAmount: 145000,
    additionalItems: normalizeAdditionalItems([
      { name: 'Speed Boat Add-on', details: 'Additional boat activity', amount: 3000 },
      { name: 'Sound System Add-on', details: 'Sound system facility', amount: 3000 }
    ]),
    additionalItemsTotal: 6000,
    totalBookingAmount: 151000,
    advanceReceived: 151000,
    remainingBalance: 0,
    paymentStatus: 'Fully Paid'
  }
]);
const loaded = getInvoices().find(i => i.invoiceNumber === 'BYS-INV-2026-002');
assert.strictEqual(loaded.additionalItems.length, 2);
assert.strictEqual(loaded.additionalItems[0].name, 'Speed Boat Add-on');
assert.strictEqual(loaded.additionalItems[0].amount, 3000);
assert.strictEqual(loaded.additionalItems[1].name, 'Sound System Add-on');
assert.strictEqual(loaded.additionalItems[1].amount, 3000);

console.log('✓ Itemized add-ons, overpayment, and backwards compatibility tests passed');

console.log('\n=========================================');
console.log('ALL VERIFICATION UNIT TESTS PASSED (100%)');
console.log('=========================================');
