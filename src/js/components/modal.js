import { YGO_CARDS } from '../../data/ygo-cards.js';
import { LORCANA_CARDS } from '../../data/lorcana-cards.js';
import { 
    state, 
    saveUserPrices, 
    saveUserOwned, 
    saveCustomImages, 
    getOwnedRarities, 
    isRarityOwned, 
    toggleCardRarityOwned,
    getCardRarityQuantity,
    setCardRarityQuantity,
    addPriceHistoryRecord
} from '../state.js';
import { renderPriceHistoryGraph } from './priceChart.js';
import { 
    getCardImage, 
    getRarityClass, 
    getRarityAcronym, 
    getAvgPrice, 
    getCardRarityPrices 
} from '../utils/formatters.js';
import { renderCards, getFilteredCards } from './cardGrid.js';
import { updateStats, updateTotalValue } from '../pages/yugioh.js';
import { updateLorcanaStats, updateLorcanaTotalValue } from '../pages/lorcana.js';
import { checkAndAutoRecordBiWeeklyPrice, getCurrentMarketPrice } from '../utils/priceSync.js';

let toastTimer = null;

function refreshPageStats() {
    if (state.currentGame === 'lorcana' || document.getElementById('lorcana')) {
        updateLorcanaStats();
        updateLorcanaTotalValue();
    } else {
        updateStats();
        updateTotalValue();
    }
}

export function openModal(idx, initialRarity = null) {
    const isLorcana = state.currentGame === 'lorcana' || !!document.getElementById('lorcana');
    const allCards = isLorcana ? LORCANA_CARDS : YGO_CARDS;
    const card = (typeof idx === 'object' && idx !== null) ? idx : allCards[idx];
    if (!card) return;
    state.currentCard = card;

    const setPrefix = isLorcana ? (card.set || state.currentLorcanaSet) : (card.number.split('-')[0] || state.currentSet);
    document.getElementById('modal-number').textContent = `${card.number} · ${setPrefix}`;
    document.getElementById('modal-name').textContent = card.en_name;
    document.getElementById('modal-ja').textContent = card.ja_name || '';

    // Determine initial active rarity
    const avail = card.available_rarities && card.available_rarities.length 
        ? card.available_rarities 
        : ['Common'];
    
    let activeRarity = initialRarity;
    if (!activeRarity || !avail.includes(activeRarity)) {
        // Prefer first owned rarity, else first available
        const owned = getOwnedRarities(card);
        const firstOwned = avail.find(r => owned.includes(r));
        activeRarity = firstOwned || avail[0];
    }

    selectModalRarity(activeRarity);
    updateModalNavState();

    document.getElementById('modal-overlay').classList.add('open');
    document.body.classList.add('modal-open');
    document.body.style.overflow = 'hidden';
}

export function closeModal() {
    document.getElementById('modal-overlay').classList.remove('open');
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
}

export function closeModalOutside(e) {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
}

export function navigateModalCard(direction) {
    const cards = getFilteredCards();
    if (!cards || !cards.length || !state.currentCard) return;

    let currentIndex = cards.findIndex(c => c.number === state.currentCard.number);
    if (currentIndex === -1) {
        currentIndex = 0;
    }

    let nextIndex = currentIndex + direction;
    if (nextIndex < 0) {
        nextIndex = cards.length - 1; // Boucle à la fin
    } else if (nextIndex >= cards.length) {
        nextIndex = 0; // Boucle au début
    }

    const nextCard = cards[nextIndex];
    if (nextCard) {
        const curRarity = state.selectedRarity;
        const avail = nextCard.available_rarities || [];
        const targetRarity = avail.includes(curRarity) ? curRarity : null;
        openModal(nextCard, targetRarity);
    }
}

export function updateModalNavState() {
    const cards = getFilteredCards();
    if (!cards || !cards.length || !state.currentCard) return;

    const currentIndex = cards.findIndex(c => c.number === state.currentCard.number);
    const pos = currentIndex !== -1 ? currentIndex + 1 : 1;
    const total = cards.length;

    const counterEls = document.querySelectorAll('.modal-nav-counter-display');
    counterEls.forEach(el => {
        el.textContent = `${pos} / ${total}`;
    });
}

export function updateModalQuantityUI(card, rarity) {
    if (!card || !rarity) return;
    const qty = getCardRarityQuantity(card, rarity);
    const isOwned = qty > 0;

    const checkEl = document.getElementById('modal-rarity-owned-check');
    if (checkEl) checkEl.checked = isOwned;

    const badgeEl = document.getElementById('modal-rarity-owned-badge');
    if (badgeEl) {
        badgeEl.textContent = isOwned ? (qty > 1 ? `✓ Possédée (${qty} ex.)` : '✓ Possédée') : 'Non possédée';
        badgeEl.className = 'owned-status-badge ' + (isOwned ? 'is-owned' : 'is-missing');
    }

    const qtyInput = document.getElementById('modal-card-quantity-input');
    if (qtyInput) {
        qtyInput.value = qty;
    }

    const cardOwnedBadge = document.getElementById('modal-card-owned-badge');
    if (cardOwnedBadge) {
        if (isOwned) {
            cardOwnedBadge.textContent = qty > 1 ? `✓ Possédée (${qty} ex.)` : '✓ Possédée';
            cardOwnedBadge.style.display = 'flex';
        } else {
            cardOwnedBadge.style.display = 'none';
        }
    }
}

export function stepCardQuantity(delta) {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const currentQty = getCardRarityQuantity(card, rarity);
    const newQty = Math.max(0, currentQty + delta);
    setCardRarityQuantity(card, rarity, newQty);

    updateModalQuantityUI(card, rarity);
    renderRarityTabs();
    refreshPageStats();
    renderCards(getFilteredCards());
}

export function setCardQuantityFromInput(val) {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const newQty = Math.max(0, parseInt(val, 10) || 0);
    setCardRarityQuantity(card, rarity, newQty);

    updateModalQuantityUI(card, rarity);
    renderRarityTabs();
    refreshPageStats();
    renderCards(getFilteredCards());
}

export function renderRarityTabs() {
    const card = state.currentCard;
    if (!card) return;

    const container = document.getElementById('modal-rarity-tabs');
    const avail = card.available_rarities && card.available_rarities.length 
        ? card.available_rarities 
        : ['Common'];
    const owned = getOwnedRarities(card);

    container.innerHTML = avail.map(r => {
        const isActive = r === state.selectedRarity;
        const qty = getCardRarityQuantity(card, r);
        const isOwned = qty > 0;
        return `
            <button type="button" 
                    class="rarity-tab-btn ${isActive ? 'active' : ''} ${isOwned ? 'is-owned' : ''}" 
                    onclick="window.selectModalRarity('${r.replace(/'/g, "\\'")}')">
                <span>${r}</span>
                ${isOwned ? `<span class="tab-owned-check">✓</span><span class="tab-qty-badge">×${qty}</span>` : ''}
            </button>
        `;
    }).join('');

    const countBadge = document.getElementById('modal-rarity-count-badge');
    if (countBadge) {
        countBadge.textContent = `${owned.length} / ${avail.length} rareté(s) possédée(s)`;
    }
}

export function selectModalRarity(rarity) {
    state.selectedRarity = rarity;
    const card = state.currentCard;
    if (!card) return;

    // 1. Update card image & foil shaders
    const imgUrl = getCardImage(card, rarity);
    const modalImg = document.getElementById('modal-img');
    const modalImgPlaceholder = document.getElementById('modal-img-placeholder');
    const displayWrap = document.getElementById('modal-card-display');
    const rarityBadge = document.getElementById('modal-card-rarity-badge');

    if (imgUrl) {
        modalImg.src = imgUrl;
        modalImg.alt = `${card.en_name} (${rarity})`;
        modalImg.style.display = 'block';
        modalImgPlaceholder.style.display = 'none';
    } else {
        modalImg.style.display = 'none';
        modalImgPlaceholder.style.display = 'flex';
    }

    // Set holographic foil class on the container
    displayWrap.className = 'modal-card-display ' + getRarityClass(rarity);
    rarityBadge.textContent = rarity;

    // 2. Custom photo inputs
    const customImgInput = document.getElementById('input-custom-img');
    if (customImgInput) {
        const existingCustom = (state.customImages[card.number] && state.customImages[card.number][rarity]) || '';
        customImgInput.value = existingCustom;
    }

    // 3. Ownership toggle & Quantity counter
    updateModalQuantityUI(card, rarity);

    // 4. Platform Manual Prices
    document.getElementById('modal-pricing-rarity-name').textContent = rarity;
    document.getElementById('modal-calc-avg-rarity').textContent = rarity;

    const cmInput = document.getElementById('input-price-cardmarket');
    const tpInput = document.getElementById('input-price-tcgplayer');
    const ebInput = document.getElementById('input-price-ebay');

    const cardPrices = state.userPrices[card.number] && state.userPrices[card.number][rarity];
    if (cardPrices) {
        cmInput.value = cardPrices.cardmarket > 0 ? cardPrices.cardmarket : '';
        tpInput.value = cardPrices.tcgplayer > 0 ? cardPrices.tcgplayer : '';
        ebInput.value = cardPrices.ebay > 0 ? cardPrices.ebay : '';
    } else {
        // Pré-remplir automatiquement avec la cote actuelle du marché (Lorcast / YGOProDeck)
        const market = getCurrentMarketPrice(card, rarity);
        if (market) {
            cmInput.value = market.cardmarket > 0 ? market.cardmarket : '';
            tpInput.value = market.tcgplayer > 0 ? market.tcgplayer : '';
            ebInput.value = market.ebay > 0 ? market.ebay : '';
        } else {
            cmInput.value = '';
            tpInput.value = '';
            ebInput.value = '';
        }
    }

    calcModalLiveAvg();

    // 5. Update marketplace links
    const isLorcana = state.currentGame === 'lorcana' || !!document.getElementById('lorcana');
    const nameEnc = encodeURIComponent(card.name || card.en_name);
    const numEnc = encodeURIComponent(card.number);
    const rarityEnc = encodeURIComponent(rarity);

    const linkCm = document.getElementById('link-cardmarket');
    const linkTp = document.getElementById('link-tcgplayer');
    const linkEb = document.getElementById('link-ebay');
    const linkYgo = document.getElementById('link-ygopro');

    if (isLorcana) {
        if (linkCm) {
            linkCm.href = `https://www.cardmarket.com/en/Lorcana/Products/Search?searchString=${nameEnc}`;
            linkCm.textContent = 'CardMarket ↗';
        }
        if (linkTp) {
            linkTp.href = card.tcgplayer_id ? `https://www.tcgplayer.com/product/${card.tcgplayer_id}` : `https://www.tcgplayer.com/search/lorcana/product?q=${nameEnc}`;
            linkTp.textContent = 'TCGPlayer ↗';
        }
        if (linkEb) {
            linkEb.href = `https://www.ebay.com/sch/i.html?_nkw=lorcana+${nameEnc}`;
            linkEb.textContent = 'eBay ↗';
        }
        if (linkYgo) {
            linkYgo.href = card.id ? `https://lorcast.com/cards/${card.id}` : `https://lorcast.com/cards/search?q=${nameEnc}`;
            linkYgo.textContent = 'Lorcast ↗';
        }
    } else {
        if (linkCm) {
            linkCm.href = `https://www.cardmarket.com/en/YuGiOh/Products/Search?searchString=${numEnc}+${nameEnc}`;
            linkCm.textContent = 'CardMarket ↗';
        }
        if (linkTp) {
            linkTp.href = `https://www.tcgplayer.com/search/yugioh/product?q=${nameEnc}`;
            linkTp.textContent = 'TCGPlayer ↗';
        }
        if (linkEb) {
            linkEb.href = `https://www.ebay.com/sch/i.html?_nkw=yugioh+${numEnc}+${rarityEnc}`;
            linkEb.textContent = 'eBay ↗';
        }
        if (linkYgo) {
            linkYgo.href = `https://db.ygoprodeck.com/card/?search=${nameEnc}`;
            linkYgo.textContent = 'YGOProDeck ↗';
        }
    }

    // 6. Refresh tabs
    renderRarityTabs();

    // 7. Auto-sync toutes les 2 semaines et initialisation depuis la sortie
    checkAndAutoRecordBiWeeklyPrice(card, rarity);

    // 8. Refresh price history graph for this rarity
    renderPriceHistoryGraph();
}

export function refreshCardMarketPrice() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const mkt = getCurrentMarketPrice(card, rarity);
    if (mkt && mkt.avg > 0) {
        addPriceHistoryRecord(card.number, rarity, mkt, new Date());
        
        const cmInput = document.getElementById('input-price-cardmarket');
        const tpInput = document.getElementById('input-price-tcgplayer');
        const ebInput = document.getElementById('input-price-ebay');
        if (cmInput) cmInput.value = mkt.cardmarket > 0 ? mkt.cardmarket : '';
        if (tpInput) tpInput.value = mkt.tcgplayer > 0 ? mkt.tcgplayer : '';
        if (ebInput) ebInput.value = mkt.ebay > 0 ? mkt.ebay : '';
        calcModalLiveAvg();

        renderPriceHistoryGraph();
        showModalToast('⚡ Cote du marché actualisée et enregistrée !');
    } else {
        showModalToast('Cote de marché non disponible');
    }
}

export function calcModalLiveAvg() {
    const cm = parseFloat(document.getElementById('input-price-cardmarket').value) || 0;
    const tp = parseFloat(document.getElementById('input-price-tcgplayer').value) || 0;
    const eb = parseFloat(document.getElementById('input-price-ebay').value) || 0;

    const avg = getAvgPrice({ cardmarket: cm, tcgplayer: tp, ebay: eb });
    const avgDisplay = document.getElementById('modal-calc-avg');
    if (avgDisplay) {
        avgDisplay.textContent = avg ? '€ ' + avg.toFixed(2) : '€ —';
    }
}

export function saveCurrentRarityPrices(showToast = true) {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const cm = parseFloat(document.getElementById('input-price-cardmarket').value) || 0;
    const tp = parseFloat(document.getElementById('input-price-tcgplayer').value) || 0;
    const eb = parseFloat(document.getElementById('input-price-ebay').value) || 0;

    if (!state.userPrices[card.number]) {
        state.userPrices[card.number] = {};
    }

    if (cm > 0 || tp > 0 || eb > 0) {
        state.userPrices[card.number][rarity] = {
            cardmarket: cm,
            tcgplayer: tp,
            ebay: eb
        };

        const avg = getAvgPrice({ cardmarket: cm, tcgplayer: tp, ebay: eb });
        if (avg && avg > 0) {
            addPriceHistoryRecord(card.number, rarity, {
                cardmarket: cm,
                tcgplayer: tp,
                ebay: eb,
                avg: avg
            });
        }
    } else {
        delete state.userPrices[card.number][rarity];
        if (Object.keys(state.userPrices[card.number]).length === 0) {
            delete state.userPrices[card.number];
        }
    }

    saveUserPrices();

    // Refresh UI & Graph
    renderCards(getFilteredCards());
    refreshPageStats();
    renderPriceHistoryGraph();

    if (showToast) {
        const toast = document.getElementById('save-price-toast');
        if (toast) {
            toast.textContent = `✓ Prix enregistrés pour ${rarity} !`;
            toast.classList.add('show');
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toast.classList.remove('show');
            }, 2500);
        }
    }
}

export function clearCurrentRarityPrices() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    if (state.userPrices[card.number] && state.userPrices[card.number][rarity]) {
        delete state.userPrices[card.number][rarity];
        if (Object.keys(state.userPrices[card.number]).length === 0) {
            delete state.userPrices[card.number];
        }
        saveUserPrices();
    }

    document.getElementById('input-price-cardmarket').value = '';
    document.getElementById('input-price-tcgplayer').value = '';
    document.getElementById('input-price-ebay').value = '';
    calcModalLiveAvg();

    renderCards(getFilteredCards());
    refreshPageStats();
    renderPriceHistoryGraph();

    const toast = document.getElementById('save-price-toast');
    if (toast) {
        toast.textContent = `Prix effacés pour ${rarity}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2000);
    }
}

export function handleRarityOwnedToggle() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const checked = document.getElementById('modal-rarity-owned-check').checked;
    const currentQty = getCardRarityQuantity(card, rarity);

    if (checked) {
        const newQty = currentQty > 0 ? currentQty : 1;
        setCardRarityQuantity(card, rarity, newQty);
    } else {
        setCardRarityQuantity(card, rarity, 0);
    }

    updateModalQuantityUI(card, rarity);
    renderRarityTabs();
    refreshPageStats();
    renderCards(getFilteredCards());
}

export function toggleCustomImgPanel() {
    const panel = document.getElementById('custom-img-panel');
    if (panel) {
        panel.classList.toggle('open');
    }
}

export function applyCustomCardImage() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const input = document.getElementById('input-custom-img');
    const url = (input.value || '').trim();
    if (!url) return;

    if (!state.customImages[card.number]) {
        state.customImages[card.number] = {};
    }
    state.customImages[card.number][rarity] = url;
    saveCustomImages();

    // Update image view immediately
    const modalImg = document.getElementById('modal-img');
    modalImg.src = url;
    modalImg.style.display = 'block';
    document.getElementById('modal-img-placeholder').style.display = 'none';

    renderCards(getFilteredCards());
}

export function resetCustomCardImage() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    if (state.customImages[card.number] && state.customImages[card.number][rarity]) {
        delete state.customImages[card.number][rarity];
        if (Object.keys(state.customImages[card.number]).length === 0) {
            delete state.customImages[card.number];
        }
        saveCustomImages();
    }

    document.getElementById('input-custom-img').value = '';
    const originalUrl = getCardImage(card, rarity);
    const modalImg = document.getElementById('modal-img');
    if (originalUrl) {
        modalImg.src = originalUrl;
        modalImg.style.display = 'block';
        document.getElementById('modal-img-placeholder').style.display = 'none';
    }

    renderCards(getFilteredCards());
}

export function setCondition(btn) {
    document.querySelectorAll('.condition-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

export function initModalListeners() {
    document.addEventListener('keydown', e => { 
        if (e.key === 'Escape') {
            closeModal();
            return;
        }

        const overlay = document.getElementById('modal-overlay');
        if (!overlay || !overlay.classList.contains('open')) return;

        // Skip if typing in an input, textarea or select
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
            return;
        }

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            navigateModalCard(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            navigateModalCard(1);
        }
    });

    // Auto-save prices on blur from input fields
    ['input-price-cardmarket', 'input-price-tcgplayer', 'input-price-ebay'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('blur', () => {
                saveCurrentRarityPrices(false);
            });
        }
    });
}
