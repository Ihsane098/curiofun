# API Short Stories
POST /api/lumi/story, JWT enfant, {"worldId":"prairie-soleil"}.
Remplace l'ancienne route qui acceptait un topic client. Le frontend doit adapter
son appel et afficher questions[].options[].label. Le niveau, la langue d'aide et
l'objectif Reading rev2 sont obtenus exclusivement depuis le moteur central.
La migration 006 doit etre active. Le monde doit etre accessible.
generateStory recoit le contexte Reading et une difficulte recommandee optionnelle.
Le prompt demande une complexite relative au niveau initial. La difficulte stockee
est une recommandation, pas une mesure verifiee du texte. Le secours editorial
reste adapte au niveau mais ne varie pas necessairement selon la recommandation.
Trois questions et leurs corrections sont persistees dans MySQL. Le contexte et
la recommandation sont revérifiés sous verrou enfant avant insertion.
201 : contentId, worldId, level, type, title, source, objectiveIds, emoji, english,
words, questions (IDs numeriques SQL, aucune correction).
GET /api/learning/contents/:contentId : reprise sans Groq.
POST /api/learning/submit : envoyer toutes les trois reponses avec attemptKey.
Aucun appel IA pour corriger. Les histoires restent formatives
(assessmentEligible=false) en attendant validation de la politique de preuves.
4 requetes/enfant/heure, limite Lumi globale 60/heure/processus, une generation
d'histoire simultanee par enfant/processus. Pas de deduplication durable.
Les anciennes fonctions Lumi non montees sont conservees pour compatibilite
des tests historiques ; le chat libre n'est pas reactive.
Aucune migration supplementaire. Verification pedagogique/moderation et tests
Node/MySQL/HTTP/Groq complets restent necessaires.
Tests : node --test tests/story-integration.service.test.js tests/story.service.test.js.
