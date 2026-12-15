# CurioFun — Interactive English Learning Adventure

## Structure du projet
- `index.html` : structure des pages (Accueil, Mini-Jeu, Vocabulaire, Parlons) et modale de connexion.
- `css/styles.css` : thème visuel, couleurs, boutons et mise en page responsive.
- `js/config.js` : configuration générale, récompenses, rangs et banque de mots.
- `js/auth.js` : gestion du profil local (rôle Enfant / Parent, prénom, code PIN, connexion / déconnexion).
- `js/app.js` : logique du mini-jeu, filtres de vocabulaire, synthèse vocale (`speechSynthesis`), reconnaissance vocale (`SpeechRecognition`) et sauvegarde (`localStorage`).

## Lancer dans VS Code
1. Crée le dossier `curiofun` avec les sous-dossiers `css` et `js`.
2. Coller chaque fichier à son emplacement exact.
3. Ouvrir `index.html` avec l'extension **Live Server** ou directement dans un navigateur.
