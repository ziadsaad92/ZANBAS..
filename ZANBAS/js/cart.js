(() => {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const store = window.MarketStore;
        const cartItems = document.getElementById('cart-items');
        if (!store || !cartItems) return;

        const checkoutSection = document.getElementById('checkout-section');
        const checkoutButton = document.getElementById('checkout-button');
        const fullCheckoutLink = document.getElementById('full-checkout-link');
        const paymentForm = document.getElementById('payment-form');
        const cardFields = document.getElementById('card-fields');
        const cardNumber = document.getElementById('card-number');
        const cardExpiry = document.getElementById('card-expiry');
        let orderCompleted = false;

        function setText(id, value) {
            document.getElementById(id).textContent = value;
        }

        function makeCartItem(item) {
            const row = document.createElement('article');
            row.className = 'cart-item';
            row.dataset.id = item.id;

            const product = document.createElement('div');
            product.className = 'cart-product';
            const image = document.createElement('img');
            image.src = item.image;
            image.alt = item.name;
            const details = document.createElement('div');
            const name = document.createElement('h3');
            name.textContent = item.name;
            const category = document.createElement('small');
            category.textContent = item.category;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'remove-item';
            remove.dataset.action = 'remove';
            remove.setAttribute('aria-label', `Remove ${item.name} from cart`);
            const removeIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            removeIcon.classList.add('remove-item-icon');
            removeIcon.setAttribute('viewBox', '0 0 24 24');
            removeIcon.setAttribute('aria-hidden', 'true');
            const removePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            removePath.setAttribute('d', 'M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3');
            removeIcon.appendChild(removePath);
            const removeLabel = document.createElement('span');
            removeLabel.textContent = 'Remove';
            remove.append(removeIcon, removeLabel);
            details.append(name, category, remove);
            product.append(image, details);

            const price = document.createElement('div');
            price.className = 'cart-price';
            price.textContent = store.formatMoney(item.price);

            const quantity = document.createElement('div');
            quantity.className = 'quantity-control';
            const decrease = document.createElement('button');
            decrease.type = 'button';
            decrease.dataset.action = 'decrease';
            decrease.textContent = '−';
            decrease.disabled = item.quantity <= 1;
            decrease.setAttribute('aria-label', `Decrease ${item.name} quantity`);
            const quantityValue = document.createElement('span');
            quantityValue.textContent = String(item.quantity);
            const increase = document.createElement('button');
            increase.type = 'button';
            increase.dataset.action = 'increase';
            increase.textContent = '+';
            increase.setAttribute('aria-label', `Increase ${item.name} quantity`);
            quantity.append(decrease, quantityValue, increase);

            const total = document.createElement('div');
            total.className = 'cart-row-total';
            total.textContent = store.formatMoney(item.price * item.quantity);
            row.append(product, price, quantity, total);
            return row;
        }

        function updateSummary(cart) {
            const totals = store.getTotals(cart);
            setText('subtotal', store.formatMoney(totals.subtotal));
            setText('shipping', totals.shipping === 0 && totals.subtotal > 0 ? 'FREE' : store.formatMoney(totals.shipping));
            setText('tax', store.formatMoney(totals.tax));
            setText('grand-total', store.formatMoney(totals.total));

            const discountLine = document.getElementById('discount-line');
            discountLine.hidden = totals.discount === 0;
            setText('discount', `-${store.formatMoney(totals.discount)}`);

            const miniItems = document.getElementById('checkout-mini-items');
            miniItems.replaceChildren();
            cart.items.forEach((item) => {
                const row = document.createElement('div');
                row.className = 'checkout-mini-item';
                const description = document.createElement('span');
                description.textContent = `${item.name} × ${item.quantity}`;
                const price = document.createElement('strong');
                price.textContent = store.formatMoney(item.price * item.quantity);
                row.append(description, price);
                miniItems.appendChild(row);
            });

            setText('checkout-subtotal', store.formatMoney(totals.subtotal));
            setText('checkout-shipping', totals.shipping === 0 && totals.subtotal > 0 ? 'FREE' : store.formatMoney(totals.shipping));
            setText('checkout-tax', store.formatMoney(totals.tax));
            setText('checkout-total', store.formatMoney(totals.total));
            const checkoutDiscountLine = document.getElementById('checkout-discount-line');
            checkoutDiscountLine.hidden = totals.discount === 0;
            setText('checkout-discount', `-${store.formatMoney(totals.discount)}`);
        }

        function renderCart() {
            if (orderCompleted) return;
            const cart = store.readCart();
            const quantityCount = cart.items.reduce((total, item) => total + item.quantity, 0);
            cartItems.replaceChildren(...cart.items.map(makeCartItem));
            document.getElementById('empty-cart').hidden = cart.items.length > 0;
            document.querySelector('.cart-table-head').hidden = cart.items.length === 0;
            setText('cart-items-count', `(${quantityCount})`);
            checkoutButton.disabled = cart.items.length === 0;
            fullCheckoutLink.setAttribute('aria-disabled', String(cart.items.length === 0));
            fullCheckoutLink.tabIndex = cart.items.length === 0 ? -1 : 0;
            checkoutSection.hidden = true;

            const couponInput = document.getElementById('coupon-code');
            const couponMessage = document.getElementById('coupon-message');
            const removeCouponButton = document.getElementById('remove-coupon');
            if (cart.coupon) {
                couponInput.value = cart.coupon;
                couponMessage.textContent = 'MARKET10 applied: 10% off your subtotal.';
                couponMessage.classList.remove('is-error');
                removeCouponButton.hidden = false;
            } else if (couponInput.value.trim().toUpperCase() === 'MARKET10') {
                couponMessage.textContent = 'Apply MARKET10 to receive 10% off your subtotal.';
                removeCouponButton.hidden = true;
            } else {
                removeCouponButton.hidden = true;
            }
            updateSummary(cart);
        }

        function setError(input, message) {
            const field = input.closest('.field');
            field.classList.toggle('invalid', Boolean(message));
            input.classList.toggle('invalid', Boolean(message));
            field.querySelector('.field-error').textContent = message;
            return !message;
        }

        function setCardVisibility() {
            const cardSelected = paymentForm.querySelector('input[name="paymentMethod"]:checked').value === 'Card (Demo)';
            cardFields.hidden = !cardSelected;
            cardFields.querySelectorAll('input').forEach((input) => {
                input.required = cardSelected;
                if (!cardSelected) setError(input, '');
            });
        }

        document.getElementById('apply-coupon').addEventListener('click', () => {
            const input = document.getElementById('coupon-code');
            const message = document.getElementById('coupon-message');
            const cart = store.readCart();
            if (cart.items.length === 0) {
                message.textContent = 'Add a product before applying a discount code.';
                message.classList.add('is-error');
                return;
            }
            if (!store.applyCoupon(input.value)) {
                message.textContent = 'That code is not valid.';
                message.classList.add('is-error');
                return;
            }
            message.textContent = 'MARKET10 applied: 10% off your subtotal.';
            message.classList.remove('is-error');
            renderCart();
        });

        document.getElementById('coupon-code').addEventListener('input', () => {
            const message = document.getElementById('coupon-message');
            if (message.classList.contains('is-error')) {
                message.textContent = '';
                message.classList.remove('is-error');
            }
        });

        document.getElementById('remove-coupon').addEventListener('click', () => {
            store.removeCoupon();
            document.getElementById('coupon-code').value = '';
            renderCart();
            const message = document.getElementById('coupon-message');
            message.textContent = 'Discount code removed. Your total has been restored.';
            message.classList.remove('is-error');
        });

        cartItems.addEventListener('click', (event) => {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const row = button.closest('.cart-item');
            const item = store.readCart().items.find((entry) => entry.id === row.dataset.id);
            if (!item) throw new Error(`Cart item not found: ${row.dataset.id}`);

            if (button.dataset.action === 'remove') {
                store.removeFromCart(item.id);
            } else if (button.dataset.action === 'increase') {
                store.setQuantity(item.id, item.quantity + 1);
            } else if (button.dataset.action === 'decrease' && item.quantity > 1) {
                store.setQuantity(item.id, item.quantity - 1);
            }
            renderCart();
        });

        checkoutButton.addEventListener('click', () => {
            checkoutSection.hidden = false;
            checkoutSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });

        paymentForm.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
            input.addEventListener('change', setCardVisibility);
        });

        cardNumber.addEventListener('input', () => {
            const digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
            cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
            setError(cardNumber, '');
        });
        cardExpiry.addEventListener('input', () => {
            const digits = cardExpiry.value.replace(/\D/g, '').slice(0, 4);
            cardExpiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
            setError(cardExpiry, '');
        });

        paymentForm.addEventListener('input', (event) => {
            if (event.target.matches('.field input, .field textarea')) setError(event.target, '');
        });

        paymentForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const cart = store.readCart();
            const message = document.getElementById('form-message');
            if (cart.items.length === 0) {
                message.textContent = 'Your cart is empty. Add a product before placing an order.';
                return;
            }

            const name = document.getElementById('customer-name');
            const email = document.getElementById('customer-email');
            const phone = document.getElementById('customer-phone');
            const address = document.getElementById('customer-address');
            const city = document.getElementById('customer-city');
            const digits = phone.value.replace(/\D/g, '');
            const valid = [
                setError(name, name.value.trim().length < 3 ? 'Enter your full name.' : ''),
                setError(email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()) ? 'Enter a valid email address.' : ''),
                setError(phone, digits.length < 10 || digits.length > 15 ? 'Enter a valid phone number.' : ''),
                setError(address, address.value.trim().length < 5 ? 'Enter your delivery address.' : ''),
                setError(city, city.value.trim().length < 2 ? 'Enter your city.' : '')
            ];
            const terms = document.getElementById('agree-terms');
            if (!terms.checked) {
                message.textContent = 'Confirm that your delivery details are correct to continue.';
                valid.push(false);
            } else {
                message.textContent = '';
            }

            const cardSelected = paymentForm.querySelector('input[name="paymentMethod"]:checked').value === 'Card (Demo)';
            if (cardSelected) {
                const cardName = document.getElementById('card-name');
                const number = cardNumber.value.replace(/\D/g, '');
                const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.value);
                const currentYear = new Date().getFullYear() % 100;
                const currentMonth = new Date().getMonth() + 1;
                const expiryYear = expiryMatch ? Number(expiryMatch[2]) : 0;
                const expiryMonth = expiryMatch ? Number(expiryMatch[1]) : 0;
                const expiryIsValid = expiryMatch &&
                    Number(expiryMatch[1]) >= 1 &&
                    Number(expiryMatch[1]) <= 12 &&
                    (expiryYear > currentYear || (expiryYear === currentYear && expiryMonth >= currentMonth));
                const cvv = document.getElementById('card-cvv');
                valid.push(
                    setError(cardName, cardName.value.trim().length < 3 ? 'Enter the cardholder name.' : ''),
                    setError(cardNumber, number.length < 13 || number.length > 19 ? 'Enter a valid demo card number.' : ''),
                    setError(cardExpiry, !expiryIsValid ? 'Enter a valid future expiry date (MM/YY).' : ''),
                    setError(cvv, !/^\d{3,4}$/.test(cvv.value) ? 'Enter a 3 or 4 digit demo CVV.' : '')
                );
            }

            if (valid.includes(false)) return;

            const reference = `MKT-${Date.now().toString().slice(-8)}`;
            document.getElementById('order-reference').textContent = reference;
            orderCompleted = true;
            paymentForm.reset();
            setCardVisibility();
            store.clearCart();
            document.querySelector('.cart-progress').hidden = true;
            document.querySelector('.cart-layout').hidden = true;
            checkoutSection.hidden = true;
            document.getElementById('order-success').hidden = false;
            document.getElementById('order-success').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        store.updateCartCount();
        setCardVisibility();
        renderCart();
        window.addEventListener('storage', (event) => {
            if (event.key === 'marketCart') renderCart();
        });
    });
})();
