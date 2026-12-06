import { getReceiptsByBookingId } from './storage.js';

/**
 * Calculates payment breakdown for a booking
 * Returns:
 * {
 *   totalBookingAmount: number,
 *   totalReceived: number,
 *   remainingBalance: number,
 *   paymentStatus: 'Unpaid' | 'Partially Paid' | 'Fully Paid',
 *   receiptsCount: number
 * }
 */
export function calculateBookingPayments(bookingId, totalAmount, receiptsList = null) {
  const total = Number(totalAmount) || 0;
  const receipts = receiptsList !== null ? receiptsList : getReceiptsByBookingId(bookingId);
  
  // Sum up all valid amounts received in receipts for this booking
  const totalReceived = receipts.reduce((sum, r) => sum + (Number(r.amountReceived) || 0), 0);
  const remainingBalance = Math.max(0, total - totalReceived);

  let paymentStatus = 'Unpaid';
  if (totalReceived >= total && total > 0) {
    paymentStatus = 'Fully Paid';
  } else if (totalReceived > 0) {
    paymentStatus = 'Partially Paid';
  }

  return {
    totalBookingAmount: total,
    totalReceived,
    remainingBalance,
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
  const total = Number(totalBookingAmount) || 0;
  const receipts = getReceiptsByBookingId(bookingId);
  
  // Sum previous receipts excluding the one currently being created/edited
  const priorReceived = receipts
    .filter(r => !currentReceiptNumber || r.receiptNumber !== currentReceiptNumber)
    .reduce((sum, r) => sum + (Number(r.amountReceived) || 0), 0);

  const paymentNow = Number(newAmount) || 0;
  const newTotalReceived = priorReceived + paymentNow;
  const remaining = Math.max(0, total - newTotalReceived);

  return {
    priorReceived,
    paymentNow,
    newTotalReceived,
    remainingBalance: remaining
  };
}
