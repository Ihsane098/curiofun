# Plan pédagogique adaptatif

GET /api/learning/worlds/:worldId/plan (JWT enfant).
Retour : worldId, level, cefr, priorityObjectiveIds (maximum 3), objectives.
Les objectifs incluent description, statut, compteurs, maîtrise et placementRate (0..1 ou null).
Le serveur détermine l'enfant et son niveau, vérifie le placement et l'accès au monde,
lit uniquement les objectifs actifs et les progrès de cet enfant.
Aucun score ni niveau client. Le contexte interne des services IA n'est pas retourné.

Règle de priorité proposée : obligatoires non maîtrisés, puis facultatifs non maîtrisés,
puis révision. Dans chaque groupe, erreurs observées avant objectifs non commencés,
puis objectifs en cours sans erreur. Utiliser le taux de réussite du placement par
catégorie pour départager, sans inventer une note en Speaking. Pour les difficultés
observées, prioriser le plus faible taux de réussite. Maximum trois objectifs prioritaires.
Le contexte IA contient les objectifs exacts, avec description, et les listes weakTopics
(erreurs observées) / masteredTopics (indicateur enregistré par le serveur).
Les priorités ne changent ni le niveau, ni is_mastered, ni les récompenses.
Aucun appel Groq à ce stade. Les règles de priorité sont à valider avec l'équipe.

Compatible structurellement avec 005 et 006 (aucun ID d'objectif codé en dur).
Le catalogue 005 reste pédagogiquement provisoire : ne pas activer la génération
de contenu V2 avant fusion de 006 et alignement des services IA.
La règle individuelle de maîtrise, les preuves distinctes, la difficulté des
questions, la correction et les soumissions seront implémentées séparément.
Tests : node --test tests/adaptive.service.test.js tests/world.service.test.js.
