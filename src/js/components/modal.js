import { YGO_CARDS } from '../../data/ygo-cards.js';
import { state } from '../state.js';
import { getPriceForCard, getAvgPrice, getImageForCard } from '../utils/formatters.js';

export function openModal(idx) {
    const card = YGO_CARDS[idx];
    state.currentCard = card;

    document.getElementById('modal-number').textContent = card.number + ' · QCCU · 2024';
    document.getElementById('modal-name').textContent = card.en_name;
    document.getElementById('modal-ja').textContent = card.ja_name;

    // Image
    const imgUrl = getImageForCard(card.en_name);
    const modalImg = document.getElementById('modal-img');
    const modalImgPlaceholder = document.getElementById('modal-img-placeholder');
    if (imgUrl) {
        modalImg.src = imgUrl;
        modalImg.style.display = 'block';
        modalImgPlaceholder.style.display = 'none';
    } else {
        modalImg.style.display = 'none';
        modalImgPlaceholder.style.display = 'flex';
    }

    // Prices
    const priceData = getPriceForCard(card.en_name);
    if (priceData) {
        document.getElementById('p-cardmarket').textContent = priceData.cardmarket > 0 ? '€' + priceData.cardmarket.toFixed(2) : 'N/D';
        document.getElementById('p-tcgplayer').textContent = priceData.tcgplayer > 0 ? '$' + priceData.tcgplayer.toFixed(2) : 'N/D';
        document.getElementById('p-ebay').textContent = '—';
        const avg = getAvgPrice(priceData);
        document.getElementById('p-avg').textContent = avg ? '€' + avg.toFixed(2) : 'N/D';
    } else {
        ['p-cardmarket', 'p-tcgplayer', 'p-ebay'].forEach(id => document.getElementById(id).textContent = 'N/D');
        document.getElementById('p-avg').textContent = 'N/D';
    }

    // Rarities
    const ALL_RARITIES = ['Super Rare', 'Ultra Rare', 'Secret Rare', 'Ultimate Rare', 'Quarter Century'];
    document.getElementById('modal-rarities').innerHTML = ALL_RARITIES.map(r =>
        `<span class="rarity-tag ${card.owned_rarities.includes(r) ? 'owned' : 'not-owned'}">${r}</span>`
    ).join('');

    // Links
    const name = encodeURIComponent(card.en_name);
    document.getElementById('link-cardmarket').href = `https://www.cardmarket.com/en/YuGiOh/Products/Search?searchString=${name}`;
    document.getElementById('link-ygopro').href = `https://db.ygoprodeck.com/card/?search=${name}`;
    document.getElementById('link-tcgplayer').href = `https://www.tcgplayer.com/search/yugioh/product?q=${name}`;

    document.getElementById('modal-overlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}

export function closeModal() {
    document.getElementById('modal-overlay').classList.remove('open');
    document.body.style.overflow = '';
}

export function closeModalOutside(e) {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
}

export function setCondition(btn) {
    document.querySelectorAll('.condition-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

export function initModalListeners() {
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}
