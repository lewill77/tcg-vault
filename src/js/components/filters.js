import { state } from '../state.js';
import { renderCards, getFilteredCards } from './cardGrid.js';
import { YGO_SETS } from '../../data/sets.js';
import { updateStats, updateTotalValue } from '../pages/yugioh.js';

export function setOwnerFilter(f) {
    state.ownerFilter = f;
    document.querySelectorAll('#filter-all, #filter-owned, #filter-missing').forEach(b => b.classList.remove('active'));
    document.getElementById('filter-' + f).classList.add('active');
    renderCards(getFilteredCards());
}

export function initFilters() {
    document.getElementById('search-input').addEventListener('input', () => renderCards(getFilteredCards()));
    document.getElementById('sort-select').addEventListener('change', () => renderCards(getFilteredCards()));
    document.getElementById('rarity-filter').addEventListener('change', () => renderCards(getFilteredCards()));

    const extSelect = document.getElementById('extension-select');
    if (extSelect) {
        extSelect.addEventListener('change', (e) => {
            state.currentSet = e.target.value;
            const setInfo = YGO_SETS[state.currentSet];
            if (setInfo) {
                document.getElementById('set-title').innerHTML = setInfo.htmlTitle;
                document.getElementById('set-badge').textContent = setInfo.badge;
                document.getElementById('set-card-count').textContent = setInfo.count + ' cartes dans le set';
            }
            // Update the display for the new set
            const filtered = getFilteredCards();
            renderCards(filtered);
            updateStats();
            updateTotalValue();
        });
    }
}
