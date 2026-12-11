// ZANBAS - Login / Register behaviour (does not touch js/script.js)
document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.auth-tab');
    const forms = { login: document.getElementById('login-form'), register: document.getElementById('register-form') };
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function show(name) {
        tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === name));
        Object.entries(forms).forEach(([k, f]) => f.classList.toggle('active', k === name));
        if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
    }
    tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.tab)));
    document.querySelectorAll('[data-switch]').forEach(a =>
        a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.switch); }));
    if (location.hash === '#register') show('register');

    // helpers
    const setError = (input, msg) => {
        const field = input.closest('.field');
        field.classList.toggle('invalid', !!msg);
        field.querySelector('.error').textContent = msg || '';
        return !msg;
    };
    const message = (form, text, type) => {
        const m = form.querySelector('.form-message');
        m.textContent = text; m.className = 'form-message ' + type;
    };

    // show / hide password
    document.querySelectorAll('.toggle-pass').forEach(btn => btn.addEventListener('click', () => {
        const input = btn.previousElementSibling;
        const hidden = input.type === 'password';
        input.type = hidden ? 'text' : 'password';
        btn.textContent = hidden ? 'Hide' : 'Show';
    }));

    // password strength meter
    const regPass = document.getElementById('reg-password');
    const bar = document.querySelector('.strength span');
    regPass.addEventListener('input', () => {
        const v = regPass.value;
        let score = 0;
        if (v.length >= 8) score++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
        if (/\d/.test(v)) score++;
        if (/[^A-Za-z0-9]/.test(v)) score++;
        bar.style.width = (v ? score * 25 : 0) + '%';
        bar.style.background = ['#d64545', '#d64545', '#e7a900', '#8bc34a', '#2e9e5b'][score];
    });

    // LOGIN
    const login = forms.login;
    const lEmail = document.getElementById('login-email');
    const lPass = document.getElementById('login-password');
    const savedEmail = localStorage.getItem('marketRememberedEmail');
    if (savedEmail) { lEmail.value = savedEmail; document.getElementById('remember').checked = true; }

    login.addEventListener('submit', e => {
        e.preventDefault();
        const okEmail = setError(lEmail, !lEmail.value.trim() ? 'Please enter your email.' : !emailRe.test(lEmail.value.trim()) ? 'Enter a valid email address.' : '');
        const okPass = setError(lPass, !lPass.value ? 'Please enter your password.' : '');
        if (!okEmail || !okPass) return message(login, '', '');

        // Front-end demo only: check against accounts saved in this browser
        const users = JSON.parse(localStorage.getItem('marketUsers') || '[]');
        const user = users.find(u => u.email === lEmail.value.trim().toLowerCase());
        if (!user || user.password !== lPass.value) {
            return message(login, 'Incorrect email or password.', 'fail');
        }
        if (document.getElementById('remember').checked) localStorage.setItem('marketRememberedEmail', lEmail.value.trim());
        else localStorage.removeItem('marketRememberedEmail');
        message(login, 'Login successful! Redirecting to the shop...', 'success');
        setTimeout(() => { location.href = 'shop.html'; }, 1200);
    });
    [lEmail, lPass].forEach(i => i.addEventListener('input', () => setError(i, '')));

    // REGISTER
    const reg = forms.register;
    const rName = document.getElementById('reg-name');
    const rEmail = document.getElementById('reg-email');
    const rConfirm = document.getElementById('reg-confirm');
    const terms = document.getElementById('reg-terms');

    reg.addEventListener('submit', e => {
        e.preventDefault();
        const results = [
            setError(rName, rName.value.trim().length < 3 ? 'Please enter your full name.' : ''),
            setError(rEmail, !emailRe.test(rEmail.value.trim()) ? 'Enter a valid email address.' : ''),
            setError(regPass, regPass.value.length < 8 ? 'Password must be at least 8 characters.' : !/\d/.test(regPass.value) ? 'Add at least one number.' : ''),
            setError(rConfirm, rConfirm.value !== regPass.value ? 'Passwords do not match.' : '')
        ];
        const termsOk = terms.checked;
        document.getElementById('terms-error').textContent = termsOk ? '' : 'You must accept the terms to continue.';
        if (results.includes(false) || !termsOk) return message(reg, '', '');

        const users = JSON.parse(localStorage.getItem('marketUsers') || '[]');
        const email = rEmail.value.trim().toLowerCase();
        if (users.some(u => u.email === email)) return message(reg, 'This email is already registered.', 'fail');
        users.push({ name: rName.value.trim(), email, password: regPass.value });
        localStorage.setItem('marketUsers', JSON.stringify(users));

        reg.reset(); bar.style.width = '0';
        message(reg, 'Account created! You can login now.', 'success');
        setTimeout(() => { message(reg, '', ''); lEmail.value = email; show('login'); }, 1400);
    });
    [rName, rEmail, regPass, rConfirm].forEach(i => i.addEventListener('input', () => setError(i, '')));
    terms.addEventListener('change', () => { document.getElementById('terms-error').textContent = ''; });
});
