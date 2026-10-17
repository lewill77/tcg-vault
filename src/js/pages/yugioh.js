import { YGO_CARDS } from '../../data/ygo-cards.js';
import { YGO_SETS } from '../../data/sets.js';
import { renderCards, getFilteredCards } from '../components/cardGrid.js';
import { fetchSetPrices } from '../api.js';
import { getPriceForCard, getAvgPrice, getCardRarityPrices } from '../utils/formatters.js';
import { state, getOwnedRarities, getCardRarityQuantity } from '../state.js';
import { getCurrentMarketPrice } from '../utils/priceSync.js';

export function getSetCards() {
    const cur = state.currentSet || 'QCCU-JP';
    const clean = cur.replace('-', '');
    return YGO_CARDS.filter(c => c.set === cur || c.set === clean || c.number.startsWith(cur) || c.number.startsWith(clean));
}

export async function loadYGOPage() {
    updateSetHeader();
    updateRarityFilterDropdown();
    updateStats();
    updateTotalValue();
    renderCards(getFilteredCards());
    await fetchSetPrices();
    updateTotalValue();
}

export function updateSetHeader() {
    const cur = state.currentSet || 'QCCU-JP';
    const clean = cur.replace('-', '');
    const setInfo = YGO_SETS[cur] || YGO_SETS[clean] || YGO_SETS['QCCU-JP'];
    if (setInfo) {
        const titleEl = document.getElementById('set-title');
        const badgeEl = document.getElementById('set-badge');
        const countEl = document.getElementById('set-card-count');
        if (titleEl) titleEl.innerHTML = setInfo.htmlTitle;
        if (badgeEl) badgeEl.textContent = setInfo.badge;
        if (countEl) countEl.textContent = setInfo.count + ' cartes dans le set';
    }

    const header = document.querySelector('.page-header');
    const headerBg = document.querySelector('.page-header-bg');
    if (header) {
        header.setAttribute('data-set', clean);
        if (cur === 'QCCU-JP' || clean === 'QCCU') {
            header.classList.add('has-qccu');
        } else {
            header.classList.remove('has-qccu');
        }
    }
    if (headerBg) {
        headerBg.style.display = 'block';
    }

    const extSelect = document.getElementById('extension-select');
    if (extSelect) {
        const optionValues = Array.from(extSelect.options).map(o => o.value);
        if (optionValues.includes(cur)) {
            extSelect.value = cur;
        } else if (optionValues.includes(clean)) {
            extSelect.value = clean;
        }
    }
}

export function updateRarityFilterDropdown() {
    const filter = document.getElementById('rarity-filter');
    if (!filter) return;

    const setCards = getSetCards();
    const raritySet = new Set();
    setCards.forEach(c => {
        (c.available_rarities || []).forEach(r => raritySet.add(r));
    });

    const rarities = Array.from(raritySet);
    const order = [
        'Common', 
        'Rare', 
        'Super Rare', 
        'Ultra Rare', 
        'Secret Rare', 
        'Prismatic Secret',
        'Platinum Secret Rare',
        "Collector's Rare",
        'Ultimate Rare', 
        'Quarter Century', 
        'Ghost Rare'
    ];
    rarities.sort((a, b) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b);
    });

    const currentVal = filter.value;
    filter.innerHTML = `
        <option value="all">Toutes raretés</option>
        ${rarities.map(r => `<option value="${r}">${r}</option>`).join('')}
    `;

    if (rarities.includes(currentVal)) {
        filter.value = currentVal;
    } else {
        filter.value = 'all';
    }
}

export function updateStats() {
    const setCards = getSetCards();
    const availCounts = {};
    const ownedCounts = {};
    let totalSlots = 0;
    let totalOwnedSlots = 0;

    // Standard counts for QCCU if applicable
    const qccuTotals = {
        'Super Rare': 119,
        'Ultra Rare': 81,
        'Secret Rare': 199,
        'Ultimate Rare': 60,
        'Quarter Century': 203
    };

    setCards.forEach(c => {
        const avail = c.available_rarities || [];
        const owned = getOwnedRarities(c);

        avail.forEach(r => {
            availCounts[r] = (availCounts[r] || 0) + 1;
            totalSlots++;
        });

        owned.forEach(r => {
            ownedCounts[r] = (ownedCounts[r] || 0) + 1;
            totalOwnedSlots++;
        });
    });

    // Determine rarities to display in the stat bar
    const order = [
        'Common', 
        'Rare', 
        'Super Rare', 
        'Ultra Rare', 
        'Secret Rare', 
        'Prismatic Secret',
        'Platinum Secret Rare',
        "Collector's Rare",
        'Ultimate Rare', 
        'Quarter Century', 
        'Ghost Rare'
    ];
    const setRarities = Object.keys(availCounts).sort((a, b) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b);
    });

    const statBar = document.getElementById('stat-bar');
    if (statBar) {
        statBar.innerHTML = setRarities.map(r => {
            let total = availCounts[r] || 0;
            if (state.currentSet === 'QCCU-JP' && qccuTotals[r]) {
                total = qccuTotals[r];
            }
            const owned = ownedCounts[r] || 0;
            return `
                <div class="stat-item">
                    <div class="stat-label">${r}</div>
                    <div class="stat-value">${owned} / ${total}</div>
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
        const cur = state.currentSet || 'QCCU-JP';
        const clean = cur.replace('-', '');
        const setInfo = YGO_SETS[cur] || YGO_SETS[clean];
        const maxCardsInSet = (cur === 'QCCU-JP') ? 662 : (setInfo ? setInfo.count : setCards.length);
        ownedCountEl.textContent = `${totalOwnedSlots} / ${maxCardsInSet}`;
    }
}

export function updateTotalValue() {
    let total = 0;
    const setCards = getSetCards();

    setCards.forEach(c => {
        const owned = getOwnedRarities(c);
        if (owned.length > 0) {
            owned.forEach(r => {
                const qty = getCardRarityQuantity(c.number, r) || 1;
                // Priority 1: User manual price for this card and rarity
                const manual = getCardRarityPrices(c.number, r);
                if (manual && manual.avg > 0) {
                    total += manual.avg * qty;
                } else {
                    // Priority 2: Market price for this specific rarity
                    const market = getCurrentMarketPrice(c, r);
                    if (market && market.avg > 0) {
                        total += market.avg * qty;
                    } else {
                        // Priority 3: API price cache
                        const p = getPriceForCard(c.en_name);
                        const avg = getAvgPrice(p);
                        if (avg) total += avg * qty;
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
