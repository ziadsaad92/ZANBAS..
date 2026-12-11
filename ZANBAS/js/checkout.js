(() => {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        const store = window.MarketStore;
        const form = document.getElementById('checkout-form');
        if (!store || !form) return;

        const cardDetails = document.querySelector('.card-details');
        const cardNumber = document.getElementById('card-number');
        const expiry = document.getElementById('expiry');
        const submitButton = form.querySelector('button[type="submit"]');
        let orderCompleted = false;

        function setText(id, value) {
            document.getElementById(id).textContent = value;
        }

        function renderSummary() {
            if (orderCompleted) return;
            const cart = store.readCart();
            const totals = store.getTotals(cart);
            const products = document.getElementById('checkout-products');
            products.replaceChildren();

            cart.items.forEach((item) => {
                const row = document.createElement('div');
                row.className = 'summary-product';
                const imageContainer = document.createElement('div');
                imageContainer.className = 'product-image';
                const image = document.createElement('img');
                image.src = item.image;
                image.alt = item.name;
                imageContainer.appendChild(image);

                const details = document.createElement('div');
                details.className = 'product-details';
                const name = document.createElement('h3');
                name.textContent = item.name;
                const quantity = document.createElement('p');
                quantity.textContent = `Quantity: ${item.quantity}`;
                details.append(name, quantity);

                const price = document.createElement('strong');
                price.textContent = store.formatMoney(item.price * item.quantity);
                row.append(imageContainer, details, price);
                products.appendChild(row);
            });

            document.getElementById('checkout-empty-message').hidden = cart.items.length > 0;
            submitButton.disabled = cart.items.length === 0;
            setText('checkout-subtotal', store.formatMoney(totals.subtotal));
            setText('checkout-shipping', totals.shipping === 0 && totals.subtotal > 0 ? 'FREE' : store.formatMoney(totals.shipping));
            document.getElementById('checkout-shipping').classList.toggle(
                'free-shipping',
                totals.shipping === 0 && totals.subtotal > 0
            );
            setText('checkout-tax', store.formatMoney(totals.tax));
            setText('checkout-total', store.formatMoney(totals.total));
            const discountRow = document.getElementById('checkout-discount-row');
            discountRow.hidden = totals.discount === 0;
            setText('checkout-discount', `-${store.formatMoney(totals.discount)}`);
        }

        function setError(input, message) {
            const group = input.closest('.form-group');
            let error = group.querySelector('.field-error');
            if (!error) {
                error = document.createElement('small');
                error.className = 'field-error';
                error.setAttribute('aria-live', 'polite');
                input.insertAdjacentElement('afterend', error);
            }
            input.classList.toggle('invalid', Boolean(message));
            input.setAttribute('aria-invalid', String(Boolean(message)));
            error.textContent = message;
            return !message;
        }

        function setCardVisibility() {
            const cardSelected = form.querySelector('input[name="payment"]:checked').value === 'card';
            cardDetails.hidden = !cardSelected;
            cardDetails.querySelectorAll('input').forEach((input) => {
                input.required = cardSelected;
                if (!cardSelected) setError(input, '');
            });
        }

        form.querySelectorAll('input[name="payment"]').forEach((input) => {
            input.addEventListener('change', setCardVisibility);
        });

        cardNumber.addEventListener('input', () => {
            const digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
            cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
            setError(cardNumber, '');
        });
        expiry.addEventListener('input', () => {
            const digits = expiry.value.replace(/\D/g, '').slice(0, 4);
            expiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
            setError(expiry, '');
        });
        form.addEventListener('input', (event) => {
            if (event.target.matches('.form-group input, .form-group textarea')) {
                setError(event.target, '');
            }
        });

        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const cart = store.readCart();
            const message = document.getElementById('checkout-message');
            if (cart.items.length === 0) {
                message.textContent = 'Your cart is empty. Add products before checking out.';
                return;
            }

            const name = document.getElementById('full-name');
            const email = document.getElementById('email');
            const phone = document.getElementById('phone');
            const address = document.getElementById('address');
            const city = document.getElementById('city');
            const phoneDigits = phone.value.replace(/\D/g, '');
            const valid = [
                setError(name, name.value.trim().length < 3 ? 'Enter your full name.' : ''),
                setError(email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()) ? 'Enter a valid email address.' : ''),
                setError(phone, phoneDigits.length < 10 || phoneDigits.length > 15 ? 'Enter a valid phone number.' : ''),
                setError(address, address.value.trim().length < 5 ? 'Enter your delivery address.' : ''),
                setError(city, city.value.trim().length < 2 ? 'Enter your city.' : '')
            ];

            const terms = document.getElementById('checkout-terms');
            if (!terms.checked) {
                message.textContent = 'Confirm that your information is correct to continue.';
                valid.push(false);
            } else {
                message.textContent = '';
            }

            const cardSelected = form.querySelector('input[name="payment"]:checked').value === 'card';
            if (cardSelected) {
                const cardName = document.getElementById('card-name');
                const number = cardNumber.value.replace(/\D/g, '');
                const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(expiry.value);
                const currentYear = new Date().getFullYear() % 100;
                const currentMonth = new Date().getMonth() + 1;
                const expiryYear = expiryMatch ? Number(expiryMatch[2]) : 0;
                const expiryMonth = expiryMatch ? Number(expiryMatch[1]) : 0;
                const expiryIsValid = expiryMatch &&
                    expiryMonth >= 1 &&
                    expiryMonth <= 12 &&
                    (expiryYear > currentYear || (expiryYear === currentYear && expiryMonth >= currentMonth));
                const cvv = document.getElementById('cvv');
                valid.push(
                    setError(cardName, cardName.value.trim().length < 3 ? 'Enter the cardholder name.' : ''),
                    setError(cardNumber, number.length < 13 || number.length > 19 ? 'Enter a valid demo card number.' : ''),
                    setError(expiry, !expiryIsValid ? 'Enter a valid future expiry date (MM/YY).' : ''),
                    setError(cvv, !/^\d{3,4}$/.test(cvv.value) ? 'Enter a 3 or 4 digit demo CVV.' : '')
                );
            }

            if (valid.includes(false)) return;

            const reference = `MKT-${Date.now().toString().slice(-8)}`;
            setText('checkout-order-reference', reference);
            orderCompleted = true;
            form.reset();
            setCardVisibility();
            store.clearCart();
            document.querySelector('.checkout-content').hidden = true;
            document.querySelector('.checkout-steps .step:nth-child(2)').classList.remove('active');
            document.querySelector('.checkout-steps .step:nth-child(3)').classList.add('active');
            document.getElementById('checkout-success').hidden = false;
            document.getElementById('checkout-success').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        renderSummary();
        setCardVisibility();
        store.updateCartCount();
        window.addEventListener('storage', (event) => {
            if (event.key === 'marketCart') renderSummary();
        });
    });
})();
