(() => {
    'use strict';

    const CART_KEY = 'marketCart';
    const THEME_KEY = 'marketTheme';
    const WISHLIST_KEY = 'marketWishlist';
    const FREE_SHIPPING_THRESHOLD = 150;
    const SHIPPING_FEE = 10;
    const TAX_RATE = 0.05;
    const COUPON_CODE = 'MARKET10';
    let toastTimer;

    function readCart() {
        const serialized = localStorage.getItem(CART_KEY);
        if (!serialized) return { items: [], coupon: null };

        const cart = JSON.parse(serialized);
        if (!cart || !Array.isArray(cart.items) || (cart.coupon !== null && cart.coupon !== COUPON_CODE)) {
            throw new Error('Saved cart data is invalid.');
        }

        cart.items.forEach((item) => {
            if (
                !item ||
                typeof item.id !== 'string' ||
                typeof item.name !== 'string' ||
                typeof item.image !== 'string' ||
                typeof item.category !== 'string' ||
                !Number.isFinite(item.price) ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                throw new Error('A saved cart item is invalid.');
            }

            const imageUrl = new URL(item.image, window.location.href);
            if (!['http:', 'https:'].includes(imageUrl.protocol)) {
                throw new Error('A saved cart image URL is invalid.');
            }
        });

        return cart;
    }

    function writeCart(cart) {
        if (!cart || !Array.isArray(cart.items)) {
            throw new TypeError('Cart must contain an items array.');
        }
        if (cart.coupon !== null && cart.coupon !== COUPON_CODE) {
            throw new TypeError('Unsupported discount code.');
        }

        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateCartCount(cart);
        window.dispatchEvent(new CustomEvent('marketcartchange', { detail: cart }));
    }

    function updateCartCount(cart) {
        const currentCart = cart || readCart();
        const count = currentCart.items.reduce((total, item) => total + item.quantity, 0);

        document.querySelectorAll('.cart-link').forEach((link) => {
            const countElement = link.querySelector('#nav-cart-count, .nav-cart-count');
            if (countElement) {
                const hasPreviousCount = countElement.dataset.cartCount !== undefined;
                const previousCount = Number(countElement.dataset.cartCount);
                countElement.textContent = String(count);
                countElement.dataset.cartCount = String(count);
                countElement.classList.toggle('has-items', count > 0);
                link.setAttribute('aria-label', `Shopping cart, ${count} ${count === 1 ? 'item' : 'items'}`);

                if (hasPreviousCount && previousCount !== count) {
                    countElement.classList.remove('is-updating');
                    void countElement.offsetWidth;
                    countElement.classList.add('is-updating');
                    window.setTimeout(() => countElement.classList.remove('is-updating'), 450);
                }
            } else {
                link.textContent = `Cart (${count})`;
                link.setAttribute('aria-label', `Shopping cart, ${count} ${count === 1 ? 'item' : 'items'}`);
            }
        });
    }

    function showCartToast(product, cart) {
        let toast = document.getElementById('market-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'market-toast';
            toast.className = 'market-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.setAttribute('aria-atomic', 'true');

            const icon = document.createElement('span');
            icon.className = 'market-toast-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.textContent = '✓';

            const copy = document.createElement('span');
            copy.className = 'market-toast-copy';
            const title = document.createElement('strong');
            title.textContent = 'Added to your cart';
            const detail = document.createElement('span');
            detail.className = 'market-toast-detail';
            copy.append(title, detail);

            const cartLink = document.createElement('a');
            cartLink.className = 'market-toast-link';
            cartLink.href = 'cart.html';
            cartLink.textContent = 'View cart';

            const close = document.createElement('button');
            close.className = 'market-toast-close';
            close.type = 'button';
            close.setAttribute('aria-label', 'Dismiss cart confirmation');
            close.textContent = '×';
            close.addEventListener('click', () => {
                window.clearTimeout(toastTimer);
                toast.classList.remove('is-visible');
            });

            toast.append(icon, copy, cartLink, close);
            document.body.appendChild(toast);
        }

        const totalItems = cart.items.reduce((total, item) => total + item.quantity, 0);
        const detail = toast.querySelector('.market-toast-detail');
        detail.textContent = `${product.name} · ${totalItems} ${totalItems === 1 ? 'item' : 'items'} in cart`;
        toast.classList.add('is-visible');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3600);
    }

    function getTotals(cart) {
        const currentCart = cart || readCart();
        const subtotal = currentCart.items.reduce((total, item) => total + item.price * item.quantity, 0);
        const discount = currentCart.coupon === COUPON_CODE ? subtotal * 0.1 : 0;
        const taxableSubtotal = subtotal - discount;
        const shipping = subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
        const tax = taxableSubtotal * TAX_RATE;

        return {
            subtotal,
            shipping,
            tax,
            discount,
            total: taxableSubtotal + shipping + tax
        };
    }

    function addToCart(product) {
        if (
            !product ||
            typeof product.id !== 'string' ||
            typeof product.name !== 'string' ||
            typeof product.image !== 'string' ||
            typeof product.category !== 'string' ||
            !Number.isFinite(product.price) ||
            product.price < 0
        ) {
            throw new TypeError('Product data is invalid.');
        }

        const cart = readCart();
        const existing = cart.items.find((item) => item.id === product.id);
        if (existing) {
            existing.quantity += 1;
        } else {
            cart.items.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image,
                category: product.category,
                quantity: 1
            });
        }
        writeCart(cart);
        showCartToast(product, cart);
        return cart;
    }

    function setQuantity(id, quantity) {
        const cart = readCart();
        const item = cart.items.find((entry) => entry.id === id);
        if (!item) throw new Error(`Cart item not found: ${id}`);
        if (!Number.isInteger(quantity) || quantity < 1) {
            throw new RangeError('Quantity must be a positive whole number.');
        }
        item.quantity = quantity;
        writeCart(cart);
    }

    function removeFromCart(id) {
        const cart = readCart();
        cart.items = cart.items.filter((item) => item.id !== id);
        if (cart.items.length === 0) cart.coupon = null;
        writeCart(cart);
    }

    function clearCart() {
        writeCart({ items: [], coupon: null });
    }

    function applyCoupon(code) {
        const normalizedCode = String(code || '').trim().toUpperCase();
        if (normalizedCode !== COUPON_CODE) return false;
        const cart = readCart();
        if (cart.items.length === 0) return false;
        cart.coupon = COUPON_CODE;
        writeCart(cart);
        return true;
    }

    function removeCoupon() {
        const cart = readCart();
        cart.coupon = null;
        writeCart(cart);
    }

    function readWishlist() {
        const serialized = localStorage.getItem(WISHLIST_KEY);
        if (!serialized) return [];
        const wishlist = JSON.parse(serialized);
        if (!Array.isArray(wishlist) || wishlist.some((id) => typeof id !== 'string')) {
            throw new Error('Saved wishlist data is invalid.');
        }
        return wishlist;
    }

    function toggleWishlist(id) {
        if (typeof id !== 'string' || !id) throw new TypeError('Product ID is required.');
        const wishlist = readWishlist();
        const index = wishlist.indexOf(id);
        if (index >= 0) {
            wishlist.splice(index, 1);
        } else {
            wishlist.push(id);
        }
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
        return index < 0;
    }

    function formatMoney(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    function applyTheme(theme) {
        if (theme !== 'light' && theme !== 'dark') {
            throw new TypeError('Theme must be light or dark.');
        }
        document.documentElement.dataset.theme = theme;
        localStorage.setItem(THEME_KEY, theme);

        document.querySelectorAll('#theme-toggle').forEach((button) => {
            const nextTheme = theme === 'dark' ? 'light' : 'dark';
            button.textContent = theme === 'dark' ? '☀' : '☾';
            button.setAttribute('aria-label', `Switch to ${nextTheme} mode`);
            button.title = `Switch to ${nextTheme} mode`;
        });
    }

    const storedTheme = localStorage.getItem(THEME_KEY);
    if (storedTheme === 'light' || storedTheme === 'dark') {
        document.documentElement.dataset.theme = storedTheme;
    }

    document.addEventListener('DOMContentLoaded', () => {
        applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
        updateCartCount();

        document.querySelectorAll('#theme-toggle').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
                applyTheme(nextTheme);
            });
        });
    });

    window.addEventListener('storage', (event) => {
        if (event.key === CART_KEY) updateCartCount();
        if (event.key === THEME_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
            document.documentElement.dataset.theme = event.newValue;
        }
    });

    window.MarketStore = Object.freeze({
        readCart,
        writeCart,
        addToCart,
        setQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        getTotals,
        toggleWishlist,
        readWishlist,
        formatMoney,
        updateCartCount,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD
    });
})();
