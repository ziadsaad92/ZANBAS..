(() => {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const store = window.MarketStore;
        const grid = document.querySelector('.shop-product-grid');
        if (!store || !grid) return;

        const cards = Array.from(grid.querySelectorAll('.shop-product-card'));
        const search = document.getElementById('product-search');
        const sort = document.getElementById('sort-by');
        const title = document.getElementById('collection-title');
        const count = document.getElementById('products-count');
        const categoryNames = {
            electronics: 'Electronics',
            watches: 'Watches',
            shoes: 'Shoes',
            'home-living': 'Home & Living'
        };

        function selectedValues(name) {
            return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`))
                .map((input) => input.value);
        }

        function updateCollectionTitle() {
            const selectedCategories = selectedValues('category');
            if (selectedCategories.length === 1) {
                title.textContent = categoryNames[selectedCategories[0]];
            } else if (selectedCategories.length > 1) {
                title.textContent = 'Selected Collections';
            } else {
                title.textContent = 'Explore All Products';
            }
        }

        function updateFilterStyles() {
            document.querySelectorAll('.filter-group label').forEach((label) => {
                const input = label.querySelector('input');
                label.classList.toggle('is-selected', input.checked);
            });
        }

        function sortCards() {
            const mode = sort.value;
            const sortedCards = [...cards].sort((a, b) => {
                if (mode === 'low-to-high' || mode === 'high-to-low') {
                    const priceA = Number(a.querySelector('.product-card-bottom strong').textContent.replace(/[^\d.]/g, ''));
                    const priceB = Number(b.querySelector('.product-card-bottom strong').textContent.replace(/[^\d.]/g, ''));
                    return mode === 'low-to-high' ? priceA - priceB : priceB - priceA;
                }
                if (mode === 'newest') return Number(b.dataset.order) - Number(a.dataset.order);
                return Number(a.dataset.order) - Number(b.dataset.order);
            });
            sortedCards.forEach((card) => grid.appendChild(card));
        }

        function applyFilters() {
            const categories = selectedValues('category');
            const brands = selectedValues('brand');
            const priceRange = document.querySelector('input[name="price"]:checked')?.value || '';
            const minimumRating = Number(document.querySelector('input[name="rating"]:checked')?.value || 0);
            const query = search.value.trim().toLowerCase();
            let visibleCount = 0;

            cards.forEach((card) => {
                const price = Number(card.querySelector('.product-card-bottom strong').textContent.replace(/[^\d.]/g, ''));
                const rating = Number(card.dataset.rating);
                const matchesPrice =
                    !priceRange ||
                    (priceRange === 'under-50' && price < 50) ||
                    (priceRange === '50-150' && price >= 50 && price < 150) ||
                    (priceRange === '150-500' && price >= 150 && price <= 500) ||
                    (priceRange === 'over-500' && price > 500);
                const matchesSearch = !query || card.textContent.toLowerCase().includes(query);
                const matchesCategory = categories.length === 0 || categories.includes(card.dataset.category);
                const matchesBrand = brands.length === 0 || brands.includes(card.dataset.brand);
                const matchesRating = rating >= minimumRating;
                const visible = matchesSearch && matchesCategory && matchesBrand && matchesPrice && matchesRating;

                card.hidden = !visible;
                if (visible) visibleCount += 1;
            });

            count.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'product' : 'products'}`;
            updateCollectionTitle();
            updateFilterStyles();
        }

        function ensureStatusElement() {
            let status = document.getElementById('shop-action-status');
            if (!status) {
                status = document.createElement('p');
                status.id = 'shop-action-status';
                status.setAttribute('role', 'status');
                status.setAttribute('aria-live', 'polite');
                status.style.cssText = 'min-height:1.5em;margin:12px 0;color:var(--shop-muted);font-size:12px;';
                grid.insertAdjacentElement('afterend', status);
            }
            return status;
        }

        function syncWishlistButtons() {
            const wishlist = store.readWishlist();
            cards.forEach((card) => {
                const button = card.querySelector('.product-wishlist');
                const isSaved = wishlist.includes(card.dataset.id);
                button.textContent = isSaved ? '♥' : '♡';
                button.classList.toggle('is-wishlisted', isSaved);
                button.setAttribute('aria-pressed', String(isSaved));
                button.setAttribute('aria-label', `${isSaved ? 'Remove' : 'Add'} ${card.querySelector('h3').textContent} ${isSaved ? 'from' : 'to'} wishlist`);
            });
        }

        let selectedPriceRange = document.querySelector('input[name="price"]:checked')?.value || '';
        const priceInputs = document.querySelectorAll('input[name="price"]');
        priceInputs.forEach((input) => {
            input.addEventListener('click', () => {
                if (selectedPriceRange !== input.value) return;
                window.setTimeout(() => {
                    if (selectedPriceRange !== input.value) return;
                    input.checked = false;
                    selectedPriceRange = '';
                    applyFilters();
                }, 0);
            });
            input.addEventListener('change', () => {
                selectedPriceRange = input.checked ? input.value : '';
            });
        });

        document.querySelectorAll('input[name="category"], input[name="brand"], input[name="rating"], input[name="price"]')
            .forEach((input) => input.addEventListener('change', applyFilters));
        search.addEventListener('input', applyFilters);
        sort.addEventListener('change', () => {
            sortCards();
            applyFilters();
        });

        document.querySelector('.clear-filters').addEventListener('click', () => {
            document.querySelectorAll('.shop-sidebar input').forEach((input) => {
                input.checked = false;
            });
            selectedPriceRange = '';
            search.value = '';
            sort.value = 'featured';
            sortCards();
            applyFilters();
            search.focus();
        });

        document.querySelectorAll('[data-filter-category]').forEach((link) => {
            link.addEventListener('click', () => {
                const category = link.dataset.filterCategory;
                document.querySelectorAll('input[name="category"]').forEach((input) => {
                    input.checked = input.value === category;
                });
                applyFilters();
            });
        });

        const requestedCategory = new URLSearchParams(window.location.search).get('category');
        if (categoryNames[requestedCategory]) {
            document.querySelectorAll('input[name="category"]').forEach((input) => {
                input.checked = input.value === requestedCategory;
            });
        }

        grid.addEventListener('click', (event) => {
            const wishlistButton = event.target.closest('.product-wishlist');
            if (wishlistButton) {
                event.preventDefault();
                event.stopPropagation();
                const card = wishlistButton.closest('.shop-product-card');
                store.toggleWishlist(card.dataset.id);
                syncWishlistButtons();
                ensureStatusElement().textContent = wishlistButton.getAttribute('aria-pressed') === 'true'
                    ? `${card.querySelector('h3').textContent} added to wishlist.`
                    : `${card.querySelector('h3').textContent} removed from wishlist.`;
                return;
            }

            const addButton = event.target.closest('.add-to-cart');
            if (addButton) {
                const card = addButton.closest('.shop-product-card');
                const price = Number(card.querySelector('.product-card-bottom strong').textContent.replace(/[^\d.]/g, ''));
                const image = card.querySelector('.shop-product-image img');
                store.addToCart({
                    id: card.dataset.id,
                    name: card.querySelector('.shop-product-info h3').textContent.trim(),
                    price,
                    image: image.getAttribute('src'),
                    category: categoryNames[card.dataset.category]
                });
                return;
            }

        });

        const newsletter = document.querySelector('.shop-newsletter-form');
        newsletter.addEventListener('submit', (event) => {
            event.preventDefault();
            const emailInput = newsletter.querySelector('input[type="email"]');
            const email = emailInput.value.trim().toLowerCase();
            const isValidEmail = email && emailInput.validity.valid;
            const subscriptions = JSON.parse(localStorage.getItem('marketNewsletter') || '[]');
            const status = document.createElement('p');
            status.setAttribute('role', isValidEmail ? 'status' : 'alert');
            status.setAttribute('aria-live', isValidEmail ? 'polite' : 'assertive');
            status.style.cssText = `margin:12px auto 0;color:${isValidEmail ? 'var(--shop-muted)' : '#c65d54'};font-size:12px;`;
            emailInput.classList.toggle('invalid', !isValidEmail);
            emailInput.setAttribute('aria-invalid', String(!isValidEmail));

            if (!isValidEmail) {
                status.textContent = email ? 'Enter a valid email address.' : 'Please enter your email address.';
                emailInput.focus();
            } else if (subscriptions.includes(email)) {
                status.textContent = 'This email is already subscribed on this device.';
            } else {
                subscriptions.push(email);
                localStorage.setItem('marketNewsletter', JSON.stringify(subscriptions));
                status.textContent = 'Thank you for subscribing! This demo saves subscriptions in this browser only.';
                newsletter.reset();
            }

            newsletter.nextElementSibling?.remove();
            newsletter.insertAdjacentElement('afterend', status);
        });
        newsletter.querySelector('input[type="email"]').addEventListener('input', (event) => {
            event.currentTarget.classList.remove('invalid');
            event.currentTarget.setAttribute('aria-invalid', 'false');
            newsletter.nextElementSibling?.remove();
        });

        sortCards();
        applyFilters();
        syncWishlistButtons();
    });
})();
