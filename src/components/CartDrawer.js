import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
import { X, Minus, Plus, ShoppingCart, Truck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { handlingChargeFor, initialZone, HANDLING_RULES_TEXT } from '../lib/delivery';
export default function CartDrawer({ isOpen, onClose, onProceedToCheckout }) {
    const { cart, removeFromCart, updateCartQuantity, cartTotal, setPage, transportZones } = useApp();
    // BUILD 100: the drawer used to promise "FREE (Kalikiri Zone)" delivery
    // and a total without handling, then checkout charged both. It now uses
    // the same rules and the same starting zone as checkout.
    const handlingCharge = handlingChargeFor(cart);
    const zone = initialZone(transportZones);
    const deliveryCharge = zone ? Number(zone.charge) || 0 : 0;
    const estimatedTotal = cartTotal + handlingCharge + deliveryCharge;
    const drawerRef = useRef(null);
    const closeRef = useRef(null);
    // App passes a new inline onClose each render; read it through a ref so
    // the effect below runs only when the drawer opens or closes.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    // BUILD 94 a11y: Escape closes the drawer, focus moves into it on open
    // and returns to whatever opened it (the cart button) on close.
    useEffect(() => {
        if (!isOpen)
            return;
        const opener = document.activeElement;
        closeRef.current?.focus();
        const onKey = (event) => {
            if (event.key === 'Escape') {
                onCloseRef.current();
                return;
            }
            if (event.key !== 'Tab') return;
            const buttons = drawerRef.current.querySelectorAll('button:not(:disabled)');
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            const edge = event.shiftKey ? first : last;
            if (document.activeElement === edge || !drawerRef.current.contains(document.activeElement)) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('keydown', onKey);
            if (opener instanceof HTMLElement && document.contains(opener))
                opener.focus();
        };
    }, [isOpen]);
    if (!isOpen)
        return null;
    return (_jsxs("div", { ref: drawerRef, role: "dialog", "aria-modal": "true", "aria-labelledby": "cart-drawer-title", className: "fixed inset-0 z-[100] overflow-hidden", children: [_jsx("div", { onClick: onClose, className: "absolute inset-0 bg-obsidian/80 backdrop-blur-sm transition-opacity" }), _jsx("div", { className: "absolute inset-y-0 right-0 flex w-full max-w-md", children: _jsxs("div", { className: "w-full bg-charcoal/95 backdrop-blur-3xl border-l border-gunmetal text-ivory flex flex-col justify-between shadow-[-10px_0_40px_rgba(0,0,0,0.5)]", children: [_jsxs("div", { className: "p-6 border-b border-gunmetal flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center space-x-2", children: [_jsx(ShoppingCart, { className: "w-5 h-5 text-ivory" }), _jsx("h2", { id: "cart-drawer-title", className: "text-lg font-bold text-ivory", children: "Your Construction Cart" })] }), _jsx("button", { ref: closeRef, type: "button", onClick: onClose, "aria-label": "Close cart", className: "p-1 rounded-lg text-silver hover:text-ivory hover:bg-charcoal", children: _jsx(X, { className: "w-5 h-5" }) })] }), _jsx("div", { className: "min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-6 space-y-4", children: cart.length === 0 ? (_jsxs("div", { className: "h-full flex flex-col items-center justify-center text-center text-silver space-y-3", children: [_jsx(ShoppingCart, { className: "w-12 h-12 text-silver" }), _jsx("p", { className: "text-sm font-medium", children: "Your cart is empty." }), _jsx("p", { className: "text-xs text-silver max-w-xs", children: "Explore our catalog for cement, steel rebar, cutting blades, and hardware tools." }), _jsx("button", { onClick: () => { onClose(); setPage('products'); }, className: "btn-purchase px-5 py-2.5 rounded-xl text-xs", children: "Return to Shop" })] })) : (cart.map((item, idx) => {
                                let price = item.product.price;
                                if (item.selectedSize && item.product.sizes) {
                                    const sizeData = item.product.sizes.find(s => s.size === item.selectedSize);
                                    if (sizeData)
                                        price = sizeData.price;
                                }
                                const lineTotal = price * item.quantity;
                                // BUILD 77 audit fix: disable + at the stock limit.
                                const sizeData = item.selectedSize && item.product.sizes ? item.product.sizes.find(s => s.size === item.selectedSize) : undefined;
                                const maxStock = sizeData ? sizeData.stock : item.product.stock;
                                const atStockLimit = maxStock > 0 && item.quantity >= maxStock;
                                return (_jsxs("div", { className: "bg-obsidian p-3.5 rounded-xl border border-gunmetal flex items-center space-x-3 backdrop-blur-sm shadow-md animate-[slideIn_0.3s_ease-out]", children: [_jsx("img", { loading: "lazy", decoding: "async", src: item.product.image, alt: item.product.name, className: "w-16 h-16 object-cover rounded-lg shrink-0 border border-gunmetal" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("h4", { className: "text-xs font-bold text-ivory truncate", children: item.product.name }), item.selectedSize && (_jsxs("span", { className: "text-xs bg-lime/15 text-lime px-2 py-0.5 rounded border border-brand-500/30 font-bold inline-block mt-0.5", children: ["Size: ", item.selectedSize] })), _jsxs("div", { className: "mt-2 flex items-center justify-between", children: [_jsxs("div", { className: "flex items-center space-x-1 bg-charcoal rounded border border-gunmetal", children: [_jsx("button", { type: "button", "aria-label": `Decrease quantity of ${item.product.name}`, onClick: () => updateCartQuantity(item.product.id, item.quantity - 1, item.selectedSize), className: "min-h-11 min-w-11 inline-flex items-center justify-center px-2 py-0.5 text-silver hover:text-ivory font-bold text-xs", children: _jsx(Minus, { className: "w-3 h-3" }) }), _jsx("span", { className: "text-xs font-bold text-ivory px-1", children: item.quantity }), _jsx("button", { type: "button", "aria-label": `Increase quantity of ${item.product.name}`, onClick: () => updateCartQuantity(item.product.id, item.quantity + 1, item.selectedSize), disabled: atStockLimit, title: atStockLimit ? 'No more stock available' : undefined, className: "min-h-11 min-w-11 inline-flex items-center justify-center px-2 py-0.5 text-silver hover:text-ivory font-bold text-xs disabled:opacity-40 disabled:cursor-not-allowed", children: _jsx(Plus, { className: "w-3 h-3" }) })] }), _jsxs("div", { className: "text-right", children: [_jsxs("div", { className: "text-xs font-bold text-ivory", children: ["\u20B9", lineTotal.toLocaleString('en-IN')] }), _jsxs("div", { className: "text-xs text-silver", children: ["(\u20B9", price, "/unit)"] })] })] })] }), _jsx("button", { type: "button", "aria-label": `Remove ${item.product.name} from cart`, onClick: () => removeFromCart(item.product.id, item.selectedSize), className: "text-silver hover:text-brand-400 p-1 transition", children: _jsx(X, { className: "w-4 h-4" }) })] }, `${item.product.id}-${item.selectedSize}-${idx}`));
                            })) }), cart.length > 0 && (_jsxs("div", { className: "p-6 bg-obsidian border-t border-gunmetal space-y-4", children: [_jsxs("div", { className: "space-y-1.5 text-xs text-silver", children: [_jsxs("div", { className: "flex justify-between", children: [_jsx("span", { children: "Subtotal" }), _jsxs("span", { className: "font-bold text-ivory", children: ["\u20B9", cartTotal.toLocaleString('en-IN')] })] }), handlingCharge > 0 && _jsxs("div", { className: "flex justify-between", children: [_jsx("span", { children: "Handling" }), _jsxs("span", { className: "font-bold text-ivory", children: ["\u20B9", handlingCharge.toLocaleString('en-IN')] })] }), zone && _jsxs("div", { className: "flex justify-between gap-3", children: [_jsxs("span", { children: ["Site delivery (", zone.name, ")"] }), _jsxs("span", { className: "font-bold text-ivory whitespace-nowrap", children: ["\u20B9", deliveryCharge.toLocaleString('en-IN')] })] }), _jsxs("div", { className: "flex justify-between pt-2 border-t border-gunmetal text-sm font-bold text-ivory", children: [_jsx("span", { children: "Total Estimated Amount" }), _jsxs("span", { className: "text-ivory", "data-testid": "drawer-total", children: ["\u20B9", estimatedTotal.toLocaleString('en-IN')] })] }), _jsx("p", { className: "text-xs text-silver leading-relaxed pt-1", children: "Change the delivery zone or choose free store pickup at checkout." }), handlingCharge > 0 && _jsx("p", { className: "text-xs text-silver leading-relaxed", children: HANDLING_RULES_TEXT })] }), _jsxs("div", { className: "flex items-center space-x-2 text-xs text-silver bg-charcoal p-2.5 rounded-lg border border-gunmetal", children: [_jsx(Truck, { className: "w-4 h-4 text-ivory shrink-0" }), _jsx("span", { children: "Heavy fleet lorry unloading directly at your building site." })] }), _jsxs("button", { onClick: onProceedToCheckout, className: "btn-purchase w-full py-3.5 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-lg", children: [_jsx("span", { children: "Proceed to Order Checkout" }), _jsx(ArrowRight, { className: "w-4 h-4" })] })] }))] }) })] }));
}
