# ☪️ Calculateur de Zakat Rétroactif

<div align="center">

![Zakat Calculator Banner](https://via.placeholder.com/800x200/0a0f1a/3b82f6?text=Zakat+Calculator)

**Un outil moderne pour calculer votre dette de Zakat cumulée avec la méthode déductive**

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Deployed-success?style=for-the-badge&logo=github)](https://yourusername.github.io/Zakat-estimation)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Made with JavaScript](https://img.shields.io/badge/Made%20with-JavaScript-yellow?style=for-the-badge&logo=javascript)](https://www.javascript.com)

[🚀 **Demo Live**](https://yourusername.github.io/Zakat-estimation) • [📖 Documentation](#utilisation) • [🤝 Contribuer](#contribution)

</div>

---

## 📋 Table des Matières

- [À Propos](#-à-propos)
- [Fonctionnalités](#-fonctionnalités)
- [Modèle Mathématique](#-modèle-mathématique)
- [Utilisation](#-utilisation)
- [Installation Locale](#-installation-locale)
- [Déploiement GitHub Pages](#-déploiement-github-pages)
- [Technologies](#-technologies)
- [Contribution](#-contribution)
- [Licence](#-licence)

---

## 🌙 À Propos

Le **Calculateur de Zakat Rétroactif** est une application web permettant de simuler et calculer la dette de Zakat cumulée sur plusieurs années. Il utilise la **méthode déductive** qui prend en compte l'évolution du capital année après année.

### Pourquoi cet outil ?

- 📊 **Visualisation claire** de l'évolution de votre capital et de votre dette
- 🔄 **Calcul automatique** de l'épargne résiduelle pour atteindre votre capital actuel
- 📱 **Interface responsive** adaptée à tous les écrans
- 🌐 **100% client-side** - aucune donnée n'est envoyée à un serveur

---

## ✨ Fonctionnalités

| Fonctionnalité | Description |
|----------------|-------------|
| 🧮 **Calcul Précis** | Algorithme de récurrence basé sur le modèle mathématique islamique |
| 📅 **Périodes Multiples** | Définissez plusieurs périodes d'épargne avec des montants différents |
| 🔧 **Mode AUTO** | Calcul automatique de l'épargne mensuelle pour une période |
| 🌙/☀️ **Calendrier** | Choix entre année lunaire (2.5%) et solaire (2.577%) |
| 📈 **Graphiques** | Visualisation de l'évolution du capital et de la dette |
| 📋 **Export** | Export CSV et intégration Google Sheets |
| 🎨 **Dark Mode** | Interface sombre élégante et professionnelle |

---

## 📐 Modèle Mathématique

Le calculateur utilise l'algorithme de récurrence suivant :

```
Bₙ = Kₙ + Eₙ     (Base imposable = Capital reporté + Flux annuel)
Zₙ = Bₙ × τ      (Zakat due = Base × Taux)
Kₙ₊₁ = Bₙ - Zₙ   (Capital reporté = Base - Zakat)
```

Où :
- **τ (tau)** = 2.5% (année lunaire) ou 2.577% (année solaire)
- **Dette totale** = Σ Zₙ (somme de toutes les Zakat annuelles)

---

## 💻 Utilisation

### 1. Configuration Globale

1. Entrez votre **Capital Actuel** (le montant total que vous possédez aujourd'hui)
2. Définissez la **période de simulation** (année de début et de fin)
3. Choisissez le **mode de calcul** :
   - 🌙 **Lunaire** : Taux de 2.5% (année de 354 jours)
   - ☀️ **Solaire** : Taux de 2.577% (année de 365 jours, corrigé)

### 2. Périodes d'Épargne

Ajoutez des périodes correspondant à vos différentes phases d'épargne :

- **Début/Fin** : Années couvertes par cette période
- **Épargne Mensuelle** : Montant épargné chaque mois
- **AUTO** : Cochez pour que le calculateur déduise automatiquement le montant

### 3. Résultats

Après simulation, vous obtiendrez :
- 📊 **KPIs** : Dette totale, capital net, ratio d'effritement
- 📈 **Graphique** : Évolution du capital brut, net et de la dette
- 📒 **Tableau détaillé** : Année par année avec tous les calculs

---

## 🛠️ Installation Locale

### Prérequis

- Un navigateur web moderne (Chrome, Firefox, Safari, Edge)
- Optionnel : Un serveur HTTP local pour le développement

### Méthode 1 : Ouverture Directe

1. Clonez le repository :
   ```bash
   git clone https://github.com/yourusername/Zakat-estimation.git
   cd Zakat-estimation
   ```

2. Ouvrez `index.html` dans votre navigateur

### Méthode 2 : Serveur Local (Recommandé)

```bash
# Avec Python 3
python -m http.server 8000

# Avec Node.js (npx)
npx serve .

# Avec PHP
php -S localhost:8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur.

---

## 🚀 Déploiement GitHub Pages

### Configuration Automatique

1. **Forkez** ce repository ou poussez votre code vers GitHub

2. Allez dans **Settings** → **Pages**

3. Sous "Source", sélectionnez :
   - **Deploy from a branch**
   - Branch : `main` (ou `master`)
   - Folder : `/ (root)`

4. Cliquez sur **Save**

5. Attendez quelques minutes, votre site sera disponible à :
   ```
   https://yourusername.github.io/Zakat-estimation
   ```

### Structure des Fichiers

```
Zakat-estimation/
├── index.html              # Page principale (point d'entrée)
├── README.md               # Ce fichier
├── static/
│   ├── css/
│   │   └── style.css       # Styles de l'application
│   └── js/
│       └── app.js          # Logique JavaScript (calculs + UI)
├── templates/              # (Legacy - version Flask)
│   └── index.html
├── app.py                  # (Legacy - backend Flask, non requis)
└── requirements.txt        # (Legacy - dépendances Python)
```

> **Note** : Les fichiers `app.py`, `templates/`, et `requirements.txt` sont conservés pour compatibilité avec la version Flask originale, mais ne sont **pas nécessaires** pour GitHub Pages.

---

## 🔧 Technologies

<div align="center">

| Frontend | Styling | Charts | Fonts |
|----------|---------|--------|-------|
| ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) | ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) | ![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=flat-square&logo=chartdotjs&logoColor=white) | ![Google Fonts](https://img.shields.io/badge/Google%20Fonts-4285F4?style=flat-square&logo=google&logoColor=white) |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | CSS Variables | | Inter, IBM Plex Mono |

</div>

---

## 🤝 Contribution

Les contributions sont les bienvenues ! Voici comment participer :

1. **Fork** le projet
2. Créez une branche pour votre fonctionnalité (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Poussez vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une **Pull Request**

### Idées d'Améliorations

- [ ] 🌍 Internationalisation (i18n) - support multi-langues
- [ ] 💾 Sauvegarde locale (localStorage)
- [ ] 📱 Application mobile (PWA)
- [ ] 🔔 Rappels de Zakat annuels
- [ ] 📊 Plus de méthodes de calcul

---

## 📄 Licence

Ce projet est sous licence MIT - voir le fichier [LICENSE](LICENSE) pour plus de détails.

---

## 🙏 Remerciements

- Merci à la communauté open source pour les outils utilisés
- Chart.js pour les graphiques interactifs
- Google Fonts pour les polices Inter et IBM Plex Mono

---

<div align="center">

**Fait avec ❤️ pour la communauté musulmane**

*« Prélevez sur leurs biens une aumône pour les purifier et les élever »* — Coran 9:103

</div>
