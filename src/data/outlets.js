// Centralized outlet data - used by Contact, Footer, OutletSelectionModal and the outlet pages
// Update addresses here to sync across the site.
// Addresses, phone and hours are kept identical to each outlet's Google Business Profile.

export const SITE_URL = 'https://narprafoods.com';

// Standard hours for every outlet, all seven days
export const OUTLET_HOURS = [
    { opens: '12:00', closes: '14:30', label: '12:00 PM – 2:30 PM' },
    { opens: '16:30', closes: '23:00', label: '4:30 PM – 11:00 PM' },
];
export const OUTLET_HOURS_TEXT = '12:00 PM – 2:30 PM and 4:30 PM – 11:00 PM, all days';

export const OUTLETS = [
    {
        id: 'kalinganagar',
        name: 'VDD Kalinganagar',
        area: 'Kalinganagar',
        city: 'Bhubaneswar',
        streetAddress: 'Kalinga Vihar Road',
        postalCode: '751003',
        phone: '+919040018192',
        phoneDisplay: '+91 90400 18192',
        address: 'VDumpling Dynasty, Kalinga Vihar Road, Near Anandaban Park, Kalinga Nagar, Bhubaneswar, Odisha, India - 751003',
        shortAddress: 'Kalinga Vihar Road, Near Anandaban Park, Bhubaneswar - 751003',
        mapQuery: 'VDumpling Dynasty Kalinga Vihar Road Kalinga Nagar Bhubaneswar',
        orderUrl: 'https://vdumplingdynasty.petpooja.com/menu',
        borderColor: 'nepal-red',
        opened: 'September 2023',
        landmark: 'Near Anandaban Park, on Kalinga Vihar Road',
        intro: 'This is where VDumpling Dynasty began in September 2023. Our first and busiest kitchen serves the full menu: steamed, jhol, kothey and teekho Mo:Mo, thukpa, laphing, wontons, noodles, fried rice and Pan-Asian starters.',
        nearby: ['Kalinga Nagar', 'Kalinga Vihar', 'Ghatikia', 'Anandaban Park'],
    },
    {
        id: 'patia',
        name: 'VDD Patia',
        area: 'Patia',
        city: 'Bhubaneswar',
        streetAddress: 'Galaxia Garden, Infocity Avenue, Patia',
        postalCode: '751024',
        phone: '+919040018192',
        phoneDisplay: '+91 90400 18192',
        address: 'VDumpling Dynasty, Galaxia Garden, Infocity Avenue, Patia, Bhubaneswar, Odisha, India - 751024',
        shortAddress: 'Galaxia Garden, Infocity Avenue, Patia - 751024',
        mapQuery: 'VDumpling Dynasty Galaxia Garden Infocity Avenue Patia Bhubaneswar',
        orderUrl: 'https://vddynasty.petpooja.com/menu',
        borderColor: 'nepal-blue',
        opened: 'January 2025',
        landmark: 'Galaxia Garden, on Infocity Avenue',
        intro: 'Our Patia kitchen opened in January 2025 for the Infocity and KIIT side of the city. It is a quick stop for a Mo:Mo lunch between meetings, or an evening of jhol Mo:Mo, thukpa, noodles and starters with friends.',
        nearby: ['Patia', 'Infocity', 'KIIT', 'Chandrasekharpur'],
    },
    {
        id: 'saheednagar',
        name: 'VDD Saheed Nagar',
        area: 'Saheed Nagar',
        city: 'Bhubaneswar',
        streetAddress: '109, Station Road, Saheed Nagar',
        postalCode: '751007',
        phone: '+918249875829',
        phoneDisplay: '+91 82498 75829',
        altPhone: '+919040088109',
        altPhoneDisplay: '+91 90400 88109',
        loyalty: false, // franchise outlet: Tangkas rewards do not apply here
        address: 'VDumpling Dynasty, 109, Station Road, Saheed Nagar, Bhubaneswar, Odisha, India - 751007',
        shortAddress: '109, Station Road, Saheed Nagar, Bhubaneswar - 751007',
        mapQuery: 'VDumpling Dynasty 109 Station Road Saheed Nagar Bhubaneswar',
        orderUrl: 'https://vddsaheednagar.petpooja.com/menu',
        borderColor: 'yellow-500',
        opened: 'December 2025',
        landmark: 'Station Road, near the Water Tank',
        intro: 'Open since December 2025 in the heart of Saheed Nagar. Sit down for Mo:Mo, garlic noodles, chilli chicken and combos, or pick up a parcel on the way home.',
        nearby: ['Saheed Nagar', 'Station Road', 'Kharavel Nagar', 'Satya Nagar'],
    },
    {
        id: 'cuttack',
        name: 'VDD Cuttack',
        area: 'CDA Sector 9',
        city: 'Cuttack',
        streetAddress: 'Plot No. 7G/1353/D-13, CDA Sector-9',
        postalCode: '753014',
        phone: '+919040018192',
        phoneDisplay: '+91 90400 18192',
        address: 'VDumpling Dynasty, Plot No. 7G/1353/D-13, CDA Sector-9, Cuttack, Odisha, India - 753014',
        shortAddress: 'Plot No. 7G/1353/D-13, CDA Sector-9, Cuttack - 753014',
        mapQuery: 'VDumpling Dynasty CDA Sector-9 Cuttack',
        orderUrl: 'https://vddynasty.petpooja.com/menu',
        borderColor: 'emerald-500',
        opened: 'April 2026',
        landmark: 'CDA Sector-9',
        intro: 'VDumpling Dynasty came to Cuttack in April 2026. Find us in CDA Sector-9 for Mo:Mo, thukpa, pepper chicken, laphing and the rest of the menu, with seating for groups.',
        nearby: ['CDA', 'Sector 9', 'Bidanasi', 'Cuttack'],
    },
    {
        id: 'jatni',
        name: 'VDD Jatni',
        area: 'Jatni',
        city: 'Jatni',
        district: 'Khordha',
        streetAddress: 'Near Union Bank, Kolkata Sweet Lane, Bali Sahi Chhak',
        postalCode: '752050',
        phone: '+919040018192',
        phoneDisplay: '+91 90400 18192',
        address: 'VDumpling Dynasty, Near Union Bank, Kolkata Sweet Lane, Bali Sahi Chhak, Jatni, Khordha, Odisha, India - 752050',
        shortAddress: 'Near Union Bank, Kolkata Sweet Lane, Bali Sahi Chhak, Jatni - 752050',
        mapQuery: 'VDumpling Dynasty Near Union Bank Kolkata Sweet Lane Bali Sahi Chhak Jatni Khordha',
        // ── Online ordering switch ──────────────────────────────────────────
        // Jatni is open for dine-in and calls, but online ordering has not
        // started. To switch it on: put the ordering link in orderUrl and set
        // orderingEnabled to true. Nothing else needs to change.
        orderUrl: null,
        orderingEnabled: false,
        orderingNote: 'Online ordering for Jatni opens soon. Until then, please call the outlet to order.',
        borderColor: 'nepal-red',
        opened: 'August 2026',
        landmark: 'Near Union Bank, on Kolkata Sweet Lane',
        intro: 'Our newest kitchen opened in Jatni in August 2026. It is the nearest VDumpling Dynasty to IIT Bhubaneswar and NISER, serving pahadi Mo:Mo, thukpa, Schezwan noodles and more.',
        nearby: ['Jatni', 'Khordha Road', 'IIT Bhubaneswar', 'NISER'],
    },
];

// Outlets that are open for business (ordering, calls, directions CTAs)
export const ACTIVE_OUTLETS = OUTLETS.filter((o) => !o.comingSoon);

// Helper to get the Google Maps link for an outlet.
// When an outlet has `mapsUrl` (the share link of its verified Google Business
// Profile), that is used. Until then it falls back to a Maps search.
export const getMapUrl = (outlet) => {
    if (outlet.mapsUrl) return outlet.mapsUrl;
    const query = encodeURIComponent(outlet.mapQuery || outlet.address);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
};

// Embeddable map for an outlet page (no API key needed)
export const getMapEmbedUrl = (outlet) => {
    const query = encodeURIComponent(outlet.mapQuery || outlet.address);
    return `https://www.google.com/maps?q=${query}&output=embed`;
};

export const getOutletPath = (outlet) => `/outlets/${outlet.id}`;
export const getOutletById = (id) => OUTLETS.find((o) => o.id === id);

// Can customers order online from this outlet right now?
// An outlet needs an ordering link, and must not be switched off.
export const canOrderOnline = (outlet) =>
    Boolean(outlet && !outlet.comingSoon && outlet.orderUrl && outlet.orderingEnabled !== false);
