import { state } from '../state.js';

export function getPriceForCard(name) {
    const key = name.toLowerCase();
    if (state.priceCache[key]) return state.priceCache[key];
    for (const k of Object.keys(state.priceCache)) {
        if (k.includes(key) || key.includes(k)) return state.priceCache[k];
    }
    return null;
}

export function getAvgPrice(priceData) {
    if (!priceData) return null;
    const vals = [priceData.cardmarket, priceData.tcgplayer].filter(v => v > 0);
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function getImageForCard(name) {
    const key = name.toLowerCase();
    if (state.priceCache[key] && state.priceCache[key].image) return state.priceCache[key].image;
    for (const k of Object.keys(state.priceCache)) {
        if (k.includes(key.substring(0, Math.min(10, key.length)))) {
            if (state.priceCache[k].image) return state.priceCache[k].image;
        }
    }
    return null;
}
