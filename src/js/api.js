import { state } from './state.js';
import { renderCards, getFilteredCards } from './components/cardGrid.js';
import { updateTotalValue } from './pages/yugioh.js';

export async function fetchSetPrices() {
    const bar = document.getElementById('loading-bar');
    try {
        const resp = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php?cardset=Quarter+Century+Chronicle+side:Unity');
        if (!resp.ok) throw new Error('API error');
        const data = await resp.json();
        state.apiData = {};
        (data.data || []).forEach(card => {
            const key = card.name.toLowerCase();
            state.apiData[key] = card;
            if (card.card_prices && card.card_prices[0]) {
                state.priceCache[key] = {
                    cardmarket: parseFloat(card.card_prices[0].cardmarket_price) || 0,
                    tcgplayer: parseFloat(card.card_prices[0].tcgplayer_price) || 0,
                    cool_stuff: parseFloat(card.card_prices[0].coolstuffinc_price) || 0,
                    image: card.card_images && card.card_images[0] ? card.card_images[0].image_url : null
                };
            }
        });
        bar.classList.add('done');
        renderCards(getFilteredCards());
        updateTotalValue();
    } catch (e) {
        bar.classList.add('done');
        console.warn('API fetch failed, trying individual cards');
        renderCards(getFilteredCards());
    }
}
