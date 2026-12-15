// Availability comes from the owner's latest save, independently of site deployments.
async function fetchPublishedListings() {
    const repository = 'alnashatmanpowerofficial-arch/Al-Nashat-Code';
    const requestVersion = Date.now();
    const options = { cache: 'no-store', referrerPolicy: 'no-referrer' };
    try {
        const response = await fetch(
            'https://raw.githubusercontent.com/' + repository + '/main/transfers/listings.json?v=' + requestVersion, options);
        if (!response.ok) throw new Error('Availability unavailable');
        return await response.json();
    } catch {
        const response = await fetch(
            'https://api.github.com/repos/' + repository + '/contents/transfers/listings.json?ref=main&v=' + requestVersion,
            { ...options, headers: { Accept: 'application/vnd.github.raw+json' } });
        if (!response.ok) throw new Error('Availability unavailable');
        return response.json();
    }
}
