import { GST_PERCENT } from './config.js';

// Menu prices exclude GST. The bill adds GST (half CGST, half SGST) and
// rounds the amount to pay to the nearest rupee, as on a printed bill.
export function billFor(subtotal) {
  const cgst = Math.round(subtotal * GST_PERCENT / 2) / 100;
  const sgst = cgst;
  const exact = subtotal + cgst + sgst;
  const total = Math.round(exact);
  const roundOff = Math.round((total - exact) * 100) / 100;
  return { subtotal, cgst, sgst, gst: Math.round((cgst + sgst) * 100) / 100, roundOff, total };
}
