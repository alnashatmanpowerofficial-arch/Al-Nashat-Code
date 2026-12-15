// Carry only a channel name through the current tab, never an ad click ID.
(() => {
    const params = new URLSearchParams(location.search);
    const source = params.get('utm_source')?.toLowerCase();
    const medium = params.get('utm_medium')?.toLowerCase();
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const storageKey = 'alnashat_contact_source';
    let channel;

    if (['gclid', 'gbraid', 'wbraid'].some(key => params.get(key)?.trim()) ||
        (source === 'google' && ['cpc', 'ppc', 'paidsearch', 'paid_search', 'paid'].includes(medium))) {
        channel = 'google';
    } else if (source === 'instagram' || source === 'ig' ||
               (!source && /(^|\.)instagram\.com$/.test(referrer?.hostname))) {
        channel = 'instagram';
    }

    try {
        if (channel) {
            sessionStorage.setItem(storageKey, channel);
        } else if (!source && referrer?.origin === location.origin) {
            channel = sessionStorage.getItem(storageKey);
        } else {
            sessionStorage.removeItem(storageKey);
        }
    } catch { /* Direct ad visits still work when storage is unavailable. */ }

    if (channel !== 'google' && channel !== 'instagram') return;
    const en = channel === 'google' ? 'a Google ad' : 'Instagram';
    const ar = channel === 'google' ? 'إعلان على جوجل' : 'إنستغرام';

    function updateDrafts() {
        for (const link of document.querySelectorAll('a[href^="https://wa.me/"]')) {
            const url = new URL(link.href);
            const original = url.searchParams.get('text');
            if (!original) continue;
            const draft = original
                .replace('I found Al-Nashat through your website.', 'I reached your website through ' + en + '.')
                .replace(' on your website.', ' on your website through ' + en + '.')
                .replace('وصلت إليكم عبر موقعكم الإلكتروني.', 'وصلت إلى موقعكم عبر ' + ar + '.')
                .replace('» على موقعكم الإلكتروني.', '» على موقعكم عبر ' + ar + '.');
            if (draft === original) continue;
            url.searchParams.set('text', draft);
            link.href = url.href;
        }
    }

    // Both pages rebuild their WhatsApp drafts when the language changes.
    updateDrafts();
    new MutationObserver(updateDrafts).observe(document.documentElement, {
        attributes: true, attributeFilter: ['lang']
    });
})();
