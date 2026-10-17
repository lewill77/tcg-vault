import { YGO_CARDS } from '../../data/ygo-cards.js';
import { renderCards, getFilteredCards } from '../components/cardGrid.js';
import { fetchSetPrices } from '../api.js';
import { getPriceForCard, getAvgPrice } from '../utils/formatters.js';
import { state } from '../state.js';

export async function loadYGOPage() {
    updateStats();
    renderCards(getFilteredCards());
    await fetchSetPrices();
}

export function updateStats() {
    let sr = 0, ur = 0, scr = 0, ultr = 0, qc = 0;
    let srTot = 0, urTot = 0, scrTot = 0, ultrTot = 0, qcTot = 0;

    const setCards = YGO_CARDS.filter(c => c.number.startsWith(state.currentSet));

    // Some cards in QCCU-JP have multiple rarities available. We need to count the totals from somewhere, 
    // but the provided ygo-cards.js doesn't contain a `available_rarities` field yet. 
    // However, looking at the user's Excel screenshot:
    // Super Rare: 119
    // Ultra Rare (UR): 81
    // Secret Rare: 199
    // Ultimate Rare (ULTR): 60
    // Quarter Century: 203
    // Total cards: 662
    // We will hardcode these max values for QCCU-JP for now until the data structure supports it
    if (state.currentSet === 'QCCU-JP') {
        srTot = 119; urTot = 81; scrTot = 199; ultrTot = 60; qcTot = 203;
    }

    setCards.forEach(c => {
        if (c.owned_rarities.includes('Super Rare')) sr++;
        if (c.owned_rarities.includes('Ultra Rare')) ur++;
        if (c.owned_rarities.includes('Secret Rare')) scr++;
        if (c.owned_rarities.includes('Ultimate Rare')) ultr++;
        if (c.owned_rarities.includes('Quarter Century')) qc++;
    });

    document.getElementById('stat-sr').textContent = srTot > 0 ? `${sr} / ${srTot}` : sr;
    document.getElementById('stat-ur').textContent = urTot > 0 ? `${ur} / ${urTot}` : ur;
    document.getElementById('stat-scr').textContent = scrTot > 0 ? `${scr} / ${scrTot}` : scr;
    document.getElementById('stat-ultr').textContent = ultrTot > 0 ? `${ultr} / ${ultrTot}` : ultr;
    document.getElementById('stat-qc').textContent = qcTot > 0 ? `${qc} / ${qcTot}` : qc;

    // Calculate total owned by summing up the number of rarities owned per card
    let owned = 0;
    setCards.forEach(c => {
        owned += c.owned_rarities.length;
    });

    const totalInSet = srTot + urTot + scrTot + ultrTot + qcTot;

    document.getElementById('owned-count').textContent = totalInSet > 0 ? `${owned} / ${totalInSet}` : owned;
}

export function updateTotalValue() {
    let total = 0;
    const setCards = YGO_CARDS.filter(c => c.number.startsWith(state.currentSet));
    setCards.forEach(c => {
        if (c.owned_rarities.length > 0) {
            const p = getPriceForCard(c.en_name);
            const avg = getAvgPrice(p);
            if (avg) total += avg;
        }
    });
    document.getElementById('stat-val').textContent = total > 0 ? '€' + total.toFixed(0) : '—';
}
