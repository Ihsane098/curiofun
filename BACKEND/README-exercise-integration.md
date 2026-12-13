# API Exercises
POST /api/lumi/exercises, JWT enfant, {"worldId":"prairie-soleil","lessonId":10}.
Le cours doit appartenir à l'enfant, à son niveau et au monde accessible.
L'instantané privé lessonContext est relu; les six objectifs V2 actifs et
les titres/descriptions/langue sont revérifiés. Un ancien cours sans contexte
renvoie 409 LESSON_CONTEXT_REQUIRED.
Les objectifs du cours sont conservés. Les recommandations de difficulté actuelles
sont transmises dans difficultyPlan, troisième argument optionnel de generateExercises.
Les questions IA doivent déclarer la difficulté demandée, sinon elles sont rejetées.
Le secours éditorial peut contenir des difficultés mixtes, conservées sans réétiquetage.
Ce contrôle ne garantit pas la complexité réelle ni la justesse pédagogique.
Les cinq questions et corrections sont stockées dans une transaction après l'appel Groq.
Si le plan change entre lecture et insertion, 409. Réponse 201 avec contentId,
parentContentId, objectiveIds, questions publiques sans corrigé, IDs numériques SQL.
Correction : POST /api/learning/submit (lot complet de cinq réponses).
IMPORTANT : les exercices restent formatifs (assessmentEligible=false).
La maîtrise, le déblocage et les XP ne sont pas encore alimentés par ces exercices;
valider la politique de preuves et les contenus avant activation. Les tentatives
et corrections restent enregistrées.
Limites provisoires : 8 requêtes/enfant/heure, limite Lumi globale 60/heure/processus,
une génération Exercises simultanée par enfant/processus. Pas de déduplication durable.
Pas de migration supplémentaire. Tests Node/MySQL/HTTP/Groq réels à effectuer.
Tests : node --test tests/exercise-integration.service.test.js tests/exercise.service.test.js.
Deux tests actualisés de la PR 11 sont importés sans routes ni chat.
