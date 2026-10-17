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

export function getOwnedRarities(card) {
    if (!card) return [];
    if (state.userOwned[card.number] !== undefined) {
        return state.userOwned[card.number];
    }
    return card.owned_rarities || [];
}

export function isRarityOwned(card, rarity) {
    return getOwnedRarities(card).includes(rarity);
}

export function getCardRarityQuantity(cardNumber, rarity) {
    if (!cardNumber || !rarity) return 0;
    if (state.userQuantities[cardNumber] && state.userQuantities[cardNumber][rarity] !== undefined) {
        return Math.max(0, parseInt(state.userQuantities[cardNumber][rarity], 10) || 0);
    }
    // Rétrocompatibilité : si déjà marqué comme possédé dans userOwned
    const cardOwned = state.userOwned[cardNumber] || [];
    return cardOwned.includes(rarity) ? 1 : 0;
}

export function setCardRarityQuantity(cardNumber, rarity, quantity) {
    if (!cardNumber || !rarity) return 0;
    const qty = Math.max(0, parseInt(quantity, 10) || 0);

    if (!state.userQuantities[cardNumber]) {
        state.userQuantities[cardNumber] = {};
    }
    state.userQuantities[cardNumber][rarity] = qty;

    // Synchronisation automatique avec userOwned
    if (!state.userOwned[cardNumber]) {
        state.userOwned[cardNumber] = [];
    }
    const current = state.userOwned[cardNumber];
    const idx = current.indexOf(rarity);
    if (qty > 0 && idx === -1) {
        current.push(rarity);
    } else if (qty === 0 && idx > -1) {
        current.splice(idx, 1);
    }

    if (qty === 0) {
        delete state.userQuantities[cardNumber][rarity];
        if (Object.keys(state.userQuantities[cardNumber]).length === 0) {
            delete state.userQuantities[cardNumber];
        }
    }

    saveUserQuantities();
    saveUserOwned();
    return qty;
}

export function toggleCardRarityOwned(card, rarity) {
    if (!card) return [];
    const current = [...getOwnedRarities(card)];
    const idx = current.indexOf(rarity);
    if (idx > -1) {
        current.splice(idx, 1);
        setCardRarityQuantity(card.number, rarity, 0);
    } else {
        current.push(rarity);
        const prevQty = getCardRarityQuantity(card.number, rarity);
        setCardRarityQuantity(card.number, rarity, prevQty > 0 ? prevQty : 1);
    }
    state.userOwned[card.number] = current;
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
