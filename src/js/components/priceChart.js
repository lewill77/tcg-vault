import { state, addPriceHistoryRecord, getRarityPriceHistory, saveGraphOrientation, clearRarityPriceHistory } from '../state.js';
import { getAvgPrice } from '../utils/formatters.js';

export const MONTHS_SHORT = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
export const MONTHS_FULL = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

/**
 * Calcule un plafond rond et esthétique pour l'échelle des prix
 */
function getCleanCeiling(max) {
    if (max <= 5) return 5;
    if (max <= 10) return 10;
    if (max <= 20) return 20;
    if (max <= 30) return 30;
    if (max <= 50) return 50;
    if (max <= 75) return 75;
    if (max <= 100) return 100;
    if (max <= 150) return 150;
    if (max <= 250) return 250;
    if (max <= 500) return 500;
    if (max <= 1000) return 1000;
    return Math.ceil(max * 1.15 / 50) * 50;
}

/**
 * Génère des ticks réguliers et lisibles
 */
function getTicks(ceiling) {
    return [0, ceiling * 0.25, ceiling * 0.5, ceiling * 0.75, ceiling];
}

/**
 * Récupère les données mensuelles pour l'année sélectionnée (avec calcul de la moyenne de chaque mois)
 */
export function getMonthlyAveragesForYear(cardNumber, rarity, year) {
    let history = getRarityPriceHistory(cardNumber, rarity);

    // Auto-seed : si aucun historique n'existe pour cette carte/rareté,
    // mais qu'un prix manuel est déjà enregistré dans state.userPrices,
    // on l'insère automatiquement pour le mois en cours !
    if ((!history || history.length === 0) && state.userPrices[cardNumber] && state.userPrices[cardNumber][rarity]) {
        const p = state.userPrices[cardNumber][rarity];
        const cm = parseFloat(p.cardmarket) || 0;
        const tp = parseFloat(p.tcgplayer) || 0;
        const eb = parseFloat(p.ebay) || 0;
        const avg = getAvgPrice({ cardmarket: cm, tcgplayer: tp, ebay: eb });
        if (avg && avg > 0) {
            addPriceHistoryRecord(cardNumber, rarity, { cardmarket: cm, tcgplayer: tp, ebay: eb, avg: avg });
            history = getRarityPriceHistory(cardNumber, rarity);
        }
    }

    const monthlyData = [];
    for (let m = 0; m < 12; m++) {
        const monthEntries = history.filter(e => e.year === year && e.month === m);
        if (monthEntries.length > 0) {
            const sum = monthEntries.reduce((acc, cur) => acc + (parseFloat(cur.avg) || 0), 0);
            const avg = sum / monthEntries.length;
            monthlyData.push({
                month: m,
                avg: avg,
                count: monthEntries.length,
                entries: monthEntries
            });
        } else {
            monthlyData.push({
                month: m,
                avg: null,
                count: 0,
                entries: []
            });
        }
    }

    return monthlyData;
}

/**
 * Rendu principal du graphe des prix
 */
export function renderPriceHistoryGraph() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    const container = document.getElementById('price-graph-container');
    const rarityTag = document.getElementById('modal-history-rarity');
    const yearDisplay = document.getElementById('graph-current-year');
    const orientationLabel = document.getElementById('graph-orientation-label');

    if (!container) return;

    if (!card || !rarity) {
        container.innerHTML = '<div class="chart-empty-state">Sélectionnez une carte et une rareté</div>';
        return;
    }

    if (rarityTag) rarityTag.textContent = rarity;
    if (yearDisplay) yearDisplay.textContent = state.graphYear;

    const isHorizontal = state.graphOrientation === 'horizontal';
    if (orientationLabel) {
        orientationLabel.textContent = isHorizontal ? '⇄ X: Prix / Y: Mois' : '⇄ X: Mois / Y: Prix';
    }

    const monthlyData = getMonthlyAveragesForYear(card.number, rarity, state.graphYear);
    const activePoints = monthlyData.filter(d => d.avg !== null);

    // Calcul des statistiques globales pour l'année
    let yearAvg = null;
    let minPrice = null;
    let maxPrice = null;
    let totalRecords = 0;

    if (activePoints.length > 0) {
        let totalSum = 0;
        activePoints.forEach(p => {
            p.entries.forEach(e => {
                totalSum += e.avg;
                totalRecords++;
                if (minPrice === null || e.avg < minPrice) minPrice = e.avg;
                if (maxPrice === null || e.avg > maxPrice) maxPrice = e.avg;
            });
        });
        yearAvg = totalRecords > 0 ? totalSum / totalRecords : null;
    }

    const peakPrice = maxPrice || 10;
    const ceiling = getCleanCeiling(peakPrice);
    const ticks = getTicks(ceiling);

    let svgHtml = '';
    if (isHorizontal) {
        svgHtml = renderHorizontalSvg(monthlyData, activePoints, ceiling, ticks);
    } else {
        svgHtml = renderVerticalSvg(monthlyData, activePoints, ceiling, ticks);
    }

    // Barre récapitulative épurée sous le graphique
    let statsBarHtml = '';
    if (activePoints.length > 0) {
        statsBarHtml = `
            <div class="chart-stats-bar">
                <div class="chart-stat-chip">
                    <span class="chip-label">Moyenne annuelle</span>
                    <strong class="chip-value">${yearAvg ? yearAvg.toFixed(2) + ' €' : '—'}</strong>
                </div>
                <div class="chart-stat-chip">
                    <span class="chip-label">Fourchette Min / Max</span>
                    <strong class="chip-value">${minPrice !== null ? minPrice.toFixed(2) + ' €' : '—'} à ${maxPrice !== null ? maxPrice.toFixed(2) + ' €' : '—'}</strong>
                </div>
                <div class="chart-stat-chip">
                    <span class="chip-label">Relevés enregistrés</span>
                    <strong class="chip-value">${totalRecords} (${activePoints.length} mois)</strong>
                </div>
            </div>
        `;
    } else {
        statsBarHtml = `
            <div class="chart-stats-bar is-empty">
                <span class="chart-empty-hint">Aucun relevé en ${state.graphYear} pour ${rarity}. Enregistrez vos prix ci-dessus pour alimenter le graphique.</span>
            </div>
        `;
    }

    container.innerHTML = `
        <div class="chart-svg-wrapper">
            ${svgHtml}
            <div id="chart-tooltip" class="chart-tooltip" style="display:none;"></div>
        </div>
        ${statsBarHtml}
    `;

    attachChartInteractivity();
}

/**
 * Vue Horizontale : X = Prix, Y = Mois de l'année (Vue demandée par l'utilisateur)
 */
function renderHorizontalSvg(monthlyData, activePoints, ceiling, ticks) {
    const w = 460;
    const h = 268;
    const mLeft = 44;
    const mRight = 56;
    const mTop = 16;
    const mBottom = 26;
    const plotW = w - mLeft - mRight;
    const plotH = h - mTop - mBottom;

    // 12 lignes horizontales (une par mois)
    const monthLines = [];
    const pointsCoords = [];

    for (let m = 0; m < 12; m++) {
        const y = mTop + (m * (plotH / 11));
        const data = monthlyData[m];
        const hasData = data.avg !== null;

        // Ligne de repère du mois
        monthLines.push(`
            <line x1="${mLeft}" y1="${y}" x2="${mLeft + plotW}" y2="${y}" 
                  class="chart-grid-line ${hasData ? 'has-data' : ''}" />
            <text x="${mLeft - 8}" y="${y + 3.5}" 
                  text-anchor="end" 
                  class="chart-month-axis ${hasData ? 'active-month' : ''}">${MONTHS_SHORT[m]}</text>
        `);

        if (hasData) {
            const ratio = Math.min(Math.max(data.avg / ceiling, 0), 1);
            const x = mLeft + (ratio * plotW);
            pointsCoords.push({ x, y, month: m, avg: data.avg, count: data.count, entries: data.entries });
        }
    }

    // Ticks verticaux (axe X = prix)
    const tickLines = [];
    ticks.forEach(t => {
        const ratio = t / ceiling;
        const x = mLeft + (ratio * plotW);
        tickLines.push(`
            <line x1="${x}" y1="${mTop}" x2="${x}" y2="${mTop + plotH}" class="chart-grid-tick-v" />
            <text x="${x}" y="${mTop + plotH + 16}" text-anchor="middle" class="chart-price-axis">${t} €</text>
        `);
    });

    // Courbe reliant les points chronologiques
    let pathD = '';
    let areaD = '';
    if (pointsCoords.length > 1) {
        pathD = `M ${pointsCoords[0].x} ${pointsCoords[0].y}`;
        pointsCoords.slice(1).forEach(pt => {
            pathD += ` L ${pt.x} ${pt.y}`;
        });

        // Polygone sous la courbe vers l'axe Y
        areaD = `${pathD} L ${mLeft} ${pointsCoords[pointsCoords.length - 1].y} L ${mLeft} ${pointsCoords[0].y} Z`;
    }

    // Rendu des points et étiquettes
    const pointsHtml = pointsCoords.map(pt => `
        <g class="chart-point-group" 
           data-month="${pt.month}" 
           data-avg="${pt.avg.toFixed(2)}" 
           data-count="${pt.count}" 
           data-x="${pt.x}" 
           data-y="${pt.y}">
            <circle cx="${pt.x}" cy="${pt.y}" r="6" class="chart-point-glow" />
            <circle cx="${pt.x}" cy="${pt.y}" r="4" class="chart-point-dot" />
            <text x="${pt.x + 8}" y="${pt.y + 3.5}" class="chart-point-price-tag">${pt.avg.toFixed(2)} €</text>
        </g>
    `).join('');

    return `
        <svg viewBox="0 0 ${w} ${h}" class="chart-svg" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="chartHGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#0a0a0a" stop-opacity="0.08" />
                    <stop offset="100%" stop-color="#0a0a0a" stop-opacity="0.01" />
                </linearGradient>
            </defs>
            <!-- Grille verticale des prix -->
            <g class="chart-ticks-group">${tickLines.join('')}</g>
            <!-- Grille horizontale des mois -->
            <g class="chart-months-group">${monthLines.join('')}</g>
            <!-- Axe Y vertical (origine des prix) -->
            <line x1="${mLeft}" y1="${mTop}" x2="${mLeft}" y2="${mTop + plotH}" class="chart-axis-base" />
            <!-- Axe X horizontal (bas) -->
            <line x1="${mLeft}" y1="${mTop + plotH}" x2="${mLeft + plotW}" y2="${mTop + plotH}" class="chart-axis-base" />
            <!-- Titre des axes -->
            <text x="${mLeft + plotW + 12}" y="${mTop + plotH + 16}" text-anchor="start" class="chart-axis-title">Prix (X) →</text>
            <text x="${mLeft - 8}" y="${mTop - 6}" text-anchor="end" class="chart-axis-title">Mois (Y)</text>
            <!-- Remplissage et ligne -->
            ${areaD ? `<path d="${areaD}" fill="url(#chartHGrad)" />` : ''}
            ${pathD ? `<path d="${pathD}" class="chart-line-h" />` : ''}
            <!-- Points actifs -->
            ${pointsHtml}
        </svg>
    `;
}

/**
 * Vue Verticale : X = Mois, Y = Prix (Vue cartésienne alternative)
 */
function renderVerticalSvg(monthlyData, activePoints, ceiling, ticks) {
    const w = 460;
    const h = 210;
    const mLeft = 44;
    const mRight = 20;
    const mTop = 18;
    const mBottom = 28;
    const plotW = w - mLeft - mRight;
    const plotH = h - mTop - mBottom;

    // Ticks horizontaux (axe Y = prix)
    const tickLines = [];
    ticks.forEach(t => {
        const ratio = t / ceiling;
        const y = mTop + plotH - (ratio * plotH);
        tickLines.push(`
            <line x1="${mLeft}" y1="${y}" x2="${mLeft + plotW}" y2="${y}" class="chart-grid-line" />
            <text x="${mLeft - 8}" y="${y + 3.5}" text-anchor="end" class="chart-price-axis">${t} €</text>
        `);
    });

    // 12 colonnes verticales (mois)
    const monthCols = [];
    const pointsCoords = [];

    for (let m = 0; m < 12; m++) {
        const x = mLeft + (m * (plotW / 11));
        const data = monthlyData[m];
        const hasData = data.avg !== null;

        monthCols.push(`
            <line x1="${x}" y1="${mTop}" x2="${x}" y2="${mTop + plotH}" class="chart-grid-tick-v ${hasData ? 'has-data' : ''}" />
            <text x="${x}" y="${mTop + plotH + 16}" text-anchor="middle" class="chart-month-axis ${hasData ? 'active-month' : ''}">${MONTHS_SHORT[m]}</text>
        `);

        if (hasData) {
            const ratio = Math.min(Math.max(data.avg / ceiling, 0), 1);
            const y = mTop + plotH - (ratio * plotH);
            pointsCoords.push({ x, y, month: m, avg: data.avg, count: data.count, entries: data.entries });
        }
    }

    let pathD = '';
    let areaD = '';
    if (pointsCoords.length > 1) {
        pathD = `M ${pointsCoords[0].x} ${pointsCoords[0].y}`;
        pointsCoords.slice(1).forEach(pt => {
            pathD += ` L ${pt.x} ${pt.y}`;
        });
        areaD = `${pathD} L ${pointsCoords[pointsCoords.length - 1].x} ${mTop + plotH} L ${pointsCoords[0].x} ${mTop + plotH} Z`;
    }

    const pointsHtml = pointsCoords.map(pt => `
        <g class="chart-point-group" 
           data-month="${pt.month}" 
           data-avg="${pt.avg.toFixed(2)}" 
           data-count="${pt.count}" 
           data-x="${pt.x}" 
           data-y="${pt.y}">
            <circle cx="${pt.x}" cy="${pt.y}" r="6" class="chart-point-glow" />
            <circle cx="${pt.x}" cy="${pt.y}" r="4" class="chart-point-dot" />
            <text x="${pt.x}" y="${pt.y - 8}" text-anchor="middle" class="chart-point-price-tag">${pt.avg.toFixed(2)} €</text>
        </g>
    `).join('');

    return `
        <svg viewBox="0 0 ${w} ${h}" class="chart-svg" preserveAspectRatio="xMidYMid meet">
            <defs>
                <linearGradient id="chartVGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#0a0a0a" stop-opacity="0.08" />
                    <stop offset="100%" stop-color="#0a0a0a" stop-opacity="0.01" />
                </linearGradient>
            </defs>
            <g class="chart-ticks-group">${tickLines.join('')}</g>
            <g class="chart-months-group">${monthCols.join('')}</g>
            <line x1="${mLeft}" y1="${mTop}" x2="${mLeft}" y2="${mTop + plotH}" class="chart-axis-base" />
            <line x1="${mLeft}" y1="${mTop + plotH}" x2="${mLeft + plotW}" y2="${mTop + plotH}" class="chart-axis-base" />
            <text x="${mLeft + plotW - 4}" y="${mTop + plotH + 26}" text-anchor="end" class="chart-axis-title">Mois (X) →</text>
            <text x="${mLeft - 8}" y="${mTop - 6}" text-anchor="end" class="chart-axis-title">Prix (Y)</text>
            ${areaD ? `<path d="${areaD}" fill="url(#chartVGrad)" />` : ''}
            ${pathD ? `<path d="${pathD}" class="chart-line-h" />` : ''}
            ${pointsHtml}
        </svg>
    `;
}

/**
 * Interactivité du tooltip et hover des points
 */
function attachChartInteractivity() {
    const tooltip = document.getElementById('chart-tooltip');
    if (!tooltip) return;

    const points = document.querySelectorAll('.chart-point-group');
    points.forEach(p => {
        p.addEventListener('mouseenter', e => {
            const m = parseInt(p.getAttribute('data-month'), 10);
            const avg = p.getAttribute('data-avg');
            const count = p.getAttribute('data-count');
            const x = parseFloat(p.getAttribute('data-x'));
            const y = parseFloat(p.getAttribute('data-y'));

            tooltip.innerHTML = `
                <div class="tooltip-header">${MONTHS_FULL[m]} ${state.graphYear}</div>
                <div class="tooltip-price">${avg} € <span class="tooltip-sub">moy.</span></div>
                <div class="tooltip-records">${count} saisie(s) enregistrée(s)</div>
            `;
            tooltip.style.display = 'block';

            // Positionnement relatif dans le conteneur SVG
            const wrapper = p.closest('.chart-svg-wrapper');
            if (wrapper) {
                const rect = wrapper.getBoundingClientRect();
                const svg = wrapper.querySelector('svg');
                const svgRect = svg.getBoundingClientRect();
                const scaleX = svgRect.width / 460;
                const scaleY = svgRect.height / (state.graphOrientation === 'horizontal' ? 268 : 210);

                const clientX = svgRect.left - rect.left + (x * scaleX);
                const clientY = svgRect.top - rect.top + (y * scaleY);

                tooltip.style.left = `${clientX}px`;
                tooltip.style.top = `${clientY - 12}px`;
            }
        });

        p.addEventListener('mouseleave', () => {
            tooltip.style.display = 'none';
        });
    });
}

/**
 * Basculer l'orientation du graphique (Horizontal <-> Vertical)
 */
export function toggleGraphOrientation() {
    const next = state.graphOrientation === 'horizontal' ? 'vertical' : 'horizontal';
    saveGraphOrientation(next);
    renderPriceHistoryGraph();
}

/**
 * Changer l'année affichée sur le graphique (ex: 2025 <-> 2026)
 */
export function changeGraphYear(delta) {
    state.graphYear = (state.graphYear || new Date().getFullYear()) + delta;
    renderPriceHistoryGraph();
}

/**
 * Afficher/Masquer le petit formulaire d'ajout daté
 */
export function toggleAddHistoryForm() {
    const form = document.getElementById('history-add-form');
    if (form) {
        const isHidden = form.style.display === 'none';
        form.style.display = isHidden ? 'block' : 'none';
    }
}

/**
 * Enregistrer un point d'historique manuel pour un mois spécifique
 */
export function submitManualHistoryEntry() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    const monthSelect = document.getElementById('input-history-month');
    const priceInput = document.getElementById('input-history-price');

    const month = parseInt(monthSelect.value, 10);
    const price = parseFloat(priceInput.value);

    if (isNaN(price) || price <= 0) {
        alert('Veuillez renseigner un prix valide supérieur à 0.');
        return;
    }

    const year = state.graphYear || new Date().getFullYear();
    const customDate = new Date(year, month, 15);

    addPriceHistoryRecord(card.number, rarity, {
        cardmarket: price,
        tcgplayer: price,
        ebay: price,
        avg: price
    }, customDate);

    priceInput.value = '';
    renderPriceHistoryGraph();

    // Notification toast
    const toast = document.getElementById('save-price-toast');
    if (toast) {
        toast.textContent = `✓ Relevé ajouté pour ${MONTHS_FULL[month]} ${year} !`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }
}

/**
 * Réinitialiser l'historique complet pour la rareté courante
 */
export function clearCurrentRarityHistory() {
    const card = state.currentCard;
    const rarity = state.selectedRarity;
    if (!card || !rarity) return;

    if (confirm(`Voulez-vous vraiment effacer tout l'historique des prix pour ${rarity} ?`)) {
        clearRarityPriceHistory(card.number, rarity);
        renderPriceHistoryGraph();
    }
}
