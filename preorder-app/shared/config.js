// Everything the owner may want to change lives here.

export const OUTLET = {
  name: 'VDumpling Dynasty Jatni',
  phone: '+919040018192',
  whatsapp: '919040018192',
};

// One delivery run per campus each evening (India time, 24-hour HH:MM).
export const DROPS = [
  { id: 'niser', name: 'NISER', point: 'NISER main gate', time: '18:30' },
  { id: 'iit', name: 'IIT Bhubaneswar', point: 'IIT main gate', time: '19:00' },
  { id: 'centurion', name: 'Centurion University', point: 'Centurion main gate', time: '19:30' },
];

// Orders for a run close this many minutes before it leaves.
export const CUTOFF_MINUTES = 30;

// Smallest order we deliver, in rupees. Delivery itself is free.
export const MIN_ORDER = 199;

// Most plates of one item in a single order.
export const MAX_QTY = 20;

// Menu categories left off the pre-order menu (none for now).
export const EXCLUDED_CATEGORIES = [];
