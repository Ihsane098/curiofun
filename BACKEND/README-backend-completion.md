# CurioFun — continuation du backend

Travail sur feature/auth-completion, sans modification du frontend.

## Installation locale

1. Sauvegarder les modifications locales avant git pull --ff-only.
2. Dans MySQL Workbench, avec le compte administrateur, sauvegarder la base de test locale et executer database/migrations/003_level_test_results.sql.
3. Verifier SHOW CREATE TABLE level_test_results; : uq_level_result_child doit etre UNIQUE. Si une ancienne version de la table existe, ne pas effacer ses donnees ; faire verifier ses doublons et sa contrainte avant de poursuivre.
4. Garder BACKEND/.env local et ne jamais le publier.
5. Depuis BACKEND : npm.cmd run dev.

## API ajoutees

Toutes les routes de placement exigent un token enfant.
- GET /api/level-test/questions : questions publiques, 409 si deja valide.
- POST /api/level-test/evaluate : {answers:[{questionId,studentAnswer},...]} ; score calcule au serveur ; resultat valide une seule fois.
- GET /api/level-test/result : {has_taken_test,level,reportAvailable,result}. Les anciens niveaux enregistres sans rapport restent valides, sans reconstituer de score.
- GET /api/learning/catalog : catalogue actif de demonstration, apres placement.
- GET /api/learning/progress : profil enfant, stats, progress, rewards, placement.
- GET /api/learning/children/:id/progress : memes informations pour un parent proprietaire.

Limites placement : 3 requetes par enfant par heure, 30 globales par heure, compteurs en memoire pour un processus. Une seconde evaluation simultanee du meme enfant est refusee ; la transaction SQL et UNIQUE protegent le resultat persistant. Une erreur IA ne valide pas le test.

Le catalogue SQL actuel est provisoire et ne constitue pas encore le parcours pedagogique definitif. Aucun score, XP, recompense ou niveau envoye par le navigateur ne doit etre accepte comme resultat fiable. Les regles de correction, de deblocage et de gamification restent a implementer apres validation du contenu.

## Validation

Depuis BACKEND : node --test tests/level-test.controller.test.js
Les tests simules n'appellent ni MySQL ni Groq. Tester ensuite les routes avec une base fictive et une vraie configuration locale. Ne pas exposer le backend sur Internet avant verification des protections, y compris les limites de cout et la gestion des sessions.

## Services pedagogiques Lumi
Voir [Contrats Lumi](README-lumi-api.md). L'ancien POST /api/chat renvoie 410. Aucun changement frontend ni nouvelle migration SQL pour ce lot.
