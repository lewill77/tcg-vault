import { YGO_CARDS } from '../../data/ygo-cards.js';
import { LORCANA_CARDS } from '../../data/lorcana-cards.js';
import { state, getOwnedRarities, isRarityOwned } from '../state.js';
import { 
    getCardImage, 
    getCardDisplayPrice, 
    getRarityClass, 
    getRarityAcronym 
} from '../utils/formatters.js';

export function getGameCards() {
    if (state.currentGame === 'lorcana' || document.getElementById('lorcana')) {
        return LORCANA_CARDS;
    }
    return YGO_CARDS;
}

export function getFilteredCards() {
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');
    const rarityFilter = document.getElementById('rarity-filter');

    const q = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const sort = sortSelect ? sortSelect.value : 'number-asc';
    const rarity = rarityFilter ? rarityFilter.value : 'all';

    const isLorcana = state.currentGame === 'lorcana' || !!document.getElementById('lorcana');
    let cards = isLorcana
        ? LORCANA_CARDS.filter(c => c.set === state.currentLorcanaSet)
        : YGO_CARDS.filter(c => {
            const cur = state.currentSet || 'QCCU-JP';
            const clean = cur.replace('-', '');
            return c.set === cur || c.set === clean || c.number.startsWith(cur) || c.number.startsWith(clean);
        });

    // Search query filter
    if (q) {
        cards = cards.filter(c => 
            (c.en_name && c.en_name.toLowerCase().includes(q)) || 
            (c.ja_name && c.ja_name.toLowerCase().includes(q)) || 
            (c.number && c.number.toLowerCase().includes(q))
        );
    }

    // Rarity filter
    if (rarity !== 'all') {
        cards = cards.filter(c => {
            const avail = c.available_rarities || [];
            return avail.includes(rarity);
        });
    }

    // Owner filter (all, owned, missing)
    if (state.ownerFilter === 'owned') {
        cards = cards.filter(c => {
            if (rarity !== 'all') {
                return isRarityOwned(c, rarity);
            }
            return getOwnedRarities(c).length > 0;
        });
    } else if (state.ownerFilter === 'missing') {
        cards = cards.filter(c => {
            if (rarity !== 'all') {
                return !isRarityOwned(c, rarity);
            }
            return getOwnedRarities(c).length === 0;
        });
    }

    // Sort
    cards.sort((a, b) => {
        if (sort === 'number-asc') return a.number.localeCompare(b.number);
        if (sort === 'number-desc') return b.number.localeCompare(a.number);
        if (sort === 'name-asc') return (a.en_name || '').localeCompare(b.en_name || '');
        if (sort === 'name-desc') return (b.en_name || '').localeCompare(a.en_name || '');
        if (sort === 'price-asc' || sort === 'price-desc') {
            const pa = getCardDisplayPrice(a, rarity)?.avg || 0;
            const pb = getCardDisplayPrice(b, rarity)?.avg || 0;
            return sort === 'price-asc' ? pa - pb : pb - pa;
        }
        return 0;
    });

    return cards;
}

export function renderCards(cards) {
    const grid = document.getElementById('card-grid');
    const resultsCount = document.getElementById('results-count');
    if (!grid) return;

    if (resultsCount) {
        resultsCount.textContent = cards.length + ' carte' + (cards.length > 1 ? 's' : '');
    }

    if (!cards.length) {
        grid.innerHTML = '<div class="empty-state"><p>Aucune carte trouvée</p></div>';
        return;
    }

    const rarityFilterVal = document.getElementById('rarity-filter')?.value || 'all';

    grid.innerHTML = cards.map(card => {
        const owned = getOwnedRarities(card);
        const isCardOwned = owned.length > 0;
        const avail = card.available_rarities && card.available_rarities.length ? card.available_rarities : ['Common'];
        
        // Active visual rarity for card preview
        let visualRarity = rarityFilterVal !== 'all' ? rarityFilterVal : null;
        if (!visualRarity) {
            visualRarity = avail.find(r => owned.includes(r)) || avail[0];
        }

        const imgUrl = getCardImage(card, visualRarity);
        const foilClass = getRarityClass(visualRarity);
        const cardPriceInfo = getCardDisplayPrice(card, rarityFilterVal);

        const allCards = getGameCards();
        const cardIdx = allCards.indexOf(card);

        // Clickable rarity dots
        const rarityDotsHtml = avail.map(r => {
            const isDotOwned = owned.includes(r);
            const rSafe = r.replace(/'/g, "\\'");
            return `<span class="rarity-dot ${isDotOwned ? 'owned' : ''}" 
                          title="${r} (${isDotOwned ? 'Possédée' : 'Non possédée'})"
                          onclick="event.stopPropagation(); window.openModal(${cardIdx}, '${rSafe}')">
                ${getRarityAcronym(r)}
            </span>`;
        }).join('');

        const isPriceManual = cardPriceInfo?.isManual;
        const priceVal = cardPriceInfo?.avg;

        return `
            <div class="card-item" onclick="window.openModal(${cardIdx}, '${visualRarity.replace(/'/g, "\\'")}')">
                <div class="card-img-wrap ${foilClass}">
                    ${imgUrl 
                        ? `<img src="${imgUrl}" alt="${card.en_name}" loading="lazy">` 
                        : `<div class="card-img-placeholder">${card.number}</div>`
                    }
                    <div class="foil-overlay"></div>
                    ${visualRarity === 'Quarter Century' ? `
                        <div class="qc-watermark-badge" style="transform: scale(0.65) translateX(-77%); bottom: 20%;">
                            <span>YU-GI-OH!</span>
                            <strong>25th</strong>
                        </div>
                    ` : ''}
                    ${visualRarity === 'Enchantée' ? `
                        <div class="lorcana-enchanted-badge">
                            <span>LORCANA</span>
                            <strong>ENCHANTÉE</strong>
                        </div>
                    ` : ''}
                    ${isCardOwned ? '<span class="card-owned-badge">✓ Possédée</span>' : ''}
                    <div class="card-rarity-strip">${rarityDotsHtml}</div>
                </div>

                <div class="card-info">
                    <div class="card-number-row">
                        <span class="card-number">${card.number}</span>
                        ${isPriceManual ? '<span class="card-manual-tag">Manuel</span>' : ''}
                    </div>
                    <p class="card-name" title="${card.en_name}">${card.en_name}</p>
                    <p class="card-ja">${card.ja_name || '—'}</p>

                    <div class="card-price-row">
                        <span class="card-price ${!priceVal ? 'loading-price' : ''}">
                            ${priceVal ? '€ ' + priceVal.toFixed(2) : '—'}
                        </span>
                        <span class="card-price-src">
                            ${isPriceManual ? 'manuel (' + getRarityAcronym(cardPriceInfo.rarity) + ')' : (priceVal ? 'moy. marché' : 'non coté')}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}
