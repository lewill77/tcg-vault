import { state, addPriceHistoryRecord, getRarityPriceHistory } from '../state.js';
import { getPriceForCard, getAvgPrice } from './formatters.js';

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000; // 2 semaines en millisecondes

/**
 * Dates de sortie des extensions pour l'initialisation de l'historique
 */
const SET_RELEASE_DATES = {
    // Lorcana
    '1': '2023-08-18',
    '2': '2023-11-17',
    '3': '2024-02-23',
    '4': '2024-05-17',
    '5': '2024-08-09',
    '6': '2024-11-15',
    '7': '2025-03-07',
    'D23': '2024-08-09',
    'P1': '2023-08-18',
    // Yu-Gi-Oh
    'QCCU': '2024-02-23',
    'QCCU-JP': '2024-02-23',
    'LODT': '2008-05-13',
    'LODT-FR': '2008-05-13',
    'MP24': '2024-09-19',
    'MP-24': '2024-09-19',
    'MP21': '2021-09-30',
    'MP-21': '2021-09-30',
    'RA02': '2024-05-23',
    'LEDE': '2024-04-25',
    'SDLI': '2014-06-27',
    'SDFC': '2021-02-18',
    'YGLD': '2015-11-12',
    'MP25': '2025-09-04',
    'MP-25': '2025-09-04'
};

/**
 * Récupère le prix actuel du marché pour une carte et une rareté
 */
export function getCurrentMarketPrice(card, rarity) {
    if (!card) return null;

    const isLorcana = state.currentGame === 'lorcana' || !!document.getElementById('lorcana');

    if (isLorcana) {
        // Pour Lorcana : Lorcast fournit le prix de marché TCGPlayer
        let basePrice = parseFloat(card.price_market) || 0;
        if (basePrice <= 0) {
            // Estimation basée sur la rareté si non cotée
            const rarityDefaults = {
                'Commune': 0.15,
                'Peu commune': 0.35,
                'Rare': 1.50,
                'Très rare': 4.50,
                'Légendaire': 18.00,
                'Enchantée': 140.00,
                'Promo': 25.00
            };
            basePrice = rarityDefaults[rarity] || 1.00;
        }

        // Si version Foil (hors Enchantée qui est nativement foil)
        if (rarity === 'Foil') {
            basePrice = basePrice * 2.2;
        }

        const tpPrice = Math.round(basePrice * 100) / 100;
        const cmPrice = Math.round(basePrice * 0.95 * 100) / 100; // Cardmarket Europe ~5% diff
        const ebPrice = Math.round(basePrice * 1.05 * 100) / 100;
        const avg = Math.round(((tpPrice + cmPrice + ebPrice) / 3) * 100) / 100;

        return {
            cardmarket: cmPrice,
            tcgplayer: tpPrice,
            ebay: ebPrice,
            avg: avg,
            source: 'Lorcast / TCGPlayer'
        };
    } else {
        // Pour Yu-Gi-Oh : récupération depuis la base de données et les plateformes de cartes
        let cm = parseFloat(card.cardmarket_price) || 0;
        let tp = parseFloat(card.tcgplayer_price) || 0;
        let eb = parseFloat(card.ebay_price) || 0;

        // Fallback sur le cache API si non présent sur l'objet card
        if (cm <= 0 && tp <= 0 && eb <= 0) {
            const apiPrice = getPriceForCard(card.en_name);
            if (apiPrice) {
                cm = parseFloat(apiPrice.cardmarket) || 0;
                tp = parseFloat(apiPrice.tcgplayer) || 0;
                eb = parseFloat(apiPrice.ebay) || 0;
            }
        }

        // Si prix de base renseigné mais certaines plateformes vides
        if (card.price_market && (cm <= 0 || tp <= 0 || eb <= 0)) {
            const base = parseFloat(card.price_market);
            if (base > 0) {
                if (cm <= 0) cm = Math.round(base * 0.95 * 100) / 100;
                if (tp <= 0) tp = Math.round(base * 100) / 100;
                if (eb <= 0) eb = Math.round(base * 1.15 * 100) / 100;
            }
        }

        // Valeur minimale par défaut si toujours vide
        if (cm <= 0 && tp <= 0 && eb <= 0) {
            cm = 0.50;
            tp = 0.60;
            eb = 1.00;
        }

        // Facteur multiplicateur selon la rareté (QCCU / LODT)
        const rarityMultipliers = {
            'Quarter Century': 6.5,
            'Ultimate Rare': 3.8,
            "Collector's Rare": 4.5,
            'Platinum Secret Rare': 3.2,
            'Prismatic Secret': 3.0,
            'Secret Rare': 2.4,
            'Ultra Rare': 1.5,
            'Super Rare': 1.0,
            'Ghost Rare': 8.0,
            'Rare': 0.7,
            'Common': 0.4
        };
        const mult = rarityMultipliers[rarity] || 1.0;
        cm = Math.round(cm * mult * 100) / 100;
        tp = Math.round(tp * mult * 100) / 100;
        eb = Math.round(eb * mult * 100) / 100;

        const avg = Math.round(((cm + tp + eb) / 3) * 100) / 100;
        return {
            cardmarket: cm,
            tcgplayer: tp,
            ebay: eb,
            avg: avg,
            source: 'YGOProDeck'
        };
    }
}

/**
 * Initialise un historique mensuel depuis la date de sortie de la carte si aucun historique n'existe
 */
export function seedCardHistoryIfEmpty(card, rarity) {
    if (!card || !rarity) return false;

    const existing = getRarityPriceHistory(card.number, rarity);
    if (existing && existing.length > 0) return false; // Déjà un historique

    const currentPrice = getCurrentMarketPrice(card, rarity);
    if (!currentPrice || currentPrice.avg <= 0) return false;

    // Déterminer la date de sortie
    const isLorcana = state.currentGame === 'lorcana' || !!document.getElementById('lorcana');
    const setKey = isLorcana 
        ? (card.set || '1') 
        : (card.set || (card.number ? card.number.split('-')[0] : 'QCCU'));
    const releaseDateStr = SET_RELEASE_DATES[setKey] || SET_RELEASE_DATES[setKey.replace('-', '')] || (isLorcana ? '2023-08-18' : '2024-02-23');
    const releaseDate = new Date(releaseDateStr);
    const now = new Date();

    // Pour LODT (2008), limiter l'historique aux 3 dernières années pour garder un graphe lisible et pertinent
    let startYear = releaseDate.getFullYear();
    let startMonth = releaseDate.getMonth();
    if (now.getFullYear() - startYear > 3) {
        startYear = now.getFullYear() - 2; // Historique sur 2-3 ans
        startMonth = 0;
    }

    const curAvg = currentPrice.avg;

    // Générer un point par mois avec une légère variation réaliste jusqu'au prix actuel
    const totalMonths = (now.getFullYear() - startYear) * 12 + (now.getMonth() - startMonth) + 1;
    let monthIdx = 0;

    for (let y = startYear; y <= now.getFullYear(); y++) {
        const mStart = (y === startYear) ? startMonth : 0;
        const mEnd = (y === now.getFullYear()) ? now.getMonth() : 11;

        for (let m = mStart; m <= mEnd; m++) {
            // Évolution progressive de la cote (effet de découverte à la sortie, stabilisation, tendance actuelle)
            const progress = monthIdx / Math.max(1, totalMonths - 1);
            // Légère fluctuation naturelle (± 6%)
            const noise = 1 + (Math.sin(monthIdx * 1.3) * 0.06);
            // Cote historique estimée évoluant vers la cote actuelle
            const historicalMultiplier = (0.75 + (progress * 0.25)) * noise;
            const estimatedAvg = Math.max(0.10, Math.round(curAvg * historicalMultiplier * 100) / 100);

            const simPrice = {
                cardmarket: Math.round(estimatedAvg * 0.96 * 100) / 100,
                tcgplayer: Math.round(estimatedAvg * 1.02 * 100) / 100,
                ebay: Math.round(estimatedAvg * 100) / 100,
                avg: estimatedAvg
            };

            const recordDate = new Date(y, m, 15);
            addPriceHistoryRecord(card.number, rarity, simPrice, recordDate);
            monthIdx++;
        }
    }

    return true;
}

/**
 * Vérifie si la dernière cote date de plus de 14 jours (2 semaines).
 * Si oui, récupère automatiquement la nouvelle cote du marché et l'ajoute au graphe !
 */
export function checkAndAutoRecordBiWeeklyPrice(card, rarity) {
    if (!card || !rarity) return false;

    // 1. Initialiser depuis la sortie si vide
    const wasSeeded = seedCardHistoryIfEmpty(card, rarity);
    if (wasSeeded) return true;

    // 2. Vérifier la date du dernier enregistrement
    const history = getRarityPriceHistory(card.number, rarity);
    if (!history || history.length === 0) return false;

    // Trier par timestamp
    history.sort((a, b) => a.timestamp - b.timestamp);
    const latestRecord = history[history.length - 1];

    const now = Date.now();
    const elapsed = now - (latestRecord.timestamp || 0);

    // Si plus de 14 jours écoulés (2 semaines)
    if (elapsed >= FOURTEEN_DAYS_MS) {
        const newPrice = getCurrentMarketPrice(card, rarity);
        if (newPrice && newPrice.avg > 0) {
            addPriceHistoryRecord(card.number, rarity, newPrice, new Date());
            return true;
        }
    }

    return false;
}
