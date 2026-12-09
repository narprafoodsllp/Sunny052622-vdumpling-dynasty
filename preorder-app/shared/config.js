// Everything the owner may want to change lives here.

export const OUTLET = {
  name: 'VDumpling Dynasty Jatni',
  phone: '+919040018192',
  whatsapp: '919040018192',
  legalName: 'Naraprabha Foods LLP',
  address: 'Near Union Bank, Kolkata Sweet Lane, Bali Sahi Chhak, Jatni 752050',
  // Shown on the app footer and printed bills once filled in.
  fssai: '22026015001987',
  gstin: '21AAXFN0327N1ZZ',
};

// One delivery run per campus each evening (India time, 24-hour HH:MM).
// The time is when the rider reaches the gate, not when he leaves the outlet.
export const DROPS = [
  { id: 'niser', name: 'NISER', point: 'NISER main gate', time: '18:30' },
  { id: 'iit', name: 'IIT Bhubaneswar', point: 'IIT main gate', time: '19:00' },
  { id: 'centurion', name: 'Centurion University', point: 'Centurion main gate', time: '19:30' },
];

// Ordering opens at this time each day (India time). Orders are for the same
// evening only; nothing is taken for the next day.
export const ORDER_OPENS = '12:00';

// Orders for a run close this many minutes before the rider reaches the gate.
export const CUTOFF_MINUTES = 45;

// Smallest order we deliver, in rupees, before GST. Delivery itself is free.
export const MIN_ORDER = 250;

// GST added on top of menu prices, split equally into CGST and SGST.
export const GST_PERCENT = 5;

// How long the rider waits at the gate before leaving the order there.
export const WAIT_MINUTES = 10;

// Most paid orders one run can carry. Further orders for that run are refused.
export const MAX_ORDERS_PER_RUN = 30;

// Most plates of one item in a single order.
export const MAX_QTY = 20;

// Menu categories left off the pre-order menu (none for now).
export const EXCLUDED_CATEGORIES = [];
