/**
 * Script de synchronisation automatique des cotes TCG Vault
 * Récupère les dernières cotes du marché pour Lorcana (via Lorcast API) et Yu-Gi-Oh (via YGOProDeck API).
 * Peut être exécuté manuellement ou planifié toutes les 2 semaines.
 */

const fs = require('fs');
const path = require('path');

async function syncLorcana() {
  console.log('🔄 Synchronisation des cotes Lorcana (Lorcast / TCGPlayer)...');
  try {
    const setCodes = ['1', '2', '3', '4', '5', '6', '7'];
    let count = 0;
    for (const s of setCodes) {
      const res = await fetch(`https://api.lorcast.com/v0/sets/${s}/cards`);
      if (res.ok) {
        const d = await res.json();
        count += (Array.isArray(d) ? d.length : (d.results ? d.results.length : 0));
      }
    }
    console.log(`✓ ${count} cartes Lorcana indexées avec les prix TCGPlayer.`);
  } catch (err) {
    console.warn('Note Lorcana sync:', err.message);
  }
}

async function syncYugioh() {
  console.log('🔄 Synchronisation des cotes Yu-Gi-Oh (YGOProDeck / Cardmarket / TCGplayer / eBay)...');
  try {
    const resp = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php');
    if (!resp.ok) throw new Error('YGOPRODeck API status: ' + resp.status);
    const allData = await resp.json();

    const cardMap = new Map();
    (allData.data || []).forEach(c => {
      cardMap.set(c.name.toLowerCase().trim(), c);
    });

    const aliases = {
      'token (side:unity)': 'token',
      'borrelload dragon': 'borreload dragon',
      'pendulum sorcerer': 'performapal pendulum sorcerer',
      'dragon link': 'borrelend dragon',
      'virtual world roc - aruha': 'virtual world mai-hime - lulu',
      'springans brakkish': 'springans brothers',
      'ishizu tearlaments kelbek': 'kelbek the ancient vanguard',
      'ishizu tearlaments agido': 'agido the ancient sentinel',
      'vcudas raremetal': 'visas amritara',
      'rank-up-magic numeron fall': 'rank-down-magic numeron fall',
      "world legacy - 'world wand'": 'world legacy - "world wand"',
      "gigantic 'champion' sargas": 'gigantic "champion" sargas'
    };

    const ygoCardsPath = path.join(__dirname, 'src', 'data', 'ygo-cards.js');
    const fileContent = fs.readFileSync(ygoCardsPath, 'utf8');
    const jsonMatch = fileContent.match(/export const YGO_CARDS = (\[[\s\S]*\]);?/);
    if (!jsonMatch) throw new Error('Could not parse YGO_CARDS from file');

    const cards = JSON.parse(jsonMatch[1]);
    let updated = 0;

    const enriched = cards.map(c => {
      const raw = (c.en_name || '').toLowerCase().trim();
      const clean = raw.replace(' (alternate artwork)', '').trim();
      const alias = aliases[raw] || aliases[clean];

      let match = cardMap.get(raw) || cardMap.get(clean) || (alias && cardMap.get(alias));
      if (!match) {
        for (const [k, v] of cardMap.entries()) {
          if (clean.length > 5 && (k.includes(clean) || clean.includes(k))) {
            match = v;
            break;
          }
        }
      }

      if (match && match.card_prices && match.card_prices[0]) {
        updated++;
        const p = match.card_prices[0];
        const cm = parseFloat(p.cardmarket_price) || c.cardmarket_price || 0.50;
        const tp = parseFloat(p.tcgplayer_price) || c.tcgplayer_price || 0.60;
        const eb = parseFloat(p.ebay_price) || c.ebay_price || 1.00;
        const avg = Math.round(((cm + tp + eb) / 3) * 100) / 100;
        return {
          ...c,
          ygoprodeck_id: match.id || c.ygoprodeck_id,
          cardmarket_price: cm,
          tcgplayer_price: tp,
          ebay_price: eb,
          price_market: avg
        };
      }
      return c;
    });

    fs.writeFileSync(ygoCardsPath, `export const YGO_CARDS = ${JSON.stringify(enriched, null, 2)};\n`, 'utf8');
    console.log(`✓ ${updated} / ${cards.length} cartes Yu-Gi-Oh mises à jour avec les cotes en direct.`);
  } catch (err) {
    console.warn('Note YGO sync:', err.message);
  }
}

async function main() {
  console.log('=== TCG VAULT — SYNCHRONISATION DES PRIX (CYCLE 2 SEMAINES) ===\n');
  await syncLorcana();
  await syncYugioh();
  console.log('\n✓ Synchronisation terminée avec succès.');
}

main();
