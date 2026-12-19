const id = 'G-VH8CM5EP7D';
const disable = 'ga-disable-' + id;
let previous = null;
function tag() { window.vddLayer.push(arguments); }

export function stopMeasurement(clear = false) {
  window[disable] = true;
  previous = null;
  if (!clear) return;
  for (const key of ['_ga', '_ga_' + id.slice(2)]) {
    document.cookie = key + '=; Max-Age=0; Path=/; Secure';
  }
}

// Called only for allowlisted routes after explicit consent.
export function measure(page, origin) {
  if (!page || location.origin !== origin) return stopMeasurement();
  window[disable] = false;
  const details = {
    page_location: origin + page, page_referrer: origin + '/',
    page_title: 'VDumpling Dynasty ' + page,
    vdd_path: page, vdd_outlet: page.startsWith('/outlets/') ? page.split('/')[2] : 'none'
  };
  if (!document.getElementById(id)) {
    window.vddLayer = window.vddLayer || [];
    // Set defaults before the upgraded Google container's initialization trigger.
    tag('set', { send_page_view: false, allow_google_signals: false,
      allow_ad_personalization_signals: false, cookie_domain: 'none' });
    tag('js', new Date());
    tag('config', id, { ...details, send_page_view: false, cookie_domain: 'none',
      allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.id = id;
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id + '&l=vddLayer';
    document.head.appendChild(script);
  }
  if (page !== previous) {
    tag('set', details);
    tag('event', 'page_view', details);
    previous = page;
  }
  return action => {
    if (!window[disable] && previous === page && location.pathname === page)
      tag('event', action, details);
  };
}
