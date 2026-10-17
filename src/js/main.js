import { initFilters, setOwnerFilter } from './components/filters.js';
import { 
    openModal, 
    closeModal, 
    closeModalOutside, 
    setCondition, 
    initModalListeners,
    selectModalRarity,
    handleRarityOwnedToggle,
    calcModalLiveAvg,
    saveCurrentRarityPrices,
    clearCurrentRarityPrices,
    toggleCustomImgPanel,
    applyCustomCardImage,
    resetCustomCardImage,
    refreshCardMarketPrice,
    navigateModalCard,
    stepCardQuantity,
    setCardQuantityFromInput
} from './components/modal.js';
import {
    toggleGraphOrientation,
    changeGraphYear,
    toggleAddHistoryForm,
    submitManualHistoryEntry,
    clearCurrentRarityHistory
} from './components/priceChart.js';
import { loadYGOPage } from './pages/yugioh.js';
import { loadLorcanaPage } from './pages/lorcana.js';
import { YGO_CARDS } from '../data/ygo-cards.js';
import { LORCANA_CARDS } from '../data/lorcana-cards.js';
import { getOwnedRarities } from './state.js';

// Expose functions to window for inline HTML handlers
window.setOwnerFilter = setOwnerFilter;
window.openModal = openModal;
window.closeModal = closeModal;
window.closeModalOutside = closeModalOutside;
window.setCondition = setCondition;
window.selectModalRarity = selectModalRarity;
window.handleRarityOwnedToggle = handleRarityOwnedToggle;
window.calcModalLiveAvg = calcModalLiveAvg;
window.saveCurrentRarityPrices = saveCurrentRarityPrices;
window.clearCurrentRarityPrices = clearCurrentRarityPrices;
window.toggleCustomImgPanel = toggleCustomImgPanel;
window.applyCustomCardImage = applyCustomCardImage;
window.resetCustomCardImage = resetCustomCardImage;
window.refreshCardMarketPrice = refreshCardMarketPrice;
window.navigateModalCard = navigateModalCard;
window.stepCardQuantity = stepCardQuantity;
window.setCardQuantityFromInput = setCardQuantityFromInput;

// Price chart handlers
window.toggleGraphOrientation = toggleGraphOrientation;
window.changeGraphYear = changeGraphYear;
window.toggleAddHistoryForm = toggleAddHistoryForm;
window.submitManualHistoryEntry = submitManualHistoryEntry;
window.clearCurrentRarityHistory = clearCurrentRarityHistory;

export function updateHomeStats() {
    if (!document.getElementById('home')) return;

    let ygoOwned = 0;
    YGO_CARDS.forEach(c => {
        ygoOwned += getOwnedRarities(c).length;
    });
    const ygoOwnedEl = document.getElementById('ygo-owned-count');
    if (ygoOwnedEl) {
        ygoOwnedEl.textContent = ygoOwned;
    }
    const ygoCardCountEl = document.getElementById('ygo-card-count');
    if (ygoCardCountEl) {
        ygoCardCountEl.innerHTML = `<span id="ygo-owned-count">${ygoOwned}</span> / 2 235 cartes obtenues`;
    }
    const ygoSetCountEl = document.getElementById('ygo-set-count');
    if (ygoSetCountEl) {
        ygoSetCountEl.textContent = '10 extensions';
    }

    const lorcanaOwned = LORCANA_CARDS.filter(c => getOwnedRarities(c).length > 0).length;
    const lorcanaOwnedEl = document.getElementById('lorcana-owned-count');
    if (lorcanaOwnedEl) {
        lorcanaOwnedEl.textContent = lorcanaOwned;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('home')) {
        updateHomeStats();
    } else if (document.getElementById('yugioh')) {
        initFilters();
        loadYGOPage();
    } else if (document.getElementById('lorcana')) {
        initFilters();
        loadLorcanaPage();
    }
    initModalListeners();
});
