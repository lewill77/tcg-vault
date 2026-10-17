import { state } from '../state.js';
import { renderCards, getFilteredCards } from './cardGrid.js';
import { updateStats, updateTotalValue, updateRarityFilterDropdown, updateSetHeader } from '../pages/yugioh.js';

export function setOwnerFilter(f) {
    state.ownerFilter = f;
    document.querySelectorAll('#filter-all, #filter-owned, #filter-missing').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('filter-' + f);
    if (btn) btn.classList.add('active');
    renderCards(getFilteredCards());
}

export function initFilters() {
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const rarityFilter = document.getElementById('rarity-filter');
    const extSelect = document.getElementById('extension-select');

    if (searchInput) searchInput.addEventListener('input', () => renderCards(getFilteredCards()));
    if (sortSelect) sortSelect.addEventListener('change', () => renderCards(getFilteredCards()));
    if (rarityFilter) rarityFilter.addEventListener('change', () => renderCards(getFilteredCards()));

    if (extSelect && document.getElementById('yugioh')) {
        extSelect.addEventListener('change', (e) => {
            state.currentSet = e.target.value;
            updateSetHeader();
            updateRarityFilterDropdown();
            renderCards(getFilteredCards());
            updateStats();
            updateTotalValue();
        });
    }
}
