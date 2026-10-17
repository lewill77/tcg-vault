# ⚡ TCG Vault

> **Gestionnaire de collection moderne et immersif pour cartes à collectionner (Yu-Gi-Oh!, Disney Lorcana & Pokémon).**

![TCG Vault](src/assets/logos/tcg-vault-full.png)

---

## 🌟 Fonctionnalités Clés

### 🃏 Multi-TCG & Extensions Officielles
- **Yu-Gi-Oh! TCG & OCG** :
  - *Quarter Century Chronicle side:UNITY* (`QCCU-JP`)
  - *Light of Destruction* (`LODT`)
  - *25th Anniversary Tin: Dueling Mirrors* (`MP-24`)
  - *2021 Tin of Ancient Battles* (`MP-21`)
  - *25th Anniversary Rarity Collection II* (`RA02`)
  - *Legacy of Destruction* (`LEDE`)
  - *Structure Deck: Realm of Light* (`SDLI`)
  - *Structure Deck: Freezing Chains* (`SDFC`)
  - *Yugi's Legendary Decks* (`YGLD`)
  - *2025 Mega-Tin* (`MP-25`)
- **Disney Lorcana** :
  - Chapitres 1 à 7 (*Premier Chapitre*, *L'Ascension des Floodborn*, *Les Terres d'Encres*, *Le Retour d'Ursula*, *Ciel Scintillant*, *La Mer Azurite*, etc.)
  - Cartes Promo & Édition Exclusive D23.
- **Pokémon TCG** : Base prête pour l'intégration de collections Pokémon.

---

### ✨ Raretés Interactives & Shaders Holographiques
- Effets holographiques en temps réel (*Foil Shaders CSS*) fidèles aux raretés physiques :
  - **Super Rare** : Dégradé irisé prismatique.
  - **Ultra Rare** : Reflets dorés et auras lumineuses.
  - **Secret Rare** : Tramage laser croisé dynamique.
  - **Ultimate Rare** : Relief 3D texturé et reflets bronze.
  - **Quarter Century (25th)** : Paillettes étoilées et watermark officiel *25th Quarter Century*.
  - **Ghost Rare** : Effet 3D spectral argenté translucide.
  - **Lorcana Enchantée & Cold Foil** : Miroitement magique et motifs enchantés.

---

### 📦 Suivi d'Inventaire & Compteur d'Unités
- **Compteur précis par rareté** : Gestion exacte du nombre d'exemplaires possédés pour chaque finition d'une carte (boutons `−` / `+` et saisie libre).
- **Navigation fluide sans quitter la modale** :
  - Flèches flottantes sur écran large et contrôles d'en-tête de modale.
  - Raccourcis clavier réactifs (`←` carte précédente, `→` carte suivante, `Échap` fermeture).
- **Indicateurs visuels instantanés** :
  - Badges `✓ Possédée` sur la grille et directement sur l'illustration dans la modale.
  - Pastilles de rareté colorées avec décompte d'unités (`✓ ×1`, `✓ ×3`).
  - Barre de statistiques d'avancement par rareté et par extension.

---

### 📈 Cotes du Marché & Historique des Prix
- **Synchronisation automatique** des prix réels avec les API de référence :
  - **CardMarket**, **TCGPlayer**, **eBay**.
  - Intégration directe des métadonnées **YGOProDeck** et **Lorcast**.
- **Graphiques d'évolution interactifs (SVG)** :
  - Visualisation des tendances de prix par rareté.
  - Sélecteur d'année et bascule d'orientation (mode horizontal ou vertical).
  - Ajout et enregistrement manuel de points d'historique de cotes.
- **Calcul en temps réel de la valeur totale** estimée de la collection.

---

### 🎨 Bannières Thématiques & Personnalisation
- Bannières haute définition avec logos officiels et compositions panoramiques sans coupure (notamment pour *SDLI Realm of Light*).
- Sélecteur d'extension ergonomique affichant les acronymes (`QCCU`, `LODT`, `SDLI`, etc.) avec titres d'extensions complets sur les bannières.
- Possibilité d'assigner une photo personnalisée par carte et par rareté.

---

## 🛠️ Stack Technique

- **Frontend** : HTML5, CSS3 moderne (CSS Grid, Variables, Shaders visuels), JavaScript ES6+ (Modules natifs).
- **Bundler & Dev Server** : [Vite](https://vitejs.dev/) v5 pour un rechargement à chaud ultra rapide.
- **Traitement d'Image** : [Sharp](https://sharp.pixelplumbing.com/) pour la génération haute définition et le rééchantillonnage Lanczos3 des bannières.
- **Stockage Client** : `LocalStorage` avec synchronisation et persistance des quantités, possessions et historiques de prix.

---

## 🚀 Démarrage Rapide

### Prérequis
- [Node.js](https://nodejs.org/) (version 18 ou supérieure recommandée)
- [npm](https://www.npmjs.com/)

### Installation
```bash
# Cloner le dépôt
git clone https://github.com/lewill77/tcg-vault.git
cd tcg-vault

# Installer les dépendances
npm install
```

### Lancement en mode développement
```bash
npm run dev
```
L'application sera accessible localement sur [http://localhost:5173](http://localhost:5173).

### Compilation pour la production
```bash
npm run build
```
Les fichiers compilés et optimisés seront générés dans le dossier `dist/`.

### Régénération des bannières officielles
```bash
node build-ygo-banners.cjs
```

---

## 📁 Structure du Projet

```
tcg-vault/
├── index.html                   # Page d'accueil / Hub multi-TCG
├── yugioh.html                  # Interface de collection Yu-Gi-Oh!
├── lorcana.html                 # Interface de collection Disney Lorcana
├── pokemon.html                 # Interface de collection Pokémon
├── package.json                 # Configuration des dépendances et scripts npm
├── vite.config.js               # Configuration du bundler Vite multi-pages
├── build-ygo-banners.cjs        # Script Sharp de composition des bannières officielles
├── sync-prices.cjs              # Script de synchronisation des cotes de marché
├── src/
│   ├── assets/                  # Bannières, icônes et illustrations
│   │   └── logos/               # Logos officiels des extensions
│   ├── css/
│   │   ├── reset.css            # Normalisation CSS
│   │   ├── variables.css        # Palette et variables de design
│   │   ├── layout.css           # Structure de mise en page globale
│   │   ├── components/
│   │   │   ├── card.css         # Grille et cartes individuelles
│   │   │   └── modal.css        # Modale détaillée, shaders foil et contrôles
│   │   └── pages/
│   │       ├── home.css         # Styles de l'accueil
│   │       ├── yugioh.css       # Bannières et thèmes Yu-Gi-Oh!
│   │       └── lorcana.css      # Bannières et thèmes Lorcana
│   ├── data/
│   │   ├── sets.js              # Métadonnées des extensions
│   │   ├── ygo-cards.js         # Base de données Yu-Gi-Oh!
│   │   └── lorcana-cards.js     # Base de données Lorcana
│   └── js/
│       ├── main.js              # Point d'entrée principal
│       ├── state.js             # Gestion d'état et persistance LocalStorage
│       ├── api.js               # Appels API et récupération des prix
│       ├── components/
│       │   ├── cardGrid.js      # Rendu réactif de la grille de cartes
│       │   ├── modal.js         # Gestion de la modale, des raretés et quantités
│       │   ├── filters.js       # Filtres de recherche, tri et possession
│       │   └── priceChart.js    # Graphique SVG d'historique de cotes
│       └── utils/
│           ├── formatters.js    # Utilitaires de prix, images et classes
│           └── priceSync.js     # Logique de synchronisation bimensuelle
└── README.md                    # Documentation du projet
```

---

## 👤 Auteur

**Corentin Guihaire** ([@lewill77](https://github.com/lewill77))  
- Email : `corentin.guihaire@gmail.com`

---

## 📄 Licence

Ce projet est sous licence MIT - voir le fichier [LICENSE](LICENSE) pour plus de détails.
