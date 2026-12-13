# API de génération de cours

POST /api/lumi/lesson, JWT enfant, JSON {"worldId":"prairie-soleil"}.
Le serveur détermine le niveau et les objectifs à partir de MySQL. Aucun prompt,
score, enfant, niveau ou objectif libre n'est fourni par le navigateur.
Migration 006 obligatoire : le catalogue actif du monde/niveau doit contenir
les six IDs rev2 attendus et leurs catégories/flags cohérents, sinon 409 avant Groq.
Le moteur sélectionne jusqu'à trois objectifs obligatoires non maîtrisés, dans
l'ordre du plan, ou des objectifs de révision si tous sont maîtrisés. Speaking
est exclu de ce cours écrit. Les indications weakTopics/masteredTopics sont filtrées.
Le service existant generateLesson envoie le prompt système et le contexte JSON à Groq.
Le niveau, le monde et les objectifs sont revérifiés avant écriture, sans maintenir
une transaction pendant l'appel réseau. Le contenu est enregistré dans MySQL ;
le contexte de génération est conservé dans le JSON privé lessonContext pour la
future intégration Exercises. La projection publique ne renvoie pas cet instantané.
201 : contentId, worldId, level, type, title, source, objectiveIds, introduction,
explanation, vocabulary, examples, summary, questions:[] et parentContentId:null.
GET /api/learning/contents/:contentId permet de relire sans appel Groq.
403 : placement manquant ou monde verrouillé. 409 : catalogue incomplet ou génération
simultanée. 503 : Groq et secours indisponibles. Limites en mémoire : six requêtes
par enfant/heure, 60 appels Lumi par heure pour le processus, une génération de cours
simultanée par enfant. Les requêtes répétées après succès peuvent créer un autre
cours : déduplication durable à prévoir. Aucun score, XP ou preuve de maîtrise.
Les contrôles structurels ne remplacent pas la revue pédagogique et de sûreté.
Le plan de difficulté sera transmis lors de la connexion du service Exercises.
Tests : node --test tests/lesson-integration.service.test.js. Tests MySQL et Groq
réels restent à effectuer sur environnement de test. Pas de migration supplémentaire.
