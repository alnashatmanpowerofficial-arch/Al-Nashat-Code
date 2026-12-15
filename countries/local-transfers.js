// Only publish a total when each group for this country has a confirmed count.
(() => {
    const country = document.getElementById('availability').dataset.country;
    const count = document.querySelector('.count');
    const message = document.getElementById('availability-text');
    let available = null;
    let loading = false;

    function update() {
        const arabic = document.documentElement.lang === 'ar';
        const amount = available === null ? '—' : available.toLocaleString(arabic ? 'ar-BH-u-nu-arab' : 'en');
        let text;
        if (available === null) {
            text = arabic ? 'تواصل معنا للتأكد من توفّر عمالة للنقل داخل البحرين.' : 'Ask our team to confirm availability in Bahrain.';
        } else if (!available) {
            text = arabic ? 'لا توجد إعلانات نقل محلي لهذه الدولة حالياً.' : 'There are no local transfers listed for this country right now.';
        } else if (arabic) {
            text = 'عدد المتاحين للنقل من داخل البحرين حالياً هو ' + amount + '.';
        } else {
            text = amount + (available === 1 ? ' worker already in Bahrain is' : ' workers already in Bahrain are') + ' listed for local transfer.';
        }
        if (count.textContent !== amount) count.textContent = amount;
        if (message.textContent !== text) message.textContent = text;
    }

    async function refresh() {
        if (loading || document.hidden) return;
        loading = true;
        try {
            const listings = await fetchPublishedListings();
            const groups = Object.values(listings).filter(group =>
                group?.country === country && Array.isArray(group.skills) && group.skills.some(pair => pair?.[0]));
            available = groups.every(group => Number.isSafeInteger(group.workers) && group.workers > 0)
                ? groups.reduce((sum, group) => sum + group.workers, 0) : null;
        } catch {
            available = null;
        } finally {
            loading = false;
            update();
        }
    }

    new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, 30000);
    update();
    refresh();
})();
