# CurioFun — Plan d'intégration frontend/backend

Branche frontend : `feature/curiofun-frontend-adaptation`  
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
- [ ] Conserver les deux rôles et leurs JWT séparés : parent et enfant.
- [x] Ne pas utiliser `PATCH /children/:id` depuis la session enfant.
- [x] Après le test de niveau, enregistrer ensemble avatar et compagnon avec `PATCH /api/learning/preferences`.
- [x] Charger `GET /api/learning/preferences` après connexion enfant et suivre `nextStep` / `profile_completed`.
- [x] Ne plus sauvegarder le compagnon comme préférence officielle uniquement dans `localStorage`.

### Phase 2 — Placement et navigation serveur (P0)
- [ ] Charger les 11 questions depuis `GET /api/level-test/questions`; afficher les options textuelles sans supposer leur ordre.
- [ ] Envoyer les 11 réponses avec les identifiants et le texte exact choisi.
- [ ] Gérer le cas 409 (test déjà effectué) en relisant `GET /api/level-test/result`.
- [ ] Ne pas coder en dur un nombre de questions si le serveur retourne déjà la liste; valider la complétude par rapport à cette liste.
- [ ] Charger `GET /api/worlds`; le statut serveur est la seule source de vérité pour l'accès aux mondes.

### Phase 3 — Lessons, Exercises et Short Stories (P1)
- [x] Adapter les leçons aux champs `introduction`, `explanation`, `vocabulary`, `examples` et `summary`.
- [x] Afficher les exemples et le vocabulaire sous forme d'objets `{ en, translation }`.
- [x] Utiliser le champ `words` des histoires et afficher les traductions.
- [ ] Respecter les identifiants numériques de questions et d'options retournés par le backend.
- [ ] Envoyer exactement 5 réponses pour un exercice et 3 pour une histoire.
- [ ] Générer une seule `attemptKey` par tentative et la conserver lors d'une reprise réseau.
- [ ] Permettre de reprendre un contenu existant via `GET /api/learning/contents/:contentId`; éviter une nouvelle génération IA inutile.

### Phase 4 — Corrections, progression adaptative et Lumi (P1)
- [ ] Après soumission, afficher les corrections `answers` et leurs explications.
- [x] Afficher `objectiveProgress`, `world` et `assessmentEligible` sans recalcul côté navigateur.
- [x] Utiliser `helpSuggestions` pour proposer une aide volontaire.
- [x] Appeler `POST /api/lumi/explanation` uniquement après clic de l'enfant.
- [x] Corriger le mini-exercice avec `POST /api/lumi/explanation/check`.
- [ ] Utiliser `GET /api/learning/worlds/:worldId/plan` pour présenter les objectifs prioritaires.

### Phase 5 — Déblocage des mondes (P1)
- [x] Lire `canComplete` dans la progression renvoyée par le serveur.
- [x] Afficher le bouton de validation seulement si `canComplete === true`.
- [x] Appeler `POST /api/worlds/:id/complete` puis recharger `GET /api/worlds`.
- [x] Ne jamais ajouter localement un monde débloqué ni fabriquer un statut de progression.

### Phase 6 — Tableau de bord parent (P2)
- [ ] Sélectionner un enfant via `GET /children` avec un JWT parent.
- [ ] Appeler `GET /api/learning/children/:id/dashboard` avec le JWT parent.
- [ ] Afficher progression, maîtrise par monde, résultats par compétence, forces, difficultés et sept derniers jours.
- [ ] Distinguer taux de réussite et maîtrise; afficher les valeurs null comme « pas encore évalué ».

### Phase 7 — Voice AI, gamification et finitions (P2)
- [ ] Coordonner l'atelier vocal avec le responsable Voice AI; `/api/lumi/practice` traite une transcription texte et ne fournit pas STT/TTS.
- [ ] Ne pas calculer localement XP, gemmes, étoiles ou récompenses; attendre le contrat backend validé.
- [ ] Tester les états de chargement, erreurs, sessions expirées, quotas et indisponibilités IA.
- [ ] Tester le parcours complet avec des comptes fictifs, sans vraies données d'enfants.

## Contrats à respecter
- Les 4 mondes et leurs IDs sont ceux du catalogue backend : `prairie-soleil`, `cascade-cristal`, `sommets-etoiles`, `chateau-nuages`.
- Le niveau Starter / Explorer / Adventurer est distinct de la difficulté Easy / Medium / Hard.
- Il existe 24 objectifs pour le niveau d'un enfant dans un monde donné, dont 20 obligatoires sur les 4 mondes; Speaking est complémentaire.
- Le frontend ne transmet jamais un score, un corrigé, un niveau, des XP ou une décision de déblocage.
- Les routes `/api/chat` (410) et les anciennes routes non documentées ne doivent pas être utilisées.
- Les appels IA ne sont pas relancés automatiquement après un timeout : proposer une reprise contrôlée.

## Critères de fin
- Un enfant peut se connecter, terminer ou reprendre son placement, choisir ses préférences, accéder uniquement aux mondes autorisés, suivre un cours, répondre aux exercices et histoires, voir ses corrections et reprendre sa progression.
- Le parent peut se connecter, sélectionner son enfant et consulter le tableau de bord.
- Les erreurs et sessions expirées sont compréhensibles et ne produisent pas de faux résultats.
- Le frontend reste sur sa branche; aucun changement n'est poussé sur `feature/adaptive-core`.
