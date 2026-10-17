import { state, getOwnedRarities } from '../state.js';

export function getPriceForCard(name) {
    if (!name) return null;
    const key = name.toLowerCase();
    if (state.priceCache[key]) return state.priceCache[key];
    for (const k of Object.keys(state.priceCache)) {
        if (k.includes(key) || key.includes(k)) return state.priceCache[k];
    }
    return null;
}

export function getAvgPrice(priceData) {
    if (!priceData) return null;
    const vals = [priceData.cardmarket, priceData.tcgplayer, priceData.ebay].filter(v => typeof v === 'number' && v > 0);
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function getCardRarityPrices(cardNumber, rarity) {
    if (!cardNumber || !rarity) return null;
    
    // Check user manual prices first
    const cardUserPrices = state.userPrices[cardNumber];
    if (cardUserPrices && cardUserPrices[rarity]) {
        const p = cardUserPrices[rarity];
        const cm = parseFloat(p.cardmarket) || 0;
        const tp = parseFloat(p.tcgplayer) || 0;
        const eb = parseFloat(p.ebay) || 0;
        const avg = getAvgPrice({ cardmarket: cm, tcgplayer: tp, ebay: eb });
        return {
            cardmarket: cm,
            tcgplayer: tp,
            ebay: eb,
            avg: avg,
            isManual: true
        };
    }

    return null;
}

export function getCardDisplayPrice(card, rarityFilter = 'all') {
    if (!card) return null;

    // 1. If filtering by a specific rarity, return price for that rarity
    if (rarityFilter && rarityFilter !== 'all') {
        const rp = getCardRarityPrices(card.number, rarityFilter);
        if (rp && rp.avg) return { avg: rp.avg, isManual: rp.isManual, rarity: rarityFilter };
    }

    // 2. Check if user has manual prices for any owned rarities
    const owned = getOwnedRarities(card);
    if (owned.length > 0) {
        for (const r of owned) {
            const rp = getCardRarityPrices(card.number, r);
            if (rp && rp.avg) return { avg: rp.avg, isManual: true, rarity: r };
        }
    }

    // 3. Check any manual price for this card
    const cardUserPrices = state.userPrices[card.number];
    if (cardUserPrices) {
        const rarities = Object.keys(cardUserPrices);
        for (const r of rarities) {
            const rp = getCardRarityPrices(card.number, r);
            if (rp && rp.avg) return { avg: rp.avg, isManual: true, rarity: r };
        }
    }

    // 4. Embedded market price from database
    if (card.price_market && parseFloat(card.price_market) > 0) {
        return { avg: parseFloat(card.price_market), isManual: false, rarity: null };
    }

    // 5. Fallback to API market price cache
    const apiPrice = getPriceForCard(card.en_name);
    if (apiPrice) {
        const avg = getAvgPrice(apiPrice);
        if (avg) return { avg: avg, isManual: false, rarity: null };
    }

    return null;
}

export function getCardImage(card, rarity = null) {
    if (!card) return null;

    // 1. Check custom user image for specific rarity
    if (rarity && state.customImages[card.number] && state.customImages[card.number][rarity]) {
        return state.customImages[card.number][rarity];
    }

    // 2. Check custom user image default for card
    if (state.customImages[card.number] && state.customImages[card.number]['_default']) {
        return state.customImages[card.number]['_default'];
    }

    // 3. Use embedded high-res image
    if (card.image_large) return card.image_large;
    if (card.image) return card.image;

    // 4. Check price cache image
    const key = (card.en_name || '').toLowerCase();
    if (state.priceCache[key] && state.priceCache[key].image) return state.priceCache[key].image;

    return null;
}

export function getRarityClass(rarity) {
    if (!rarity) return 'foil-common';
    switch (rarity) {
        // Yu-Gi-Oh
        case 'Quarter Century': return 'foil-quarter-century';
        case 'Secret Rare': return 'foil-secret-rare';
        case 'Prismatic Secret': return 'foil-secret-rare';
        case 'Platinum Secret Rare': return 'foil-secret-rare';
        case "Collector's Rare": return 'foil-quarter-century';
        case 'Ultimate Rare': return 'foil-ultimate-rare';
        case 'Ultra Rare': return 'foil-ultra-rare';
        case 'Super Rare': return 'foil-super-rare';
        case 'Ghost Rare': return 'foil-ghost-rare';
        case 'Rare': return 'foil-rare';
        case 'Common': return 'foil-common';

        // Disney Lorcana
        case 'Enchantée': return 'foil-enchantee';
        case 'Légendaire': return 'foil-legendaire';
        case 'Très rare': return 'foil-tres-rare';
        case 'Peu commune': return 'foil-peu-commune';
        case 'Commune': return 'foil-commune';
        case 'Foil': return 'foil-cold-foil';
        case 'Promo': return 'foil-promo';

        default: return 'foil-common';
    }
}

export function getRarityAcronym(rarity) {
    if (!rarity) return 'C';
    switch (rarity) {
        // Yu-Gi-Oh
        case 'Quarter Century': return 'QC';
        case 'Secret Rare': return 'SCR';
        case 'Prismatic Secret': return 'PSCR';
        case 'Platinum Secret Rare': return 'PLSR';
        case "Collector's Rare": return 'CR';
        case 'Ultimate Rare': return 'ULTR';
        case 'Ultra Rare': return 'UR';
        case 'Super Rare': return 'SR';
        case 'Ghost Rare': return 'GHOST';
        case 'Rare': return 'R';
        case 'Common': return 'C';

        // Disney Lorcana
        case 'Enchantée': return 'ENCH';
        case 'Légendaire': return 'LEG';
        case 'Très rare': return 'TR';
        case 'Peu commune': return 'PC';
        case 'Commune': return 'C';
        case 'Foil': return 'FOIL';
        case 'Promo': return 'PROMO';

        default: return rarity.split(' ').map(w => w[0]).join('');
    }
}
