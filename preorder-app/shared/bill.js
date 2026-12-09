import { GST_PERCENT } from './config.js';

// Menu prices exclude GST. A coupon discount comes off first, then GST
// (half CGST, half SGST) is charged on what is left, and the amount to pay
// is rounded to the nearest rupee, as on a printed bill.
export function billFor(subtotal, discount = 0) {
  const taxable = Math.max(0, subtotal - discount);
  const cgst = Math.round(taxable * GST_PERCENT / 2) / 100;
  const sgst = cgst;
  const exact = taxable + cgst + sgst;
  const total = Math.round(exact);
  const roundOff = Math.round((total - exact) * 100) / 100;
  return { subtotal, discount, taxable, cgst, sgst, gst: Math.round((cgst + sgst) * 100) / 100, roundOff, total };
}
