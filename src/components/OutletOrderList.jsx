import React from 'react';
import { MapPin, Phone, ExternalLink } from 'lucide-react';
import { ACTIVE_OUTLETS } from '../data/outlets';
import { getOrderingChannels } from '../config/ordering';

// One row per outlet, with a button for each way of ordering that is
// switched on for it in src/config/ordering.js. Used by the Order pop-up and
// the scan-and-order page, so both always show the same choices.
const TONES = {
    dark: {
        row: 'rounded-2xl border border-white/10 bg-white/[0.04] p-4',
        icon: 'w-10 h-10 rounded-xl bg-crimson/15 text-crimson flex items-center justify-center flex-shrink-0',
        name: 'block font-display font-bold text-white',
        address: 'block text-white/50 text-xs mt-0.5',
        primary: 'bg-crimson text-white hover:bg-crimson-deep',
        secondary: 'border border-white/20 text-white hover:border-crimson',
        none: 'text-white/50 text-xs',
    },
    light: {
        row: 'rounded-xl border-2 border-gray-200 bg-white p-4',
        icon: 'w-10 h-10 rounded-xl bg-red-50 text-nepal-red flex items-center justify-center flex-shrink-0',
        name: 'block font-bold text-gray-900',
        address: 'block text-gray-500 text-xs mt-0.5',
        primary: 'bg-nepal-red text-white hover:bg-red-700',
        secondary: 'border border-gray-300 text-gray-900 hover:border-nepal-red',
        none: 'text-gray-500 text-xs',
    },
};

const OutletOrderList = ({ tone = 'dark', onChoose }) => {
    const t = TONES[tone];
    return (
        <ul className="space-y-2.5">
            {ACTIVE_OUTLETS.map((outlet) => {
                const channels = getOrderingChannels(outlet);
                return (
                    <li key={outlet.id} className={t.row} data-outlet={outlet.id}>
                        <div className="flex items-start gap-3">
                            <span className={t.icon}><MapPin size={17} /></span>
                            <span className="flex-1 min-w-0">
                                <span className={t.name}>{outlet.name.replace('VDD ', '')}</span>
                                <span className={t.address}>{outlet.shortAddress}</span>
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                            {channels.length === 0 && (
                                <span className={t.none}>Visit the outlet to order.</span>
                            )}
                            {channels.map((c, i) => (
                                <a
                                    key={c.id}
                                    href={c.href}
                                    data-channel={c.id}
                                    onClick={onChoose}
                                    {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    className={`inline-flex items-center gap-1.5 rounded-full text-xs font-bold px-3.5 py-2 transition-colors ${i === 0 ? t.primary : t.secondary}`}
                                >
                                    {c.id === 'call' ? <Phone size={13} /> : <ExternalLink size={13} />}
                                    {c.id === 'call' ? `Call ${outlet.phoneDisplay}` : c.label}
                                </a>
                            ))}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
};

export default OutletOrderList;
