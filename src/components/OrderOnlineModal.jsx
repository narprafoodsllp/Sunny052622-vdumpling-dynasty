import React, { useEffect } from 'react';
import { X, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ACTIVE_OUTLETS } from '../data/outlets';
import { anyOnlineOrdering } from '../config/ordering';
import OutletOrderList from './OutletOrderList';

// Site-wide order picker: choose an outlet, then one of the ways of ordering
// that are switched on for it in src/config/ordering.js.
const OrderOnlineModal = ({ isOpen, onClose }) => {
    const online = anyOnlineOrdering(ACTIVE_OUTLETS);
    // Lock body scroll while open
    useEffect(() => {
        if (!isOpen) return;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = ''; };
    }, [isOpen]);

    // Close on Escape
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[70] bg-ink/80 backdrop-blur-sm flex items-end sm:items-center justify-center"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Order: choose your outlet"
        >
            <div
                className="w-full sm:max-w-md bg-midnight border border-white/10 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_-20px_80px_rgba(0,0,0,0.6)]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="bg-crimson relative px-6 py-5 grain overflow-hidden">
                    <span className="absolute -right-3 -bottom-8 font-accent text-[6rem] text-white/10 select-none" aria-hidden="true">म:</span>
                    <div className="relative flex items-start justify-between gap-3">
                        <div>
                            <h2 className="font-display font-extrabold text-white text-2xl leading-tight">{online ? 'Order Online' : 'Order from an outlet'}</h2>
                            <p className="text-white/80 text-sm mt-1">{online ? 'Pick your outlet and how you would like to order' : 'Pick your outlet and call to place your order'}</p>
                        </div>
                        <button
                            onClick={onClose}
                            aria-label="Close"
                            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white active:scale-95 transition-all flex-shrink-0"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Outlets */}
                <div className="p-4 space-y-2.5 max-h-[55vh] overflow-y-auto">
                    <OutletOrderList tone="dark" onChoose={onClose} />
                    <Link
                        to="/menu"
                        onClick={onClose}
                        className="block text-center rounded-2xl border border-white/15 text-white font-bold text-sm py-3 hover:border-crimson transition-colors"
                    >
                        See the full menu with prices
                    </Link>
                </div>

                {/* Loyalty note: only relevant while online ordering is on */}
                {online && (
                <div className="px-5 pb-5">
                    <p className="flex items-start gap-2 text-[11px] leading-relaxed text-lantern/90 bg-lantern/10 border border-lantern/20 rounded-xl px-3.5 py-2.5">
                        <Info size={13} className="flex-shrink-0 mt-0.5" />
                        <span>Loyalty points don't apply on online orders — they're earned only on in-store (POS) billing.</span>
                    </p>
                </div>
                )}
            </div>
        </div>
    );
};

export default OrderOnlineModal;
