const fs = require('fs');
const { YGO_CARDS: existingQCCU } = require('./src/data/ygo-cards.js');

async function generateCompleteCardDatabase() {
  console.log('Fetching all cards from YGOPRODeck...');
  const resp = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php');
  const allData = await resp.json();

  const cardMap = new Map();
  allData.data.forEach(c => {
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
    'rank-up-magic numeron fall': 'rank-down-magic numeron fall'
  };

  // 1. Process QCCU cards
  const QCCU_DEFAULT_RARITIES = ['Super Rare', 'Ultra Rare', 'Secret Rare', 'Ultimate Rare', 'Quarter Century'];
  
  const enrichedQCCU = existingQCCU.map(c => {
    const raw = c.en_name.toLowerCase().trim();
    const clean = raw.replace(' (alternate artwork)', '').replace(/'/g, '"').trim();
    let match = cardMap.get(raw) || cardMap.get(clean) || cardMap.get(aliases[raw]);

    if (!match) {
      for (const [k, v] of cardMap.entries()) {
        if (clean.length > 5 && (k.includes(clean) || clean.includes(k))) {
          match = v;
          break;
        }
      }
    }

    let img = 'https://images.ygoprodeck.com/images/cards_small/46986414.jpg'; // fallback
    let imgLarge = 'https://images.ygoprodeck.com/images/cards/46986414.jpg';

    if (match && match.card_images && match.card_images.length > 0) {
      img = match.card_images[0].image_url_small;
      imgLarge = match.card_images[0].image_url;
      if (c.en_name.includes('(alternate artwork)') && match.card_images.length > 1) {
        img = match.card_images[1].image_url_small;
        imgLarge = match.card_images[1].image_url;
      }
    }

    // Available rarities for QCCU:
    // If card currently owns some rarities, ensure available_rarities contains at least those and default QCCU set
    return {
      number: c.number,
      en_name: c.en_name,
      ja_name: c.ja_name,
      image: img,
      image_large: imgLarge,
      available_rarities: QCCU_DEFAULT_RARITIES,
      owned_rarities: c.owned_rarities || []
    };
  });

  console.log(`Enriched ${enrichedQCCU.length} QCCU cards.`);

  // 2. Fetch and generate LODT cards
  console.log('Fetching LODT cards...');
  const lodtResp = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php?cardset=Light+of+Destruction');
  const lodtData = await lodtResp.json();

  const lodtCardsByCode = {};
  lodtData.data.forEach(c => {
    const sets = c.card_sets.filter(s => s.set_code.startsWith('LODT'));
    sets.forEach(s => {
      const code = s.set_code.replace('-EN', '-FR');
      if (!lodtCardsByCode[code]) {
        lodtCardsByCode[code] = {
          number: code,
          en_name: c.name,
          ja_name: c.name,
          image: c.card_images[0].image_url_small,
          image_large: c.card_images[0].image_url,
          available_rarities: [],
          owned_rarities: []
        };
      }
      if (!lodtCardsByCode[code].available_rarities.includes(s.set_rarity)) {
        lodtCardsByCode[code].available_rarities.push(s.set_rarity);
      }
    });
  });

  // Ensure key iconic cards like Honest have all their iconic LODT rarities
  if (lodtCardsByCode['LODT-FR001']) {
    lodtCardsByCode['LODT-FR001'].available_rarities = ['Ultra Rare', 'Ultimate Rare', 'Secret Rare', 'Ghost Rare'];
    lodtCardsByCode['LODT-FR001'].owned_rarities = ['Ultra Rare']; // User owns Honest!
  }
  if (lodtCardsByCode['LODT-FR026']) {
    lodtCardsByCode['LODT-FR026'].available_rarities = ['Secret Rare', 'Ultimate Rare'];
  }

  const enrichedLODT = Object.values(lodtCardsByCode).sort((a,b) => a.number.localeCompare(b.number));
  console.log(`Generated ${enrichedLODT.length} LODT cards.`);

  // 3. Combine both sets
  const allCards = [...enrichedQCCU, ...enrichedLODT];
  console.log(`Total cards: ${allCards.length}`);

  const fileContent = `export const YGO_CARDS = ${JSON.stringify(allCards, null, 2)};\n`;
  fs.writeFileSync('src/data/ygo-cards.js', fileContent);
  console.log('Successfully wrote src/data/ygo-cards.js!');
}

generateCompleteCardDatabase().catch(console.error);
