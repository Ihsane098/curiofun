# CurioFun · Les mini-jeux

Pour essayer les quatre jeux, ouvre **CurioFun-Jeux.html** dans un navigateur récent. Ce fichier autonome contient le moteur, les illustrations et les polices. Il fonctionne hors ligne, sans compte ni microphone. Maya est le profil fictif de la démo.

## Essayer le nouveau jeu

Choisis **Forêt Verte**, **Starter** et **Trouve l’image**. Un mot anglais apparaît au-dessus de trois dessins. Pour « Rabbit », touche le lapin. Après une erreur, essaie encore. Après une bonne réponse, lis la traduction puis touche **Suivant**. Le dernier défi donne accès au résultat. Utilise le bouton de son pour couper les petits effets.

| Jeu | Action de l’enfant | Durée d’une partie |
| --- | --- | --- |
| Paires magiques | Retourner deux cartes pour retrouver un mot anglais et son équivalent français | 3 paires en Starter, 4 ensuite |
| Mot mystère | Compléter une phrase parmi trois propositions | 5 défis |
| Phrase enchantée | Toucher les mots dans le bon ordre puis vérifier. Toucher un mot déjà posé pour le retirer | 5 défis |
| Trouve l’image | Choisir le dessin qui correspond au texte | 5 défis |

Les quatre mondes proposent ces quatre jeux aux niveaux Starter (A1), Explorer (A1+) et Adventurer (A2). La Forêt Verte travaille les animaux et la nature, la Cascade Bleue la météo et les vêtements, les Sommets Étoilés les émotions et les échanges, le Château Soleil les révisions. Pour les images, les mots deviennent des phrases, puis des descriptions en contexte.

## Intégrer le code à English Quest

Le dossier **english-quest/** contient la copie complète du code avec les jeux intégrés. Le fichier **CurioFun-Jeux.patch** permet de reporter uniquement les modifications sur une copie Git. La version de départ du dépôt Ihsane098/english-quest est `ac9d0d882a66fcd702b299b9389c96041cdacffe`.

Si tu utilises ton propre dépôt, place le fichier patch à côté du dossier du dépôt. Depuis sa racine, vérifie les changements locaux et la compatibilité du patch dans une nouvelle branche.

```bash
git status --short
git switch -c feature/curiofun-jeux
git apply --check ../CurioFun-Jeux.patch
```

Si la vérification réussit, applique le patch et examine le résultat. Si la branche a changé et que le contrôle échoue, compare les cinq fichiers communs avec la copie fournie avant la fusion. Les cinq fichiers concernés sont `index.html`, `appfr.js`, `config.js`, `BACKEND/server.js` et `BACKEND/package.json`. Les autres fichiers du patch sont nouveaux.

```bash
git apply ../CurioFun-Jeux.patch
git status --short
git diff --check
```

Avec la copie complète **english-quest/**, les modifications sont déjà présentes. Depuis sa racine, Node.js 22 ou plus récent permet de reconstruire la démo et de lancer les tests.

```bash
node build-games-demo.cjs demo-games
cd BACKEND
npm ci
npm test
```

Le fichier produit est `demo-games/CurioFun-Jeux.html`. Cette démo embarque volontairement les solutions. Garde-la séparée de la page connectée.

## Vérifier la version connectée en local

1. Utilise la configuration de développement habituelle du backend avec un JWT de test et une base MySQL de test contenant le catalogue 006. Les jeux n’ajoutent aucune migration ni dépendance. Conserve les secrets côté serveur.
2. Vérifie que `CORS_ALLOWED_ORIGINS` comprend `http://127.0.0.1:5173` et démarre le backend depuis `BACKEND` avec `npm start` sur le port 3000.
3. Dans un autre terminal à la racine, exécute `node serve-games-local.cjs` et ouvre `http://127.0.0.1:5173`. Ce serveur limite les fichiers accessibles au frontend et remplace en mémoire l’adresse Railway par celle de l’API locale. Le reste du site utilise ses ressources habituelles en ligne.
4. Choisis un compte enfant de test ayant terminé le placement, puis **Jeux** ou **Mondes → un monde accessible → Mini-games**. Vérifie le niveau, le verrouillage, un essai incorrect, une partie complète et le retour **Missions**.
5. Pour une mise en ligne ultérieure, livre l’API avant le frontend. Vérifie que l’adresse Railway dans `index.html` correspond au backend visé. Aucun déploiement n’est effectué par ces commandes.

## Fonctionnement et limites

- L’interface est isolée dans `games.js` et `games.css`. Les ressources locales sont dans `assets/games/`. L’activité orale distincte de Lumi reste disponible hors des mini-jeux.
- Les mots, phrases et images se modifient dans `BACKEND/data/games-words.json` et `BACKEND/data/games-pictures.js`. Dans les textes à trous, la première proposition est la solution avant mélange. Le moteur accepte dans n’importe quel ordre les jetons identiques. Pour chaque traduction, il attend la phrase de référence du catalogue.
- Avec un jeton enfant, `POST /api/games/start` reçoit `{"worldId":"prairie-soleil","game":"picture"}`. Le serveur vérifie le monde et le catalogue du niveau. Les identifiants de jeu sont `pairs`, `mystery`, `sentence` et `picture`.
- `POST /api/games/answer` reçoit le `sessionId`, le numéro d’étape `step` courant et `answer`. Ce dernier contient un identifiant de choix ou un tableau ordonné d’identifiants. Le serveur corrige et renvoie la progression. Les réponses en double ou hors session sont refusées.
- Une partie reste disponible 30 minutes au maximum, avec quatre parties actives par enfant. Elle réside en mémoire dans un processus Node. Un redémarrage interrompt les parties. Plusieurs instances nécessiteraient un stockage partagé ou une affinité de session.
- Les étoiles des jeux restent distinctes de la maîtrise, des XP et des notes. La démo conserve les records dans le stockage local si disponible. La version connectée les conserve dans l’onglet, par enfant et par niveau. Le chargement des mondes conserve l’initialisation normale du parcours du site.
- La correction fonctionne sans appel à Groq. Les contrôles ont utilisé des profils simulés. La base MySQL et le déploiement Railway réels restent à vérifier dans l’environnement de l’équipe.
