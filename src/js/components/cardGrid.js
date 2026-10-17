import { YGO_CARDS } from '../../data/ygo-cards.js';
import { state } from '../state.js';
import { getPriceForCard, getAvgPrice, getImageForCard } from '../utils/formatters.js';

export function getFilteredCards() {
  const q = document.getElementById('search-input').value.toLowerCase().trim();
  const sort = document.getElementById('sort-select').value;
  const rarity = document.getElementById('rarity-filter').value;

  let cards = YGO_CARDS.filter(c => c.number.startsWith(state.currentSet));

  if (q) cards = cards.filter(c => c.en_name.toLowerCase().includes(q) || c.ja_name.includes(q) || c.number.toLowerCase().includes(q));
  if (rarity !== 'all') cards = cards.filter(c => c.owned_rarities.includes(rarity));
  if (state.ownerFilter === 'owned') cards = cards.filter(c => c.owned_rarities.length > 0);
  if (state.ownerFilter === 'missing') cards = cards.filter(c => c.owned_rarities.length === 0);

  cards.sort((a, b) => {
    if (sort === 'number-asc') return a.number.localeCompare(b.number);
    if (sort === 'number-desc') return b.number.localeCompare(a.number);
    if (sort === 'name-asc') return a.en_name.localeCompare(b.en_name);
    if (sort === 'name-desc') return b.en_name.localeCompare(a.en_name);
    if (sort === 'price-asc' || sort === 'price-desc') {
      const pa = getAvgPrice(getPriceForCard(a.en_name)) || 0;
      const pb = getAvgPrice(getPriceForCard(b.en_name)) || 0;
      return sort === 'price-asc' ? pa - pb : pb - pa;
    }
    return 0;
  });

  return cards;
}

export function renderCards(cards) {
  const grid = document.getElementById('card-grid');
  document.getElementById('results-count').textContent = cards.length + ' carte' + (cards.length > 1 ? 's' : '');

  if (!cards.length) {
    grid.innerHTML = '<div class="empty-state"><p>Aucune carte trouvée</p></div>';
    return;
  }

  grid.innerHTML = cards.map(card => {
    const isOwned = card.owned_rarities.length > 0;
    const priceData = getPriceForCard(card.en_name);
    const avg = getAvgPrice(priceData);
    const imgUrl = getImageForCard(card.en_name);

    const getAcronym = r => {
      switch (r) {
        case 'Super Rare': return 'SR';
        case 'Ultra Rare': return 'UR';
        case 'Secret Rare': return 'SCR';
        case 'Ultimate Rare': return 'ULTR';
        case 'Quarter Century': return 'QC';
        default: return r.split(' ').map(w => w[0]).join('');
      }
    };
    const rarityDots = card.owned_rarities.map(r => `<span class="rarity-dot">${getAcronym(r)}</span>`).join('');

    return `<div class="card-item" onclick="window.openModal(${YGO_CARDS.indexOf(card)})">
      <div class="card-img-wrap">
        ${imgUrl
        ? `<img src="${imgUrl}" alt="${card.en_name}" loading="lazy">`
        : `<div class="card-img-placeholder">${card.number}</div>`
      }
        ${isOwned ? '<span class="card-owned-badge">✓ Possédée</span>' : ''}
        ${card.owned_rarities.length ? `<div class="card-rarity-strip">${rarityDots}</div>` : ''}
      </div>
      <div class="card-info">
        <p class="card-number">${card.number}</p>
        <p class="card-name">${card.en_name}</p>
        <p class="card-ja">${card.ja_name}</p>
        <div class="card-price-row">
          <span class="card-price ${!avg ? 'loading-price' : ''}">${avg ? '€' + avg.toFixed(2) : '···'}</span>
          <span class="card-price-src">${avg ? 'moy. marché' : 'chargement'}</span>
        </div>
      </div>
    </div>`;
  }).join('');
}
