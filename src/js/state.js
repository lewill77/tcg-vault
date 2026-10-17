import { YGO_CARDS } from '../data/ygo-cards.js';
import { LORCANA_CARDS } from '../data/lorcana-cards.js';

const cardMap = new Map();
function initCardMap() {
    if (cardMap.size > 0) return;
    for (let i = 0; i < YGO_CARDS.length; i++) {
        const c = YGO_CARDS[i];
        if (c && c.number) cardMap.set(c.number, c);
    }
    for (let i = 0; i < LORCANA_CARDS.length; i++) {
        const c = LORCANA_CARDS[i];
        if (c && c.number) cardMap.set(c.number, c);
    }
}

export function findCard(cardOrNumber) {
    if (!cardOrNumber) return null;
    if (typeof cardOrNumber === 'object') return cardOrNumber;
    initCardMap();
    return cardMap.get(cardOrNumber) || null;
}

export const state = {
    priceCache: {},
    userPrices: JSON.parse(localStorage.getItem('tcg_vault_user_prices') || '{}'),
    userOwned: JSON.parse(localStorage.getItem('tcg_vault_user_owned') || '{}'),
    userQuantities: JSON.parse(localStorage.getItem('tcg_vault_user_quantities') || '{}'),
    customImages: JSON.parse(localStorage.getItem('tcg_vault_custom_images') || '{}'),
    currentCard: null,
    selectedRarity: null,
    priceHistory: JSON.parse(localStorage.getItem('tcg_vault_price_history') || '{}'),
    graphYear: new Date().getFullYear(),
    graphOrientation: localStorage.getItem('tcg_vault_graph_orientation') || 'horizontal',
    ownerFilter: 'all',
    currentSet: 'QCCU-JP',
    currentLorcanaSet: '1',
    currentGame: 'yugioh',
    apiData: null
};

export function saveUserPrices() {
    try {
        localStorage.setItem('tcg_vault_user_prices', JSON.stringify(state.userPrices));
    } catch (e) {
        console.error('Failed to save user prices', e);
    }
}

export function saveUserOwned() {
    try {
        localStorage.setItem('tcg_vault_user_owned', JSON.stringify(state.userOwned));
    } catch (e) {
        console.error('Failed to save user owned', e);
    }
}

export function saveUserQuantities() {
    try {
        localStorage.setItem('tcg_vault_user_quantities', JSON.stringify(state.userQuantities));
    } catch (e) {
        console.error('Failed to save user quantities', e);
    }
}

export function saveCustomImages() {
    try {
        localStorage.setItem('tcg_vault_custom_images', JSON.stringify(state.customImages));
    } catch (e) {
        console.error('Failed to save custom images', e);
    }
}

export function getOwnedRarities(cardOrNumber) {
    if (!cardOrNumber) return [];
    const card = findCard(cardOrNumber);
    const num = (card && card.number) || (typeof cardOrNumber === 'string' ? cardOrNumber : null);
    if (!num) return [];
    if (state.userOwned[num] !== undefined) {
        return state.userOwned[num];
    }
    return (card && card.owned_rarities) || [];
}

export function isRarityOwned(cardOrNumber, rarity) {
    return getOwnedRarities(cardOrNumber).includes(rarity);
}

export function getCardRarityQuantity(cardOrNumber, rarity) {
    if (!cardOrNumber || !rarity) return 0;
    const card = findCard(cardOrNumber);
    const num = (card && card.number) || (typeof cardOrNumber === 'string' ? cardOrNumber : null);
    if (!num) return 0;

    if (state.userQuantities[num] && state.userQuantities[num][rarity] !== undefined) {
        return Math.max(0, parseInt(state.userQuantities[num][rarity], 10) || 0);
    }
    
    // Rétrocompatibilité et possession par défaut :
    // Si la rareté est possédée (soit dans userOwned, soit dans les raretés initiales de la carte),
    // la quantité par défaut est au moins 1 !
    const owned = getOwnedRarities(card || num);
    return owned.includes(rarity) ? 1 : 0;
}

export function setCardRarityQuantity(cardOrNumber, rarity, quantity) {
    if (!cardOrNumber || !rarity) return 0;
    const card = findCard(cardOrNumber);
    const num = (card && card.number) || (typeof cardOrNumber === 'string' ? cardOrNumber : null);
    if (!num) return 0;

    const qty = Math.max(0, parseInt(quantity, 10) || 0);

    if (!state.userQuantities[num]) {
        state.userQuantities[num] = {};
    }
    state.userQuantities[num][rarity] = qty;

    // Synchronisation automatique avec userOwned
    if (state.userOwned[num] === undefined) {
        state.userOwned[num] = [...getOwnedRarities(card || num)];
    }
    const current = state.userOwned[num];
    const idx = current.indexOf(rarity);
    if (qty > 0 && idx === -1) {
        current.push(rarity);
    } else if (qty === 0 && idx > -1) {
        current.splice(idx, 1);
    }

    saveUserQuantities();
    saveUserOwned();
    return qty;
}

export function toggleCardRarityOwned(cardOrNumber, rarity) {
    if (!cardOrNumber) return [];
    const card = findCard(cardOrNumber);
    const num = (card && card.number) || (typeof cardOrNumber === 'string' ? cardOrNumber : null);
    if (!num) return [];

    const current = [...getOwnedRarities(card || num)];
    const idx = current.indexOf(rarity);
    if (idx > -1) {
        current.splice(idx, 1);
        setCardRarityQuantity(num, rarity, 0);
    } else {
        current.push(rarity);
        const prevQty = getCardRarityQuantity(card || num, rarity);
        setCardRarityQuantity(num, rarity, prevQty > 0 ? prevQty : 1);
    }
    state.userOwned[num] = current;
    saveUserOwned();
    return current;
}

export function savePriceHistory() {
    try {
        localStorage.setItem('tcg_vault_price_history', JSON.stringify(state.priceHistory));
    } catch (e) {
        console.error('Failed to save price history', e);
    }
}

export function saveGraphOrientation(orientation) {
    state.graphOrientation = orientation;
    try {
        localStorage.setItem('tcg_vault_graph_orientation', orientation);
    } catch (e) {
        console.error('Failed to save graph orientation', e);
    }
}

export function addPriceHistoryRecord(cardNumber, rarity, priceData, customDate = null) {
    if (!cardNumber || !rarity || !priceData) return null;
    if (!state.priceHistory[cardNumber]) {
        state.priceHistory[cardNumber] = {};
    }
    if (!state.priceHistory[cardNumber][rarity]) {
        state.priceHistory[cardNumber][rarity] = [];
    }

    const dateObj = customDate ? new Date(customDate) : new Date();
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth(); // 0 à 11
    const day = dateObj.getDate();
    const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const avg = parseFloat(priceData.avg) || 0;
    if (avg <= 0) return null;

    const record = {
        id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        timestamp: dateObj.getTime(),
        date: isoDate,
        year: year,
        month: month,
        cardmarket: parseFloat(priceData.cardmarket) || 0,
        tcgplayer: parseFloat(priceData.tcgplayer) || 0,
        ebay: parseFloat(priceData.ebay) || 0,
        avg: avg
    };

    state.priceHistory[cardNumber][rarity].push(record);
    savePriceHistory();
    return record;
}

export function getRarityPriceHistory(cardNumber, rarity) {
    if (!cardNumber || !rarity) return [];
    return (state.priceHistory[cardNumber] && state.priceHistory[cardNumber][rarity]) || [];
}

export function clearRarityPriceHistory(cardNumber, rarity) {
    if (!cardNumber || !rarity) return;
    if (state.priceHistory[cardNumber] && state.priceHistory[cardNumber][rarity]) {
        delete state.priceHistory[cardNumber][rarity];
        if (Object.keys(state.priceHistory[cardNumber]).length === 0) {
            delete state.priceHistory[cardNumber];
        }
        savePriceHistory();
    }
}
