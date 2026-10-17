import { LORCANA_CARDS } from '../../data/lorcana-cards.js';
import { LORCANA_SETS } from '../../data/sets.js';
import { renderCards, getFilteredCards } from '../components/cardGrid.js';
import { getCardRarityPrices } from '../utils/formatters.js';
import { state, getOwnedRarities, isRarityOwned, getCardRarityQuantity } from '../state.js';

export const LORCANA_ORDERED_RARITIES = [
    'Commune',
    'Peu commune',
    'Rare',
    'Très rare',
    'Légendaire',
    'Enchantée',
    'Promo'
];

export async function loadLorcanaPage() {
    state.currentGame = 'lorcana';
    initLorcanaSetSelector();
    updateLorcanaSetHeader();
    updateLorcanaRarityFilterDropdown();
    updateLorcanaStats();
    updateLorcanaTotalValue();
    renderCards(getFilteredCards());
}

export function initLorcanaSetSelector() {
    const extSelect = document.getElementById('extension-select');
    if (!extSelect) return;

    // Remplissage dynamique des extensions Lorcana (noms français uniquement)
    extSelect.innerHTML = Object.values(LORCANA_SETS).map(s => {
        return `<option value="${s.id}">${s.nameFr}</option>`;
    }).join('');

    extSelect.value = state.currentLorcanaSet || '1';

    extSelect.addEventListener('change', (e) => {
        state.currentLorcanaSet = e.target.value;
        updateLorcanaSetHeader();
        updateLorcanaRarityFilterDropdown();
        renderCards(getFilteredCards());
        updateLorcanaStats();
        updateLorcanaTotalValue();
    });
}

export function updateLorcanaSetHeader() {
    const setInfo = LORCANA_SETS[state.currentLorcanaSet] || LORCANA_SETS['1'];
    if (!setInfo) return;

    const titleEl = document.getElementById('set-title');
    const badgeEl = document.getElementById('set-badge');
    const countEl = document.getElementById('set-card-count');
    const header = document.querySelector('#lorcana .page-header') || document.querySelector('.page-header');

    if (titleEl) titleEl.innerHTML = setInfo.htmlTitle;
    if (badgeEl) badgeEl.textContent = setInfo.badge;
    if (countEl) countEl.textContent = `${setInfo.count} cartes dans le set`;
    if (header) header.setAttribute('data-set', setInfo.id);
}

export function updateLorcanaRarityFilterDropdown() {
    const filter = document.getElementById('rarity-filter');
    if (!filter) return;

    const currentSetCode = state.currentLorcanaSet || '1';
    const setCards = LORCANA_CARDS.filter(c => c.set === currentSetCode);
    const presentRarities = LORCANA_ORDERED_RARITIES.filter(r => setCards.some(c => c.rarity === r));

    const currentVal = filter.value;
    filter.innerHTML = `
        <option value="all">Toutes raretés</option>
        ${presentRarities.map(r => `<option value="${r}">${r}</option>`).join('')}
    `;

    if (presentRarities.includes(currentVal)) {
        filter.value = currentVal;
    } else {
        filter.value = 'all';
    }
}

export function updateLorcanaStats() {
    const currentSetCode = state.currentLorcanaSet || '1';
    const setCards = LORCANA_CARDS.filter(c => c.set === currentSetCode);

    const availCounts = {};
    const ownedCounts = {};

    let totalCardsCount = setCards.length;
    let totalOwnedCards = 0;

    setCards.forEach(c => {
        const r = c.rarity;
        availCounts[r] = (availCounts[r] || 0) + 1;

        const owned = getOwnedRarities(c);
        if (owned.length > 0) {
            totalOwnedCards++;
            ownedCounts[r] = (ownedCounts[r] || 0) + 1;
        }
    });

    const activeRarities = LORCANA_ORDERED_RARITIES.filter(r => (availCounts[r] || 0) > 0);

    const statBar = document.getElementById('stat-bar');
    if (statBar) {
        statBar.innerHTML = activeRarities.map(r => {
            const avail = availCounts[r] || 0;
            const owned = ownedCounts[r] || 0;
            return `
                <div class="stat-item">
                    <div class="stat-label">${r}</div>
                    <div class="stat-value">${owned} / ${avail}</div>
                </div>
                <div class="stat-bar-divider"></div>
            `;
        }).join('') + `
            <div class="stat-item">
                <div class="stat-label">Valeur estimée</div>
                <div class="stat-value" id="stat-val">—</div>
            </div>
        `;
    }

    const ownedCountEl = document.getElementById('owned-count');
    if (ownedCountEl) {
        ownedCountEl.textContent = `${totalOwnedCards} / ${totalCardsCount}`;
    }
}

export function updateLorcanaTotalValue() {
    let total = 0;
    const currentSetCode = state.currentLorcanaSet || '1';
    const setCards = LORCANA_CARDS.filter(c => c.set === currentSetCode);

    setCards.forEach(c => {
        const owned = getOwnedRarities(c);
        if (owned.length > 0) {
            owned.forEach(r => {
                const qty = getCardRarityQuantity(c.number, r) || 1;
                const manual = getCardRarityPrices(c.number, r);
                if (manual && manual.avg > 0) {
                    total += manual.avg * qty;
                } else if (c.price_market) {
                    const parsed = parseFloat(c.price_market);
                    if (!isNaN(parsed) && parsed > 0) {
                        total += parsed * qty;
                    }
                }
            });
        }
    });

    const statVal = document.getElementById('stat-val');
    if (statVal) {
        statVal.textContent = total > 0 ? '€ ' + total.toFixed(2) : '—';
    }
}
