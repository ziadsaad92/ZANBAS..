// ZANBAS - Contact form behaviour (does not touch js/script.js)
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const name = document.getElementById('c-name');
    const email = document.getElementById('c-email');
    const phone = document.getElementById('c-phone');
    const topic = document.getElementById('c-topic');
    const msg = document.getElementById('c-message');
    const count = document.getElementById('char-count');
    const out = form.querySelector('.form-message');
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const setError = (input, text) => {
        const field = input.closest('.field');
        field.classList.toggle('invalid', !!text);
        field.querySelector('.error').textContent = text || '';
        return !text;
    };

    msg.addEventListener('input', () => { count.textContent = msg.value.length; setError(msg, ''); });
    [name, email, phone, topic].forEach(i => i.addEventListener('input', () => setError(i, '')));

    form.addEventListener('submit', e => {
        e.preventDefault();
        const phoneVal = phone.value.replace(/[\s-]/g, '');
        const ok = [
            setError(name, name.value.trim().length < 3 ? 'Please enter your name.' : ''),
            setError(email, !emailRe.test(email.value.trim()) ? 'Enter a valid email address.' : ''),
            setError(phone, phoneVal && !/^\+?\d{10,13}$/.test(phoneVal) ? 'Enter a valid phone number.' : ''),
            setError(topic, !topic.value ? 'Please choose a topic.' : ''),
            setError(msg, msg.value.trim().length < 10 ? 'Message must be at least 10 characters.' : '')
        ];
        out.textContent = ''; out.className = 'form-message';
        if (ok.includes(false)) return;

        // Front-end demo only: keep the message in this browser
        const saved = JSON.parse(localStorage.getItem('marketMessages') || '[]');
        saved.push({ name: name.value.trim(), email: email.value.trim(), topic: topic.value, message: msg.value.trim(), date: new Date().toISOString() });
        localStorage.setItem('marketMessages', JSON.stringify(saved));

        form.reset(); count.textContent = '0';
        out.textContent = '✓ Thank you! Your message was sent. We will reply within 24 hours.';
        out.className = 'form-message success';
    });
});
