import { WAIT_MINUTES } from '../shared/config.js';

// The three things every customer must know before paying. Shown as a
// pop-up on arrival, beside the consent tick-box, and on the confirmation.
export function TermsList({ className = '' }) {
  return (
    <ul className={`space-y-2 ${className}`}>
      <li><strong>No cancellation or refund after you pay.</strong> If we cannot deliver your order, we refund you in full.</li>
      <li><strong>Be at the gate at the delivery time.</strong> Our rider waits {WAIT_MINUTES} minutes and calls your number.</li>
      <li><strong>If you are not there,</strong> we leave your order at the gate. We cannot be responsible for it after that.</li>
      <li>This is a new service and we are still testing it. Thank you for trying it with us.</li>
    </ul>
  );
}

export function TermsPopup({ onClose }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="terms-title">
      <div className="w-full max-w-md rounded-2xl border-4 border-brand bg-white p-5">
        <h2 id="terms-title" className="text-xl font-extrabold uppercase tracking-wide text-brand">Please read before you order</h2>
        <TermsList className="mt-4 text-base" />
        <button autoFocus onClick={onClose} className="mt-5 w-full rounded-xl bg-brand px-4 py-3.5 text-base font-bold text-white">I understand</button>
      </div>
    </div>
  );
}
