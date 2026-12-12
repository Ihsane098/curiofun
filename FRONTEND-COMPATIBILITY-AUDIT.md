# CurioFun — Audit de compatibilité frontend/backend

Date : 12 décembre 2026  
Frontend : `feature/curiofun-parent-dashboard`  
Backend de référence : `feature/adaptive-core`

## Résultat

Le frontend est mieux aligné sur le contrat documenté du backend, mais il n'est pas encore déclaré « intégration validée » : les tests navigateur/API/MySQL restent à faire et la partie Voice AI nécessite une coordination.

## Vérification des 12 familles de points

| # | Point | État |
|---|---|---|
| 1 | Imports JS et client HTTP dupliqués | Corrigé : chargements uniques, une seule fonction `apiRequest()`. |
| 2 | URL backend | Corrigé côté configuration : localhost en local; URL distante explicitement fournie par `window.CURIOFUN_API_BASE_URL`. |
| 3 | Avatar, compagnon et préférences | Aligné : lecture des préférences après connexion et écriture groupée après placement. |
| 4 | Structure des leçons | Aligné : vocabulaire/exemples en objets `{en, translation}`. |
| 5 | Histoires courtes | Aligné : lecture de `words` et affichage des traductions. |
| 6 | Corrections et progression | Aligné : corrections, explications, `objectiveProgress`, `world` et `assessmentEligible` sont affichés depuis la réponse serveur. |
| 7 | Aide Lumi | Aligné : `helpSuggestions` affichées; explication et vérification appelées après action volontaire. |
| 8 | Progression/déblocage des mondes | Aligné : état serveur, `canComplete`, puis endpoint de complétion. |
| 9 | Reprise des contenus et idempotence | Renforcé : reprise via contentId et attemptKey conservée par contenu en session. |
| 10 | Tableau de bord parent et JWT | Implémenté côté frontend : liste enfant + dashboard sous JWT parent; sessions parent/enfant conservées séparément. |
| 11 | Gamification et Voice AI | Gamification non calculée localement; valeurs affichées depuis le backend. Voice STT/TTS reste à coordonner; mini-jeux dédiés non disponibles dans le contrat documenté. |
| 12 | Erreurs, sessions, quotas et délais IA | Partiellement aligné : 401, 429/Retry-After, 502/503 et timeout gérés; autres statuts conservent leur code/message serveur. Tests réels requis. |

## Corrections apportées pendant cet audit

- Retrait du Dev Tunnel temporaire comme URL distante par défaut.
- Conservation distincte des sessions JWT parent et enfant, avec restauration du rôle parent pour l'espace Parent.
- Gestion du HTTP 409 du placement par relecture du résultat enregistré.
- Suppression du contrôle frontend codé en dur sur 11 questions; la liste serveur fait foi.
- Vérification des lots de cinq réponses pour les exercices et trois pour les histoires.
- Persistance session des attemptKey pour réessayer une soumission avec la même clé.
- Correction d'une référence à `promptEl` non définie dans le parcours vocal.

## Limites de validation

Les fichiers JavaScript passent la vérification syntaxique. Le mécanisme de sessions a passé un test isolé. Cela ne prouve pas encore le fonctionnement dans un navigateur avec le vrai serveur, CORS, Groq et MySQL. Les tests doivent utiliser des comptes fictifs et une base de test.


## Vérifications complémentaires demandées — 12 décembre 2026

### Mondes et identifiants
Correspondance confirmée entre les noms de l'interface, les slugs de `BACKEND/data/objective-catalog.js` et les titres du catalogue `BACKEND/database/seed.sql` :
- Forêt Verte — `prairie-soleil`
- Cascade Bleue — `cascade-cristal`
- Sommets Étoilés — `sommets-etoiles`
- Château Soleil — `chateau-nuages`

Les nombres 1 à 4 dans `mapWorldsConfig` sont des identifiants internes d'interface. Les appels API utilisent les slugs backend via `world.key`; aucune conversion numérique n'est envoyée au serveur.

### Comptage du catalogue rev2
Comptage statique des identifiants de la migration `006_pedagogical_catalogue_rev2.sql` : 72 IDs uniques, 24 par niveau (`Starter`, `Explorer`, `Adventurer`) et 18 par monde sur les trois niveaux. Pour chaque niveau : 6 objectifs par monde, dont 5 obligatoires et 1 Speaking facultatif; soit 20 obligatoires et 4 facultatifs au total. La documentation frontend a été corrigée en conséquence.

### PIN enfant
La regex frontend `/^\\d{4,8}$/` est déjà cohérente avec celle du contrôleur backend. Tests isolés : `0000`, `0123`, `1234` et `12345678` sont acceptés; 3 chiffres, 9 chiffres et les caractères non numériques sont rejetés. Le PIN est lu et envoyé comme chaîne, ce qui préserve les zéros initiaux. Aucune correction de regex n'est justifiée par le code examiné. Le problème de connexion signalé n'est donc pas reproduit par cette validation; il faut relever le statut HTTP et le code/message de réponse (sans partager le PIN ni le JWT) lors d'un essai pour localiser l'échec.

### Sécurité JWT et injection JavaScript
Constat : les JWT parent et enfant sont stockés dans `sessionStorage`, qui est lisible par tout JavaScript exécuté sur la même origine. Une vulnérabilité XSS pourrait donc les exfiltrer. Le stockage actuel n'est pas considéré comme suffisant pour une mise en production publique. Le guide backend recommande de privilégier la mémoire et indique que le stockage persistant est une décision de sécurité séparée. Une migration vers des cookies `HttpOnly; Secure; SameSite` nécessite une adaptation backend (émission/validation des cookies, CORS avec credentials et protection CSRF); aucun changement n'a été effectué sur la branche backend. À valider avec Ihsane avant production.

### Progression, maîtrise, récompenses et déblocage
Vérification statique de `appfr.js` :
- XP, étoiles, gemmes et streak sont alimentés par les statistiques retournées par l'API; aucune incrémentation locale n'a été trouvée.
- Les statuts des mondes viennent de `GET /api/worlds`.
- La maîtrise et `canComplete` viennent de `GET /api/worlds/:id/progress`; la complétion est ensuite demandée au backend.
- Les récompenses affichées sont lues dans la réponse serveur.
- Les anciennes propriétés numériques `unlockedWorldIds` / `completedWorldIds` sont des états UI hérités et ne pilotent pas l'accès aux mondes.

### Voice AI et mini-jeux adaptatifs
Aucun changement n'a été effectué dans `voice-service.js` ni dans les interfaces vocales de `appfr.js`, afin d'éviter un conflit avec Ihsane. Le frontend utilise actuellement la synthèse vocale du navigateur; la reconnaissance vocale dépend également des API du navigateur, tandis que `POST /api/lumi/practice` reçoit une transcription texte. La définition du contrat STT/TTS doit être convenue avec Ihsane. Aucun mini-jeu adaptatif supplémentaire n'a été développé.

### URL backend et secrets frontend
`config.js` utilise `http://localhost:3000` uniquement lorsque le frontend tourne sur localhost/127.0.0.1. Pour un hébergement distant, `window.CURIOFUN_API_BASE_URL` doit être défini avant le chargement de `config.js`. Aucun tunnel temporaire, `GROQ_API_KEY`, `JWT_SECRET` ou clé API n'a été trouvé dans les fichiers frontend examinés. Les clés IA restent côté serveur.

### Limites
Ces contrôles sont des vérifications statiques et des tests isolés de validation; ils ne remplacent pas un test de connexion réel dans le navigateur avec le serveur et MySQL de test. Le diagnostic du PIN et la migration de stockage JWT nécessitent une coordination backend.
