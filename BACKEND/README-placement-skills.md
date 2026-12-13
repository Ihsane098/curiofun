# Résultats détaillés du placement

Prérequis : migration 005 (colonne level_test_results.skill_results JSON).
Le serveur recalcule les résultats à partir des 11 questions et du corrigé existant, sans appel IA supplémentaire. Le niveau reste attribué par le service IA existant.

POST /api/level-test/evaluate ajoute skillResults à la réponse :
{"Vocabulary":{"correct":3,"total":4},"Grammar":{"correct":2,"total":4},"Reading":{"correct":2,"total":3}}
Exemple : 7/11, non une attribution de niveau automatique.
GET /api/level-test/result retourne le même objet dans result.skillResults. Les anciens rapports sans détail renvoient null ; aucune reconstruction ni répétition du test.
Les totaux et la somme des bonnes réponses sont validés avant insertion, dans la transaction existante. Aucun résultat Speaking n'est inventé.
Ces résultats sont une indication initiale par catégorie, pas une preuve de maîtrise des objectifs V2 ; le moteur adaptatif déterminera ses propres règles de priorité. Aucun changement du contrat d'entrée frontend.
Tests : node --test tests/placement-skills.service.test.js tests/level-test.controller.test.js. Vérifier la persistance dans curiofun_test lors des tests d'intégration.
