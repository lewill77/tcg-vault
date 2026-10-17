import { state } from './state.js';
import { YGO_CARDS } from '../data/ygo-cards.js';
import { renderCards, getFilteredCards } from './components/cardGrid.js';
import { updateTotalValue } from './pages/yugioh.js';

export async function fetchSetPrices() {
    const bar = document.getElementById('loading-bar');
    if (bar) bar.classList.remove('done');

    // Initialisation instantanée depuis la base de cartes locale
    YGO_CARDS.forEach(card => {
        const key = (card.en_name || '').toLowerCase();
        if (!state.priceCache[key] && (card.cardmarket_price || card.tcgplayer_price)) {
            state.priceCache[key] = {
                cardmarket: card.cardmarket_price || 0,
                tcgplayer: card.tcgplayer_price || 0,
                cool_stuff: 0,
                ebay: card.ebay_price || 0,
                image: card.image_large || card.image
            };
        }
    });

    renderCards(getFilteredCards());
    updateTotalValue();

    try {
        let url = '';
        if (state.currentSet === 'LODT') {
            url = 'https://db.ygoprodeck.com/api/v7/cardinfo.php?cardset=Light+of+Destruction';
        }

        if (!url) {
            if (bar) bar.classList.add('done');
            return;
        }

        const resp = await fetch(url);
        if (!resp.ok) throw new Error('API error');
        const data = await resp.json();
        
        if (!state.apiData) state.apiData = {};
        
        (data.data || []).forEach(card => {
            const key = card.name.toLowerCase();
            state.apiData[key] = card;
            if (card.card_prices && card.card_prices[0]) {
                state.priceCache[key] = {
                    cardmarket: parseFloat(card.card_prices[0].cardmarket_price) || 0,
                    tcgplayer: parseFloat(card.card_prices[0].tcgplayer_price) || 0,
                    cool_stuff: parseFloat(card.card_prices[0].coolstuffinc_price) || 0,
                    ebay: parseFloat(card.card_prices[0].ebay_price) || 0,
                    image: card.card_images && card.card_images[0] ? card.card_images[0].image_url : null
                };
            }
        });

        if (bar) bar.classList.add('done');
        renderCards(getFilteredCards());
        updateTotalValue();
    } catch (e) {
        if (bar) bar.classList.add('done');
        // Fallback to offline cards DB
        renderCards(getFilteredCards());
        updateTotalValue();
    }
}
