// ─────────────────────────────────────────────────────────────────────────────
// ORDERING CHANNELS — the one place that decides how customers can order
// from each outlet. Every screen on the site reads from here.
//
// To switch a channel on or off for an outlet, change `enabled` below.
// A channel is shown only when BOTH are true:
//   1. enabled is true
//   2. its link or number is filled in (a channel with no verified link is
//      never shown, even if enabled)
//
// Nothing else needs to change: the Order pop-up, the scan-and-order page,
// each outlet page and the structured data all follow this file.
// ─────────────────────────────────────────────────────────────────────────────

// The channels, in the order they are shown.
export const ORDERING_CHANNELS = {
    petpooja: { label: 'Order online', online: true, host: 'petpooja.com' },   // Petpooja Scan & Order
    swiggy: { label: 'Order on Swiggy', online: true, host: 'swiggy.com' },
    zomato: { label: 'Order on Zomato', online: true, host: 'zomato.com' },
    whatsapp: { label: 'Order on WhatsApp', online: true },
    call: { label: 'Call to order', online: false },
};

// Petpooja Scan & Order was switched off by management in December 2026.
// The links are kept so it can be switched back on per outlet.
// Swiggy is the exclusive delivery partner. Only verified customer storefronts
// are enabled; Jatni's POS-listed storefront is held off pending public verification.
// Zomato and WhatsApp are not enabled. This does not change POS availability.
// `call` uses the outlet's phone number from src/data/outlets.js.
export const OUTLET_ORDERING = {
    kalinganagar: {
        petpooja: { enabled: false, url: 'https://vdumplingdynasty.petpooja.com/menu' },
        swiggy: { enabled: true, url: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-khandagiri-rest933384' },
        zomato: { enabled: false, url: null },
        whatsapp: { enabled: false, number: null },
        call: { enabled: true },
    },
    patia: {
        petpooja: { enabled: false, url: 'https://vddynasty.petpooja.com/menu' },
        swiggy: { enabled: true, url: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-patia-rest1062897' },
        zomato: { enabled: false, url: null },
        whatsapp: { enabled: false, number: null },
        call: { enabled: true },
    },
    saheednagar: {
        petpooja: { enabled: false, url: 'https://vddsaheednagar.petpooja.com/menu' },
        swiggy: { enabled: true, url: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-sahid-nagar-rest1329516' },
        zomato: { enabled: false, url: null },
        whatsapp: { enabled: false, number: null },
        call: { enabled: true },
    },
    cuttack: {
        // This link is the same as Patia's. Confirm Cuttack's own link before enabling.
        petpooja: { enabled: false, url: 'https://vddynasty.petpooja.com/menu' },
        swiggy: { enabled: true, url: 'https://www.swiggy.com/city/cuttack/vdumpling-dynasty-cda-rest1391306' },
        zomato: { enabled: false, url: null },
        whatsapp: { enabled: false, number: null },
        call: { enabled: true },
    },
    jatni: {
        // Petpooja Scan & Order remains disabled. Verify the public Swiggy URL before enabling.
        petpooja: { enabled: false, url: null },
        swiggy: { enabled: false, url: 'https://www.swiggy.com/city/a/a-rest1469185' },
        zomato: { enabled: false, url: null },
        whatsapp: { enabled: false, number: null },
        call: { enabled: true },
    },
};

const WHATSAPP_TEXT = 'Hi, I would like to place an order.';

const hrefFor = (id, setting, outlet) => {
    if (id === 'call') return outlet.phone ? `tel:${outlet.phone}` : null;
    if (id === 'whatsapp') {
        const digits = String(setting.number || '').replace(/\D/g, '');
        return digits.length >= 10 ? `https://wa.me/${digits}?text=${encodeURIComponent(WHATSAPP_TEXT)}` : null;
    }
    const url = setting.url;
    const host = ORDERING_CHANNELS[id].host;
    if (typeof url !== 'string' || !url.startsWith('https://')) return null;
    try {
        const name = new URL(url).hostname;
        return name === host || name.endsWith(`.${host}`) ? url : null;
    } catch {
        return null;
    }
};

/**
 * The channels a customer can use for this outlet right now, in display order.
 * Each item: { id, label, href, online, external }.
 */
export const getOrderingChannels = (outlet, settings = OUTLET_ORDERING) => {
    if (!outlet || outlet.comingSoon) return [];
    const forOutlet = settings[outlet.id] || {};
    return Object.entries(ORDERING_CHANNELS).flatMap(([id, channel]) => {
        const setting = forOutlet[id];
        if (!setting || setting.enabled !== true) return [];
        const href = hrefFor(id, setting, outlet);
        if (!href) return [];
        return [{ id, label: channel.label, href, online: channel.online, external: id !== 'call' }];
    });
};

/** Only the channels that take an order over the internet (not a phone call). */
export const getOnlineChannels = (outlet, settings) =>
    getOrderingChannels(outlet, settings).filter((c) => c.online);

/** Is this one channel available for this outlet? */
export const hasChannel = (outlet, id, settings) =>
    getOrderingChannels(outlet, settings).some((c) => c.id === id);

/** Does any outlet in the list take online orders at the moment? */
export const anyOnlineOrdering = (outlets, settings) =>
    outlets.some((o) => getOnlineChannels(o, settings).length > 0);
