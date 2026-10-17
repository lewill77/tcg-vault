const fs = require('fs');
const path = require('path');

const rarityMap = {
  'Common': 'Commune',
  'Uncommon': 'Peu commune',
  'Rare': 'Rare',
  'Super_rare': 'Très rare',
  'Legendary': 'Légendaire',
  'Enchanted': 'Enchantée'
};

const inkFrMap = {
  'Amber': 'Ambre',
  'Amethyst': 'Améthyste',
  'Emerald': 'Émeraude',
  'Ruby': 'Rubis',
  'Sapphire': 'Saphir',
  'Steel': 'Acier'
};

const sets = ['1', '2', '3', '4', '5', '6', '7', 'D23', 'P1'];

async function generateLorcanaDatabase() {
  console.log('Fetching all Lorcana sets from Lorcast API...');
  const allCards = [];

  for (const setCode of sets) {
    try {
      console.log(`Fetching set ${setCode}...`);
      const resp = await fetch(`https://api.lorcast.com/v0/sets/${setCode}/cards`);
      if (!resp.ok) {
        console.error(`Error fetching set ${setCode}: status ${resp.status}`);
        continue;
      }
      const list = await resp.json();
      console.log(`Set ${setCode} fetched: ${list.length} cards.`);

      list.forEach(c => {
        const frRarity = rarityMap[c.rarity] || c.rarity;
        const numStr = String(c.collector_number).padStart(3, '0');
        const maxNum = (c.set.code === 'D23' ? '016' : (c.set.code === 'P1' ? '041' : '204'));
        const cardNum = `${numStr}/${maxNum} · ${c.set.code}`;
        const inkFr = inkFrMap[c.ink] || c.ink || '';
        const typeStr = Array.isArray(c.type) ? c.type.join(' · ') : (c.type || '');
        const subtitle = (c.version ? c.version + ' · ' : '') + inkFr + (typeStr ? ' · ' + typeStr : '');

        let availRarities = [frRarity, 'Foil'];
        if (frRarity === 'Enchantée') {
          availRarities = ['Enchantée'];
        }

        allCards.push({
          id: c.id,
          number: cardNum,
          set: c.set.code,
          collector_number: parseInt(c.collector_number, 10) || 0,
          en_name: c.name + (c.version ? ' - ' + c.version : ''),
          ja_name: subtitle,
          name: c.name,
          version: c.version || '',
          ink: c.ink || '',
          type: typeStr,
          rarity: frRarity,
          available_rarities: availRarities,
          image: c.image_uris?.digital?.small || c.image_uris?.digital?.normal || '',
          image_large: c.image_uris?.digital?.large || c.image_uris?.digital?.normal || '',
          price_market: c.prices?.usd || c.prices?.usd_foil || null,
          tcgplayer_id: c.tcgplayer_id || null,
          owned_rarities: []
        });
      });
    } catch (e) {
      console.error(`Failed to process set ${setCode}:`, e);
    }
  }

  console.log(`Total Lorcana cards generated: ${allCards.length}`);

  const targetFile = path.resolve(__dirname, 'src/data/lorcana-cards.js');
  const fileContent = `// Disney Lorcana Card Database\n// Generated from Lorcast API\nexport const LORCANA_CARDS = ${JSON.stringify(allCards, null, 2)};\n`;

  fs.writeFileSync(targetFile, fileContent, 'utf8');
  console.log(`Saved Lorcana card database to ${targetFile} (${(fileContent.length / 1024).toFixed(1)} KB)`);
}

generateLorcanaDatabase();
