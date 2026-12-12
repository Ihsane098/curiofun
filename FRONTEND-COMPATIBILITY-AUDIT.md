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
