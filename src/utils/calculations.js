import { getReceiptsByBookingId } from './storage.js';

/**
 * Safely parses a non-negative monetary amount.
 */
export function parseNonNegativeAmount(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

/**
 * Normalizes structured additional items array for an invoice.
 * Ensures each item has { id, name, details, amount } with a non-negative numeric amount.
 */
export function normalizeAdditionalItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item, index) => {
    const rawName = item?.name ?? item?.itemName ?? '';
    const rawDetails = item?.details ?? item?.description ?? '';
    return {
      id: item?.id || `addon-${index + 1}`,
      name: String(rawName).trim(),
      details: String(rawDetails).trim(),
      amount: parseNonNegativeAmount(item?.amount),
    };
  });
}

/**
 * Resolves pricing and payment summary for both new itemized invoices and legacy invoices.
 * Legacy invoices (without charterBaseAmount / additionalItems) retain their historical
 * totalBookingAmount as charterBaseAmount without double-counting or converting notes.
 */
export function resolveInvoicePricing(invoice = {}) {
  const additionalItems = normalizeAdditionalItems(invoice?.additionalItems);
  const additionalItemsTotal = additionalItems.reduce(
    (sum, item) => sum + parseNonNegativeAmount(item.amount),
    0
  );

  const hasExplicitCharterBase =
    invoice?.charterBaseAmount !== undefined &&
    invoice?.charterBaseAmount !== null &&
    invoice?.charterBaseAmount !== '';

  const charterBaseAmount = hasExplicitCharterBase
    ? parseNonNegativeAmount(invoice.charterBaseAmount)
    : Math.max(0, parseNonNegativeAmount(invoice?.totalBookingAmount) - additionalItemsTotal);

  const totalBookingAmount = charterBaseAmount + additionalItemsTotal;
  const advanceReceived = parseNonNegativeAmount(invoice?.advanceReceived);
  const balanceDue = Math.max(0, totalBookingAmount - advanceReceived);
  const overpaymentAmount = Math.max(0, advanceReceived - totalBookingAmount);
  const isOverpaid = overpaymentAmount > 0;

  let paymentStatus = 'Unpaid';
  if (advanceReceived <= 0) {
    paymentStatus = 'Unpaid';
  } else if (advanceReceived >= totalBookingAmount) {
    paymentStatus = 'Fully Paid';
  } else {
    paymentStatus = 'Partially Paid';
  }

  return {
    charterBaseAmount,
    additionalItems,
    additionalItemsTotal,
    totalBookingAmount,
    advanceReceived,
    balanceDue,
    remainingBalance: balanceDue,
    overpaymentAmount,
    isOverpaid,
    paymentStatus,
  };
}

/**
 * Calculates invoice totals and payment status from explicit form values.
 */
export function calculateInvoiceTotals({
  charterBaseAmount = 0,
  additionalItems = [],
  advanceReceived = 0,
} = {}) {
  return resolveInvoicePricing({
    charterBaseAmount,
    additionalItems,
    advanceReceived,
  });
}

/**
 * Calculates payment breakdown for a booking
 * Returns:
 * {
 *   totalBookingAmount: number,
 *   totalReceived: number,
 *   remainingBalance: number,
 *   overpaymentAmount: number,
 *   paymentStatus: 'Unpaid' | 'Partially Paid' | 'Fully Paid',
 *   receiptsCount: number
 * }
 */
export function calculateBookingPayments(bookingId, totalAmount, receiptsList = null) {
  const total = parseNonNegativeAmount(totalAmount);
  const receipts = receiptsList !== null ? receiptsList : getReceiptsByBookingId(bookingId);
  
  // Sum up all valid amounts received in receipts for this booking
  const totalReceived = receipts.reduce((sum, r) => sum + parseNonNegativeAmount(r.amountReceived), 0);
  const remainingBalance = Math.max(0, total - totalReceived);
  const overpaymentAmount = Math.max(0, totalReceived - total);

  let paymentStatus = 'Unpaid';
  if (totalReceived <= 0) {
    paymentStatus = 'Unpaid';
  } else if (totalReceived >= total && total > 0) {
    paymentStatus = 'Fully Paid';
  } else if (totalReceived > 0 && totalReceived >= total && total === 0) {
    paymentStatus = 'Fully Paid';
  } else if (totalReceived > 0) {
    paymentStatus = 'Partially Paid';
  }

  return {
    totalBookingAmount: total,
    totalReceived,
    remainingBalance,
    overpaymentAmount,
    paymentStatus,
    receiptsCount: receipts.length,
    receipts
  };
}

/**
 * Given a proposed new receipt for a booking, calculates what the remaining balance
 * would become after this payment, taking into account all prior receipts (excluding this receipt if editing).
 */
export function calculateReceiptRemainingBalance(bookingId, totalBookingAmount, newAmount, currentReceiptNumber = null) {
  const total = parseNonNegativeAmount(totalBookingAmount);
  const receipts = getReceiptsByBookingId(bookingId);
  
  // Sum previous receipts excluding the one currently being created/edited
  const priorReceived = receipts
    .filter(r => !currentReceiptNumber || r.receiptNumber !== currentReceiptNumber)
    .reduce((sum, r) => sum + parseNonNegativeAmount(r.amountReceived), 0);

  const paymentNow = parseNonNegativeAmount(newAmount);
  const newTotalReceived = priorReceived + paymentNow;
  const remaining = Math.max(0, total - newTotalReceived);

  return {
    priorReceived,
    paymentNow,
    newTotalReceived,
    remainingBalance: remaining
  };
}
