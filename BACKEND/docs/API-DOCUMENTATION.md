# CurioFun — Contrat API centralisé
Branche feature/adaptive-core, référence 21de05a3c1e087574282b7bec1233a5d3b6cb6dd. Ce document décrit le code actuel et remplace, pour les contrats publics, les indications historiques des README de phase. Les tests réels restent à faire. Pas de modification du backend.
## Configuration
Base URL locale : http://localhost:3000. JSON, Content-Type application/json pour les corps. Authorization: Bearer <JWT> pour les routes protégées. Conserver deux sessions distinctes parent/enfant; aucun token, PIN ni clé Groq dans le dépôt. 20 Ko maximum. Origines CORS explicites dans .env, TLS pour déploiement. Migration 006 et précédentes requises. AI_ASSESSMENT_ENABLED=true uniquement pour prototype supervisé; défaut false.
## Catalogue pédagogique
Ordre et identifiants stables : prairie-soleil (Animals and nature), cascade-cristal (Colors and weather), sommets-etoiles (Expressions and emotions), chateau-nuages (Vocabulary and revision). Afficher le title renvoyé par SQL ou la correspondance visuelle décidée par l'équipe, pas un ID inventé. Trois niveaux Starter (A1), Explorer (A1+), Adventurer (A2) : estimation interne, non certification. Six objectifs par monde/niveau : v1/v2 Vocabulary, g1/g2 Grammar, r1 Reading, s1 Speaking facultatif. 72 objectifs actifs rev2, 24 pour un enfant, dont 20 obligatoires. Identifiant exemple prairie-soleil-explorer-g1-rev2. Niveau initial distinct de difficulty easy/medium/hard. Cours jusqu'à 3 objectifs prioritaires; exercices 5 questions, histoires 3. Pas de nombre fixe de cours.
## Inventaire des routes
| Méthode | Route | Rôle | Succès / état |
|---|---|---|---|
| GET | `/api/test` | Public | 200 |
| POST | `/auth/register` | Public | 201 |
| POST | `/auth/login` | Public | 200 |
| GET | `/auth/profile` | Parent | 200 |
| PATCH | `/auth/profile` | Parent | 200 |
| PATCH | `/auth/password` | Parent | 200 |
| POST | `/children` | Parent | 201 |
| GET | `/children` | Parent | 200 |
| POST | `/children/login` | Public | 200 |
| POST | `/children/{childId}/session` | Parent | 200 |
| PATCH | `/children/{childId}` | Parent | 200 |
| PATCH | `/children/{childId}/pin` | Parent | 200 |
| GET | `/api/level-test/questions` | Child | 200 |
| POST | `/api/level-test/evaluate` | Child | 200 |
| GET | `/api/level-test/result` | Child | 200 |
| GET | `/api/learning/preferences` | Child | 200 |
| PATCH | `/api/learning/preferences` | Child | 200 |
| GET | `/api/worlds` | Child | 200 |
| GET | `/api/worlds/{worldId}/progress` | Child | 200 |
| POST | `/api/worlds/{worldId}/complete` | Child | 200 |
| GET | `/api/learning/worlds/{worldId}/plan` | Child | 200 |
| POST | `/api/lumi/lesson` | Child | 201 |
| POST | `/api/lumi/exercises` | Child | 201 |
| POST | `/api/lumi/story` | Child | 201 |
| GET | `/api/learning/contents/{contentId}` | Child | 200 |
| POST | `/api/learning/submit` | Child | 200 |
| POST | `/api/lumi/explanation` | Child | 200 |
| POST | `/api/lumi/explanation/check` | Child | 200 |
| GET | `/api/learning/children/{childId}/dashboard` | Parent | 200 |
| GET | `/api/learning/catalog` | Child | 200 |
| GET | `/api/learning/progress` | Child | 200 |
| GET | `/api/learning/children/{childId}/progress` | Parent | 200 |
| GET | `/api/lumi/topics` | Child | 200 |
| POST | `/api/lumi/practice` | Child | 200 |
| POST | `/api/chat` | Public | 410 |
## Contrats détaillés
### GET /api/test
Aucun JWT.
- Rôle : Public; code attendu 200.
- Aucun corps requis.
- Réponse : Message (voir openapi.yaml).
- Erreurs spécifiques : aucune supplémentaire documentée. Les protections communes peuvent retourner 401/403/429/500.

### POST /auth/register
Nom 1–80 caractères, email unique, mot de passe 8 caractères minimum, 72 octets maximum.
- Rôle : Public; code attendu 201.
- Corps : {
  "name": "{{parentName}}",
  "email": "{{parentEmail}}",
  "password": "{{parentPassword}}"
}
- Réponse : ParentSession (voir openapi.yaml).
- Erreurs spécifiques : 400, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### POST /auth/login
Retourne accessToken, parent public.
- Rôle : Public; code attendu 200.
- Corps : {
  "email": "{{parentEmail}}",
  "password": "{{parentPassword}}"
}
- Réponse : ParentSession (voir openapi.yaml).
- Erreurs spécifiques : 400, 401, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /auth/profile
JWT parent.
- Rôle : Parent; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"parent":{"$ref":"#/components/schemas/Parent"}},"required":["parent"]} (voir openapi.yaml).
- Erreurs spécifiques : 404. Les protections communes peuvent retourner 401/403/429/500.

### PATCH /auth/profile
Seul name est accepté.
- Rôle : Parent; code attendu 200.
- Corps : {
  "name": "{{parentName}}"
}
- Réponse : {"type":"object","properties":{"message":{"type":"string"},"parent":{"$ref":"#/components/schemas/Parent"}},"required":["message","parent"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 404. Les protections communes peuvent retourner 401/403/429/500.

### PATCH /auth/password
Ancien mot de passe requis; les JWT déjà émis expirent normalement.
- Rôle : Parent; code attendu 200.
- Corps : {
  "currentPassword": "{{parentPassword}}",
  "newPassword": "{{newParentPassword}}"
}
- Réponse : Message (voir openapi.yaml).
- Erreurs spécifiques : 400, 401, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### POST /children
Pseudonyme unique, PIN de 4–8 chiffres, année 5 ou 6; avatar et langue optionnels.
- Rôle : Parent; code attendu 201.
- Corps : {
  "nickname": "{{nickname}}",
  "pin": "{{childPin}}",
  "schoolYear": 5,
  "avatar": "avatar-1.webp",
  "helperLanguage": "fr"
}
- Réponse : {"type":"object","properties":{"message":{"type":"string"},"child":{"$ref":"#/components/schemas/Child"}},"required":["message","child"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /children
Uniquement les enfants du parent.
- Rôle : Parent; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"children":{"type":"array","items":{"$ref":"#/components/schemas/Child"}}},"required":["children"]} (voir openapi.yaml).
- Erreurs spécifiques : aucune supplémentaire documentée. Les protections communes peuvent retourner 401/403/429/500.

### POST /children/login
Pseudonyme et PIN. Retourne JWT enfant et nextStep.
- Rôle : Public; code attendu 200.
- Corps : {
  "nickname": "{{nickname}}",
  "pin": "{{childPin}}"
}
- Réponse : ChildSession (voir openapi.yaml).
- Erreurs spécifiques : 400, 401, 429. Les protections communes peuvent retourner 401/403/429/500.

### POST /children/{childId}/session
Enfant appartenant au parent; aucun PIN ni corps requis.
- Rôle : Parent; code attendu 200.
- Aucun corps requis.
- Réponse : ChildSession (voir openapi.yaml).
- Erreurs spécifiques : 404, 429. Les protections communes peuvent retourner 401/403/429/500.

### PATCH /children/{childId}
Au moins un des champs nickname, schoolYear, avatar, helperLanguage; aucun autre champ.
- Rôle : Parent; code attendu 200.
- Corps : {
  "helperLanguage": "fr"
}
- Réponse : {"type":"object","properties":{"message":{"type":"string"},"child":{"$ref":"#/components/schemas/Child"}},"required":["message","child"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### PATCH /children/{childId}/pin
Enfant appartenant au parent; ancienne session non révoquée immédiatement.
- Rôle : Parent; code attendu 200.
- Corps : {
  "newPin": "{{newChildPin}}"
}
- Réponse : Message (voir openapi.yaml).
- Erreurs spécifiques : 400, 404, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/level-test/questions
11 questions, options sous forme de texte; aucune correction avant évaluation. 409 si placement terminé.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"questions":{"type":"array","items":{"$ref":"#/components/schemas/PlacementQuestion"}}},"required":["questions"]} (voir openapi.yaml).
- Erreurs spécifiques : 404, 409. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/level-test/evaluate
Envoyer les 11 IDs p1 à p11, chacun une seule fois, et le texte exact de l'option choisie. Correction serveur, puis estimation Groq. 502: réessayer sans valider un faux niveau.
- Rôle : Child; code attendu 200.
- Corps : {"answers":[{"questionId":"p1","studentAnswer":"<option choisie>"}, ...]} (11 réponses, exemple partiel)
- Réponse : {"type":"object","properties":{"level":{"type":"string","enum":["Starter","Explorer","Adventurer"]},"cefr":{"type":"string"},"score":{"type":"integer","minimum":0},"maxScore":{"type":"integer","minimum":1,"maximum":4294967295},"skillResults":{"$ref":"#/components/schemas/SkillResults"},"strengths":{"type":"array","items":{"type":"string"}},"weaknesses":{"type":"array","items":{"type":"string"}},"feedback":{"type":"string"},"has_taken_test":{"type":"boolean"}},"required":["level","cefr","score","maxScore","skillResults","strengths","weaknesses","feedback","has_taken_test"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 404, 409, 429, 502. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/level-test/result
result peut être null; un niveau historique peut exister sans rapport.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : PlacementState (voir openapi.yaml).
- Erreurs spécifiques : 404. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/preferences
Utiliser nextStep pour reprendre la navigation.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : Profile (voir openapi.yaml).
- Erreurs spécifiques : 404. Les protections communes peuvent retourner 401/403/429/500.

### PATCH /api/learning/preferences
Après placement; les deux champs sont requis. Avatar 1–7 et Pip/Sparky.
- Rôle : Child; code attendu 200.
- Corps : {
  "avatar": "avatar-1.webp",
  "pet": "Pip"
}
- Réponse : Profile (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/worlds
Après placement; état unlocked inclut in_progress; les mondes terminés restent accessibles.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : WorldState (voir openapi.yaml).
- Erreurs spécifiques : 403, 404. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/worlds/{worldId}/progress
403 si verrouillé.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"world":{"$ref":"#/components/schemas/World"},"objectives":{"type":"array","items":{"$ref":"#/components/schemas/Objective"}}},"required":["world","objectives"]} (voir openapi.yaml).
- Erreurs spécifiques : 403, 404. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/worlds/{worldId}/complete
Corps absent ou {}; 4 objectifs obligatoires maîtrisés sur 5. Répétition idempotente.
- Rôle : Child; code attendu 200.
- Corps : {}
- Réponse : {"allOf":[{"$ref":"#/components/schemas/WorldState"},{"type":"object","properties":{"alreadyCompleted":{"type":"boolean"},"nextWorldId":{"type":"string","enum":["prairie-soleil","cascade-cristal","sommets-etoiles","chateau-nuages"],"nullable":true}},"required":["alreadyCompleted","nextWorldId"]}]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/worlds/{worldId}/plan
Maximum trois priorités; difficulté relative par objectif. Le contexte IA privé est exclu.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : Plan (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/lesson
Jusqu'à trois objectifs obligatoires prioritaires. Persistance MySQL, aucune preuve de maîtrise.
- Rôle : Child; code attendu 201.
- Corps : {
  "worldId": "{{worldId}}"
}
- Réponse : Content (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429, 502, 503. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/exercises
lessonId numérique du cours enregistré; cinq questions, sans corrigé.
- Rôle : Child; code attendu 201.
- Corps : {"worldId":"prairie-soleil","lessonId":10}
- Réponse : Content (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429, 502, 503. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/story
Un objectif Reading, trois questions sans corrigé.
- Rôle : Child; code attendu 201.
- Corps : {
  "worldId": "{{worldId}}"
}
- Réponse : Content (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429, 502, 503. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/contents/{contentId}
Aucun nouvel appel Groq; uniquement contenu de l'enfant et monde accessible.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : Content (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/learning/submit
Exactement 5 réponses exercice ou 3 histoire, IDs numériques; attemptKey stable en cas de retry, nouveau pour révision. Aucun score client. Correction et progression serveur.
- Rôle : Child; code attendu 200.
- Corps : {"contentId":11,"attemptKey":"demo-unique","answers":[{"questionId":101,"selectedOptionId":"A"}, ...]} (lot complet)
- Réponse : SubmissionResult (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/explanation
Au moins deux erreurs parmi les cinq dernières premières tentatives distinctes pour cet objectif écrit. Utiliser helpSuggestions; aucun historique client.
- Rôle : Child; code attendu 200.
- Corps : {
  "worldId": "{{worldId}}",
  "objectiveId": "{{objectiveId}}"
}
- Réponse : Explanation (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 422, 429, 502, 503. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/explanation/check
Cache 30 min, limité à 200 entrées et propre à l'enfant; aucun impact sur maîtrise.
- Rôle : Child; code attendu 200.
- Corps : {
  "explanationId": "{{explanationId}}",
  "selectedOptionId": "{{selectedOptionId}}"
}
- Réponse : ExplanationCheck (voir openapi.yaml).
- Erreurs spécifiques : 400, 404, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/children/{childId}/dashboard
Lecture seule; avant placement, progression null, mondes verrouillés; null si aucune preuve. Derniers sept jours MySQL.
- Rôle : Parent; code attendu 200.
- Aucun corps requis.
- Réponse : Dashboard (voir openapi.yaml).
- Erreurs spécifiques : 400, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/catalog
Catalogue d'activités historique; ne pas utiliser pour calculer les preuves adaptatives.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"worlds":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"title":{"type":"string"},"sortOrder":{"type":"integer","minimum":1,"maximum":4294967295}},"required":["id","title","sortOrder"]}},"activities":{"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"worldId":{"type":"string","nullable":true},"title":{"type":"string"},"kind":{"type":"string"},"questionCount":{"type":"integer","minimum":1,"maximum":4294967295}},"required":["id","worldId","title","kind","questionCount"]}}},"required":["worlds","activities"]} (voir openapi.yaml).
- Erreurs spécifiques : 403, 404. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/progress
Ancienne réponse, distincte du nouveau moteur.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"child":{"$ref":"#/components/schemas/Child"},"stats":{"type":"object","nullable":true},"progress":{"type":"array","items":{"type":"object"}},"rewards":{"type":"array","items":{"$ref":"#/components/schemas/Reward"}},"placement":{"$ref":"#/components/schemas/PlacementState"}},"required":["child","stats","progress","rewards","placement"]} (voir openapi.yaml).
- Erreurs spécifiques : 404. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/learning/children/{childId}/progress
Ancienne réponse; préférer dashboard.
- Rôle : Parent; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"child":{"$ref":"#/components/schemas/Child"},"stats":{"type":"object","nullable":true},"progress":{"type":"array","items":{"type":"object"}},"rewards":{"type":"array","items":{"$ref":"#/components/schemas/Reward"}},"placement":{"$ref":"#/components/schemas/PlacementState"}},"required":["child","stats","progress","rewards","placement"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 404. Les protections communes peuvent retourner 401/403/429/500.

### GET /api/lumi/topics
Route historique active; sujets et prompts du service oral, différents du catalogue écrit.
- Rôle : Child; code attendu 200.
- Aucun corps requis.
- Réponse : {"type":"object","properties":{"topics":{"type":"array","items":{"type":"object","properties":{"topic":{"type":"string"},"aliases":{"type":"array","items":{"type":"string"}},"prompts":{"type":"array","items":{"type":"string"}}},"required":["topic","aliases","prompts"]}}},"required":["topics"]} (voir openapi.yaml).
- Erreurs spécifiques : 403, 404. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/lumi/practice
Contrat existant sur transcription texte, pas STT/TTS. À coordonner avec Voice AI; ne transmettre aucune donnée personnelle réelle.
- Rôle : Child; code attendu 200.
- Corps : {
  "topic": "forest and animals",
  "currentPrompt": "What can you see in the forest?",
  "transcript": "I can see a bird."
}
- Réponse : {"type":"object","properties":{"reply":{"type":"string"},"correctedSentence":{"type":"string"},"explanation":{"type":"string"},"nextQuestion":{"type":"string"},"feedbackType":{"type":"string","enum":["correction","encouragement","redirect","retry"]},"source":{"type":"string","enum":["ai","fallback"]}},"required":["reply","correctedSentence","explanation","nextQuestion","feedbackType","source"]} (voir openapi.yaml).
- Erreurs spécifiques : 400, 403, 404, 409, 429. Les protections communes peuvent retourner 401/403/429/500.

### POST /api/chat
Toujours 410; ne pas utiliser.
- Rôle : Public; code attendu 410.
- Aucun corps requis.
- Réponse : Message (voir openapi.yaml).
- Erreurs spécifiques : aucune supplémentaire documentée. Les protections communes peuvent retourner 401/403/429/500.

## Corrections et maîtrise
Le client ne transmet ni score, ni niveau, ni corrigé, ni XP. Les réponses publiques de contenu contiennent contentId, worldId, level, type, parentContentId, title, source, objectiveIds, assessmentEligible et questions (id numérique SQL, objectiveId, question, options [{id,label}], difficulty). lesson ajoute introduction, explanation, vocabulary, examples, summary et questions vide; story ajoute emoji, english, words. Les paires sont {en,translation}. Les exercices ont cinq questions. Les corrections sont uniquement renvoyées par submit après validation du lot. Garder attemptKey pour une reprise réseau; nouvelle clé seulement pour nouvelle tentative volontaire. Le serveur calcule les résultats, objectiveProgress et world, avec helpSuggestions si difficultés récentes. Une répétition de soumission valide ne réécrit pas l'historique.
Les premières réponses admissibles distinctes (par ID et énoncé normalisé, pas par synonymie) comptent. Quatre bonnes réponses parmi les cinq dernières, minimum cinq preuves, pour maîtriser un objectif. Le seuil de monde est 4/5 objectifs obligatoires; appeler complete explicitement. Pas de re-verrouillage d'un monde terminé. Les cours et mini-exercices d'explication sont formatifs, Speaking non évalué par QCM. Contenus de secours admissibles et IA seulement si opt-in; anciens contenus formatifs restent formatifs. La validation technique n'assure pas la justesse ou la sûreté pédagogique.
## Codes et limites
400 validation; 401 JWT; 403 rôle/placement/monde/CORS; 404 propriété/ressource; 409 conflit (ALREADY_COMPLETED ou message selon route, CATALOGUE_ALIGNMENT_REQUIRED, LESSON_CONTEXT_REQUIRED, WORLD_LOCKED en 403, INSUFFICIENT_MASTERY en 409, NO_RECENT_ERRORS en 409); 413 taille; 415 format; 422 données non admissibles; 429 quota; 502/503 IA indisponible; 500 erreur interne. Le champ code est facultatif, lire message sans interpréter du HTML. Ne pas relancer automatiquement une génération. Quotas par processus : 240/min/IP global, lectures 120/min par rôle+ID, mutations pédagogiques 30/min, création/modification enfant 30/h parent, reset PIN 5/h, session enfant 30/min; login parent 10/15 min/IP, enfant 5/15 min/IP, register 10/h/IP. Placement 3/h/enfant et 30/h global; Lumi 60/h global, lesson 6/h/enfant, exercises 8, story 4, explanation 5, practice 15, check 30 (hors quota IA). Le quota ne constitue pas un budget financier garanti.
## État et intégrations à venir
Voice AI STT/TTS non intégré; /api/lumi/practice est seulement un contrat existant texte, confidentialité à coordonner. Gamification : compteurs et badges en lecture, aucune nouvelle règle documentée. /api/chat renvoie 410; routes de PR #11 non montées. Révocation JWT individuelle et explications persistantes non implémentées. Ne pas utiliser ces API avec de vrais enfants avant revue de contenu, confidentialité, déploiement TLS et tests.
`openapi.yaml` utilise la syntaxe JSON compatible YAML 1.2, sans Swagger installé. Les schémas décrivent les champs principaux observés, et ne remplacent pas les validations du serveur. `CurioFun.postman_collection.json` : requêtes manuelles uniquement, variables vides pour identifiants/secrets. Ne jamais lancer toute la collection ni exporter ses variables remplies.
