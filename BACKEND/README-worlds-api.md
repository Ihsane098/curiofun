# API mondes adaptatifs

Prérequis : migrations 003, 004, 005 et catalogue cohérent. JWT enfant obligatoire.
- GET /api/worlds : {currentWorldId, worlds:[{id,title,sortOrder,status,mastery,requiredObjectives,masteredObjectives,canComplete}]}
- GET /api/worlds/:id/progress : {world,objectives} ; 403 si verrouillé.
- POST /api/worlds/:id/complete : aucun corps ou {}. Le serveur vérifie la fraction exacte des objectifs obligatoires maîtrisés (>=80%), persiste la complétion et débloque uniquement le suivant dans une transaction. Les répétitions sont idempotentes. currentWorldId=null après les quatre mondes terminés.

Le niveau provient de child_stats ; le test est obligatoire. Le premier monde est initialisé à la première consultation après placement. Les états existants ne sont jamais réinitialisés. Les objectifs actifs du niveau initial déterminent la maîtrise. Un catalogue vide ne permet pas de compléter un monde. Les objectifs restent provisoires ; les règles de changement de catalogue après déploiement nécessitent une politique de versionnement.

Cette phase ne calcule pas encore les preuves de maîtrise individuelles et ne crée pas d'XP. La règle individuelle reste à valider, ainsi que les thèmes. Les routes historiques Lumi ne sont pas encore connectées à ces contrôles : ne pas considérer l'accès aux contenus IA comme sécurisé par monde avant cette intégration.

Tests : node --test tests/world.service.test.js (unitaires). Tests MySQL et HTTP à effectuer sur curiofun_test avec compte de test et données fictives. Aucun nouveau script SQL nécessaire pour cette phase.
