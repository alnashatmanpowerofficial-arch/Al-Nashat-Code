window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('js', new Date());
gtag('config', 'AW-18627865051');

const root = document.documentElement;
const languageButton = document.getElementById('language');
const themeButton = document.getElementById('theme');
const contacts = document.querySelectorAll('.whatsapp');
const contact = contacts[0];
const photo = document.querySelector('.photo');
const englishMessage = contact?.href;
const englishAlt = photo?.alt;

// Keep a transfer inquiry distinct from a general request for a CV.
const fromTransfers = location.hash === '#local-transfer' && Boolean(document.querySelector('.intro'));
if (fromTransfers) {
    const back = document.querySelector('.back');
    back.href = '/#local-transfers';
    const label = back.querySelector('span');
    label.dataset.en = 'Back to local transfers';
    label.dataset.ar = 'العودة إلى النقل المحلي';
    contact.querySelector('span').dataset.en = 'Ask about a transfer on WhatsApp';
    contact.querySelector('span').dataset.ar = 'استفسر عن النقل عبر واتساب';
}

function trackContact(event) {
    if (event.defaultPrevented) return;
    gtag('event', 'conversion', {
        send_to: 'AW-18627865051/VKh7CI-I0ckdENvTurJF',
        value: 1.0,
        currency: 'USD',
        transport_type: 'beacon'
    });
}
contacts.forEach(link => link.addEventListener('click', trackContact));

function setLanguage(language) {
    const arabic = language === 'ar';
    root.lang = arabic ? 'ar' : 'en';
    root.dir = arabic ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(element => {
        element.textContent = element.dataset[root.lang];
    });
    languageButton.lang = arabic ? 'en' : 'ar';
    languageButton.textContent = arabic ? 'English' : 'العربية';
    if (fromTransfers) {
        const role = document.querySelector('h1').textContent;
        const message = arabic
            ? 'السلام عليكم، وجدت صفحة «' + role + '» على موقعكم الإلكتروني. هل لديكم مرشحون متاحون للنقل المحلي حالياً؟'
            : 'Hello! I found “' + role + '” on your website. Could you send me the profiles available for local transfer?';
        const url = new URL(englishMessage);
        url.search = '?text=' + encodeURIComponent(message);
        contact.href = url.href;
    } else {
        // Repeated actions on a page open the same draft.
        contacts.forEach(link => { link.href = arabic ? link.dataset.hrefAr : englishMessage; });
    }
    if (photo) photo.alt = arabic ? photo.dataset.altAr : englishAlt;
    try { localStorage.setItem('alnashat_language', root.lang); } catch {}
}

function setTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    themeButton.setAttribute('aria-pressed', String(dark));
    try { localStorage.setItem('alnashat_theme', root.dataset.theme); } catch {}
}

function restorePreferences() {
    let language = navigator.language.startsWith('ar') ? 'ar' : 'en';
    let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    try {
        language = localStorage.getItem('alnashat_language') || language;
        theme = localStorage.getItem('alnashat_theme') || theme;
    } catch {}
    setLanguage(language);
    setTheme(theme);
}

function transition(update) {
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(update);
    } else {
        update();
    }
}

themeButton.addEventListener('click', () => transition(() => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
}));
languageButton.addEventListener('click', () => transition(() => {
    setLanguage(root.lang === 'ar' ? 'en' : 'ar');
}));
window.addEventListener('pageshow', event => {
    if (event.persisted) restorePreferences();
});
restorePreferences();
