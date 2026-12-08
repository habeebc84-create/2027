import { productPath } from '../lib/seo';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ShoppingCart, Star, Package } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
export default function ProductCard({ product }) {
    const { addToCart, setSelectedProductId, setPage } = useApp();
    const [selectedSize, setSelectedSize] = useState(product.sizes?.[0]?.size || '');
    const [quantity, setQuantity] = useState(1);
    const currentPrice = (() => {
        if (selectedSize && product.sizes) {
            const sizeData = product.sizes.find(s => s.size === selectedSize);
            if (sizeData)
                return sizeData.price;
        }
        return product.price;
    })();
    // BUILD 65 audit fix: the card used to let quantity grow past stock
    // (detail page already capped it) and let out-of-stock items be added.
    const currentStock = (() => {
        if (selectedSize && product.sizes) {
            const sizeData = product.sizes.find(s => s.size === selectedSize);
            if (sizeData)
                return sizeData.stock;
        }
        return product.stock;
    })();
    const inStock = currentStock === undefined || currentStock > 0;
    const maxQty = currentStock === undefined ? 999 : Math.max(1, currentStock);
    const handleViewDetail = (event) => {
        if (event?.currentTarget.tagName === 'A') {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
        }
        setSelectedProductId(product.id);
        setPage('product-detail', product.id);
    };
    return (_jsxs("div", { className: "rounded-2xl bg-charcoal border border-gunmetal overflow-hidden hover:border-lime/60 transition-all duration-300 hover:shadow-[0_18px_44px_-20px_rgba(0,0,0,0.7)] flex flex-col group h-full", children: [_jsxs("div", { className: "relative overflow-hidden cursor-pointer", onClick: handleViewDetail, children: [_jsx("img", { loading: "lazy", decoding: "async", src: product.image, alt: product.name, className: "w-full h-44 sm:h-48 object-cover group-hover:scale-105 transition duration-500" }), _jsxs("div", { className: "absolute top-3 left-3 right-3 flex items-start justify-between gap-2", children: [product.featured ? (_jsxs("div", { className: "bg-lime text-obsidian px-2 py-0.5 rounded-full text-xs font-black flex items-center space-x-1 shrink-0", children: [_jsx(Star, { className: "w-3 h-3" }), _jsx("span", { children: "FEATURED" })] })) : _jsx("span", {}), _jsx("div", { className: "rounded-lg px-2 py-1 text-xs text-ivory font-bold border border-gunmetal bg-obsidian/85 backdrop-blur-md min-w-0 text-right leading-tight break-words", children: product.grade })] })] }), _jsxs("div", { className: "p-3 sm:p-4 flex-1 flex flex-col", children: [_jsx("div", { className: "text-xs text-lime font-semibold uppercase tracking-wider mb-1", children: product.category }), _jsx("h3", { className: "text-sm font-bold text-ivory leading-tight mb-2 hover:text-lime transition", children: _jsx("a", { href: productPath(product.id), onClick: handleViewDetail, className: "inline-flex items-center text-left cursor-pointer rounded min-h-[44px] py-1 focus-visible:outline-2 focus-visible:outline-offset-2", children: product.name }) }), _jsx("p", { className: "text-xs text-silver leading-relaxed mb-4 line-clamp-2 flex-1", children: product.description }), _jsxs("div", { className: "flex items-center space-x-1.5 mb-3", children: [_jsx(Package, { className: "w-3 h-3 text-silver" }), _jsx("span", { className: "text-xs text-silver font-semibold", children: product.brand })] }), product.sizes && product.sizes.length > 0 && (_jsxs("div", { className: "mb-3", children: [_jsx("label", { className: "text-xs font-bold text-silver block mb-1", children: "Select Size" }), _jsx("select", { "aria-label": `Size for ${product.name}`, value: selectedSize, onChange: e => setSelectedSize(e.target.value), className: "w-full min-h-[44px] bg-obsidian border border-gunmetal text-ivory px-3 py-2 rounded-xl text-sm focus:outline-none focus:border-lime transition", children: product.sizes.map(s => _jsxs("option", { value: s.size, children: [s.size, " - Rs.", s.price] }, s.size)) })] })), _jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mt-auto pt-3 border-t border-gunmetal", children: [_jsxs("div", { children: [_jsxs("div", { className: "text-lg font-black text-ivory", children: ["Rs.", currentPrice] }), _jsx("div", { className: "text-xs text-silver", children: product.type === 'cement' ? 'per bag' : product.type === 'steel' ? 'per kg' : 'per unit' })] }), _jsxs("div", { className: "flex items-center space-x-2", children: [_jsxs("div", { className: "flex items-center rounded-lg border border-gunmetal bg-obsidian", children: [_jsx("button", { onClick: () => setQuantity(Math.max(1, quantity - 1)), className: "min-h-11 min-w-11 inline-flex items-center justify-center text-silver hover:text-ivory text-base font-bold", "aria-label": `Decrease quantity of ${product.name}`, children: "-" }), _jsx("span", { className: "text-sm font-bold text-ivory px-1 min-w-[24px] text-center", "aria-live": "polite", children: quantity }), _jsx("button", { onClick: () => setQuantity(Math.min(maxQty, quantity + 1)), className: "min-h-11 min-w-11 inline-flex items-center justify-center text-silver hover:text-ivory text-base font-bold", "aria-label": `Increase quantity of ${product.name}`, children: "+" })] }), _jsx("button", { onClick: () => { if (inStock)
                                            addToCart(product, Math.min(maxQty, quantity), selectedSize); }, disabled: !inStock, className: "btn-purchase min-h-11 min-w-11 inline-flex items-center justify-center p-2.5 rounded-xl shadow-lg disabled:opacity-50", "aria-label": inStock ? `Add ${product.name} to cart` : `${product.name} is out of stock`, children: _jsx(ShoppingCart, { className: "w-4 h-4" }) })] })] })] })] }));
}
