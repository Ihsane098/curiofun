# CurioFun — Plan d'intégration frontend/backend

Branche frontend : `feature/curiofun-parent-dashboard`  
Branche backend de référence : `feature/adaptive-core`  
Contrat de référence : `BACKEND/docs/FRONTEND-INTEGRATION.md` et `BACKEND/docs/API-DOCUMENTATION.md`.

## Objectif

Rendre le parcours enfant et parent entièrement fonctionnel en adaptant le frontend au contrat backend existant. Ne pas recréer dans le navigateur les règles de progression, de maîtrise, de déblocage ou de gamification.

## Ordre d'exécution

### Phase 0 — Stabiliser le socle technique (P0)
- [x] Supprimer les imports JavaScript en double dans `index.html`.
- [x] Garder une seule implémentation HTTP `apiRequest()` dans `api-client.js`; les services spécialisés l'appellent sans redéfinir la fonction.
- [x] Centraliser les erreurs HTTP (statut, code, message), gérer 401, 403, 404, 409, 422, 429, 502 et 503.
- [x] Rendre l'URL backend configurable : localhost pour le développement local, URL HTTPS configurable pour le tunnel/déploiement.
- [x] Utiliser des délais distincts : requêtes classiques courtes, génération IA plus longue; ne pas relancer automatiquement une génération IA.

### Phase 1 — Authentification, préférences et reprise du parcours (P0)
- [x] Conserver les deux rôles et leurs JWT séparés : parent et enfant.
- [x] Ne pas utiliser `PATCH /children/:id` depuis la session enfant.
- [x] Après le test de niveau, enregistrer ensemble avatar et compagnon avec `PATCH /api/learning/preferences`.
- [x] Charger `GET /api/learning/preferences` après connexion enfant et suivre `nextStep` / `profile_completed`.
- [x] Ne plus sauvegarder le compagnon comme préférence officielle uniquement dans `localStorage`.

### Phase 2 — Placement et navigation serveur (P0)
- [x] Charger les 11 questions depuis `GET /api/level-test/questions`; afficher les options textuelles sans supposer leur ordre.
- [x] Envoyer les 11 réponses avec les identifiants et le texte exact choisi.
- [x] Gérer le cas 409 (test déjà effectué) en relisant `GET /api/level-test/result`.
- [x] Ne pas coder en dur un nombre de questions si le serveur retourne déjà la liste; valider la complétude par rapport à cette liste.
- [x] Charger `GET /api/worlds`; le statut serveur est la seule source de vérité pour l'accès aux mondes.

### Phase 3 — Lessons, Exercises et Short Stories (P1)
- [x] Adapter les leçons aux champs `introduction`, `explanation`, `vocabulary`, `examples` et `summary`.
- [x] Afficher les exemples et le vocabulaire sous forme d'objets `{ en, translation }`.
- [x] Utiliser le champ `words` des histoires et afficher les traductions.
- [x] Respecter les identifiants numériques de questions et d'options retournés par le backend.
- [x] Envoyer exactement 5 réponses pour un exercice et 3 pour une histoire.
- [x] Générer une seule `attemptKey` par tentative et la conserver lors d'une reprise réseau.
- [x] Permettre de reprendre un contenu existant via `GET /api/learning/contents/:contentId`; éviter une nouvelle génération IA inutile.

### Phase 4 — Corrections, progression adaptative et Lumi (P1)
- [x] Après soumission, afficher les corrections `answers` et leurs explications.
- [x] Afficher `objectiveProgress`, `world` et `assessmentEligible` sans recalcul côté navigateur.
- [x] Utiliser `helpSuggestions` pour proposer une aide volontaire.
- [x] Appeler `POST /api/lumi/explanation` uniquement après clic de l'enfant.
- [x] Corriger le mini-exercice avec `POST /api/lumi/explanation/check`.
- [x] Utiliser `GET /api/learning/worlds/:worldId/plan` pour présenter les objectifs prioritaires.

### Phase 5 — Déblocage des mondes (P1)
- [x] Lire `canComplete` dans la progression renvoyée par le serveur.
- [x] Afficher le bouton de validation seulement si `canComplete === true`.
- [x] Appeler `POST /api/worlds/:id/complete` puis recharger `GET /api/worlds`.
- [x] Ne jamais ajouter localement un monde débloqué ni fabriquer un statut de progression.

### Phase 6 — Tableau de bord parent (P2)
- [x] Sélectionner un enfant via `GET /children` avec un JWT parent.
- [x] Appeler `GET /api/learning/children/:id/dashboard` avec le JWT parent.
- [x] Afficher progression, maîtrise par monde, résultats par compétence, forces, difficultés et sept derniers jours.
- [x] Distinguer taux de réussite et maîtrise; afficher les valeurs null comme « pas encore évalué ».

### Phase 7 — Voice AI, gamification et finitions (P2)
- [ ] Coordonner l'atelier vocal avec le responsable Voice AI; `/api/lumi/practice` traite une transcription texte et ne fournit pas STT/TTS.
- [x] Ne pas calculer localement XP, gemmes, étoiles ou récompenses; afficher uniquement les valeurs renvoyées par le backend.
- [ ] Tester les états de chargement, erreurs, sessions expirées, quotas et indisponibilités IA.
- [ ] Tester le parcours complet avec des comptes fictifs, sans vraies données d'enfants.

## Contrats à respecter
- Les 4 mondes et leurs identifiants techniques backend sont : Forêt Verte (`prairie-soleil`), Cascade Bleue (`cascade-cristal`), Sommets Étoilés (`sommets-etoiles`) et Château Soleil (`chateau-nuages`). Les IDs numériques 1 à 4 utilisés par l'interface sont uniquement des identifiants UI; les requêtes API utilisent les slugs backend.
- Le niveau Starter / Explorer / Adventurer est distinct de la difficulté Easy / Medium / Hard.
- Le catalogue rev2 contient 72 objectifs au total : 24 par niveau, répartis sur les 4 mondes. Chaque niveau comporte 6 objectifs par monde (18 par monde sur les 3 niveaux) : 5 obligatoires et 1 objectif Speaking facultatif par monde. Il y a donc 20 objectifs obligatoires et 4 Speaking facultatifs par niveau.
- Le frontend ne transmet jamais un score, un corrigé, un niveau, des XP ou une décision de déblocage.
- Les routes `/api/chat` (410) et les anciennes routes non documentées ne doivent pas être utilisées.
- Les appels IA ne sont pas relancés automatiquement après un timeout : proposer une reprise contrôlée.

## Critères de fin
- Un enfant peut se connecter, terminer ou reprendre son placement, choisir ses préférences, accéder uniquement aux mondes autorisés, suivre un cours, répondre aux exercices et histoires, voir ses corrections et reprendre sa progression.
- Le parent peut se connecter, sélectionner son enfant et consulter le tableau de bord.
- Les erreurs et sessions expirées sont compréhensibles et ne produisent pas de faux résultats.
- Le frontend reste sur sa branche; aucun changement n'est poussé sur `feature/adaptive-core`.


## Audit de compatibilité — 12 décembre 2026

Les cases cochées correspondent à une vérification du code frontend par rapport au guide `BACKEND/docs/FRONTEND-INTEGRATION.md` et à `BACKEND/docs/openapi.yaml`. Elles ne remplacent pas les tests d'intégration réels.

### Corrections appliquées dans cette branche
- Les sessions JWT parent et enfant sont conservées séparément dans le stockage de session; le tableau de bord peut restaurer la session parent après une session enfant.
- Un placement déjà terminé (HTTP 409) déclenche une relecture de `GET /api/level-test/result`.
- Le frontend n'impose plus un nombre de questions de placement codé en dur; il utilise la liste fournie par l'API.
- Les exercices vérifient la présence des cinq questions attendues; l'histoire vérifie ses trois questions.
- Les clés `attemptKey` des exercices et histoires sont conservées par contenu dans `sessionStorage` afin de permettre une reprise après erreur réseau/rechargement.
- L'URL distante par défaut du Dev Tunnel temporaire a été retirée. Le déploiement doit définir `window.CURIOFUN_API_BASE_URL` avant `config.js`.

### Points restant à traiter ou à valider
- La reconnaissance vocale et la synthèse vocale reposent sur les API du navigateur. Le backend `POST /api/lumi/practice` reçoit une transcription texte; il ne fournit pas STT/TTS. Une coordination avec le responsable Voice AI reste nécessaire.
- Les mini-jeux adaptatifs ne sont pas implémentés par un endpoint dédié dans le contrat actuel; l'écran indique qu'ils seront proposés par le contenu du monde.
- Les tests navigateur, les tests API avec des comptes fictifs et les tests complets avec MySQL ne sont pas encore exécutés.
- La sécurité du stockage des JWT dans `sessionStorage` doit être revue avant une mise en production publique.

### Vérifications techniques effectuées
- Une seule balise de chargement existe pour chacun des scripts frontend; une seule définition de `apiRequest()`.
- Vérification syntaxique réussie pour `auth.js`, `appfr.js`, `api-client.js` et `config.js`.
- Test isolé du mécanisme de conservation/restauration des sessions parent/enfant réussi.
- Aucun changement effectué sur `feature/adaptive-core`; aucune fusion automatique.
