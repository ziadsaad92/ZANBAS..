// ZANBAS – Product Details page
(() => {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const store = window.MarketStore;
        const products = window.ZanbasProducts || [];
        const root = document.getElementById('product-root');
        if (!store || !root) return;

        const id = new URLSearchParams(window.location.search).get('id');
        const product = products.find((p) => p.id === id);

        function el(tag, className, text) {
            const node = document.createElement(tag);
            if (className) node.className = className;
            if (text !== undefined) node.textContent = text;
            return node;
        }

        const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

        function cartPayload(p) {
            return { id: p.id, name: p.name, price: p.price, image: p.image, category: p.categoryName };
        }

        if (!product) {
            document.title = 'ZANBAS - Product not found';
            const box = el('div', 'pd-empty');
            box.append(
                el('h2', '', 'Product not found'),
                el('p', '', 'The product you are looking for does not exist or is no longer available.')
            );
            const back = el('a', 'pd-btn pd-btn-primary', 'Back to shop');
            back.href = 'shop.html';
            box.append(back);
            root.replaceChildren(box);
            return;
        }

        document.title = `ZANBAS - ${product.name}`;
        document.getElementById('pd-crumb-name').textContent = product.name;
        document.getElementById('pd-hero-title').textContent = product.name;
        const crumbCat = document.getElementById('pd-crumb-category');
        crumbCat.textContent = product.categoryName;
        crumbCat.href = `shop.html?category=${product.category}#products`;

        // ---- gallery
        const gallery = el('div', 'pd-gallery');
        const img = el('img');
        img.src = product.image;
        img.alt = product.name;
        gallery.append(img);
        if (product.tag) gallery.append(el('span', 'pd-tag', product.tag));

        // ---- info
        const info = el('div', 'pd-info');
        const catLink = el('a', 'pd-category', product.categoryName.toUpperCase());
        catLink.href = `shop.html?category=${product.category}#products`;
        const title = el('h2', 'pd-title', product.name);
        const rating = el('div', 'pd-rating');
        rating.append(el('span', 'pd-stars', stars(product.rating)), el('small', '', `${product.rating}.0 · ${product.reviews} reviews`));
        const price = el('p', 'pd-price', store.formatMoney(product.price));
        const shipNote = el('p', 'pd-ship-note',
            product.price >= store.freeShippingThreshold ? '✓ Eligible for free shipping' : `Free shipping on orders over ${store.formatMoney(store.freeShippingThreshold)}`);
        const desc = el('p', 'pd-description', product.description);
        const features = el('ul', 'pd-features');
        product.features.forEach((f) => features.append(el('li', '', f)));

        // quantity + actions
        const qtyRow = el('div', 'pd-qty-row');
        const qtyLabel = el('span', 'pd-qty-label', 'Quantity');
        const qty = el('div', 'pd-qty');
        const minus = el('button', '', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Decrease quantity');
        const qtyInput = el('input'); qtyInput.type = 'number'; qtyInput.min = '1'; qtyInput.max = '10'; qtyInput.value = '1'; qtyInput.setAttribute('aria-label', 'Quantity');
        const plus = el('button', '', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Increase quantity');
        qty.append(minus, qtyInput, plus);
        qtyRow.append(qtyLabel, qty);

        const clampQty = () => {
            let v = parseInt(qtyInput.value, 10);
            if (!Number.isFinite(v) || v < 1) v = 1;
            if (v > 10) v = 10;
            qtyInput.value = String(v);
            return v;
        };
        minus.addEventListener('click', () => { qtyInput.value = String(clampQty() - 1); clampQty(); });
        plus.addEventListener('click', () => { qtyInput.value = String(clampQty() + 1); clampQty(); });
        qtyInput.addEventListener('change', clampQty);

        const actions = el('div', 'pd-actions');
        const addBtn = el('button', 'pd-btn pd-btn-primary', 'Add to cart'); addBtn.type = 'button';
        const wishBtn = el('button', 'pd-btn pd-btn-ghost'); wishBtn.type = 'button';
        const syncWish = () => {
            const on = store.readWishlist().includes(product.id);
            wishBtn.textContent = on ? '♥ Saved to wishlist' : '♡ Add to wishlist';
            wishBtn.setAttribute('aria-pressed', String(on));
        };
        syncWish();
        wishBtn.addEventListener('click', () => { store.toggleWishlist(product.id); syncWish(); });

        addBtn.addEventListener('click', () => {
            const amount = clampQty();
            const existing = store.readCart().items.find((item) => item.id === product.id);
            const before = existing ? existing.quantity : 0;
            store.addToCart(cartPayload(product));
            if (before + amount > 1) store.setQuantity(product.id, before + amount);
        });
        const buyBtn = el('a', 'pd-btn pd-btn-ghost', 'View cart');
        buyBtn.href = 'cart.html';
        actions.append(addBtn, wishBtn, buyBtn);

        // accordions
        const makeDetails = (summary, nodes, open) => {
            const d = el('details', 'pd-accordion');
            if (open) d.open = true;
            d.append(el('summary', '', summary), ...nodes);
            return d;
        };
        const specs = el('dl', 'pd-specs');
        product.details.forEach(([k, v]) => { specs.append(el('dt', '', k), el('dd', '', v)); });
        const shipping = el('p', '', 'Fast delivery within 2–5 business days. Free shipping on orders over $150, otherwise a flat $10 fee.');
        const returns = el('p', '', 'Not happy with your purchase? Return it within 14 days in its original condition for a full refund.');

        info.append(catLink, title, rating, price, shipNote, desc, features, qtyRow, actions,
            makeDetails('Product details', [specs], true),
            makeDetails('Shipping', [shipping]),
            makeDetails('Returns', [returns]));

        const layout = el('div', 'pd-layout');
        layout.append(gallery, info);
        root.replaceChildren(layout);

        // ---- related products
        const relatedWrap = document.getElementById('pd-related');
        const related = [
            ...products.filter((p) => p.id !== product.id && p.category === product.category),
            ...products.filter((p) => p.id !== product.id && p.category !== product.category)
        ].slice(0, 4);
        const grid = relatedWrap.querySelector('.pd-related-grid');
        grid.replaceChildren();
        related.forEach((p) => {
            const card = el('article', 'pd-card');
            const link = el('a', 'pd-card-image'); link.href = `product.html?id=${encodeURIComponent(p.id)}`;
            const im = el('img'); im.src = p.image; im.alt = p.name; im.loading = 'lazy';
            link.append(im);
            const body = el('div', 'pd-card-body');
            const name = el('h3'); const nameLink = el('a', '', p.name); nameLink.href = link.href; name.append(nameLink);
            const row = el('div', 'pd-card-row');
            row.append(el('strong', '', store.formatMoney(p.price)));
            const btn = el('button', 'pd-card-add', 'Add to cart'); btn.type = 'button';
            btn.addEventListener('click', () => store.addToCart(cartPayload(p)));
            row.append(btn);
            body.append(el('span', 'pd-card-type', p.categoryName.toUpperCase()), name, row);
            card.append(link, body);
            grid.append(card);
        });
    });
})();
