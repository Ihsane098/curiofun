# CurioFun — Services IA : cours et exercices

## Périmètre

Branche `feature/ai-lessons-exercises`, issue de `feature/auth-completion`. CommonJS, sans dépendance supplémentaire. Les services réutilisent `services/ai.service.js` (fonction `generateAIResponse(systemPrompt, userPrompt)`), sans modifier ce fichier. Le modèle est celui de `AI_MODEL` dans `.env` (`openai/gpt-oss-20b` demandé par l'équipe). Aucun accès MySQL, aucune route, aucun contrôleur, aucune modification de l'authentification ni de la progression. Le service existant gère le timeout HTTP de 30 s. Les services ne journalisent pas les données ou les erreurs brutes de Groq et ne font pas de retry automatique.

## Contrat d'entrée

```js
const { generateLesson } = require('./services/lesson.service');
const { generateExercises, toPublicExercises } = require('./services/exercise.service');
const context = {
  level: 'Explorer', // Starter | Explorer | Adventurer
  cefr: 'A1+', // facultatif, si présent doit correspondre au niveau
  worldId: 'prairie-soleil',
  topic: 'Animals and nature', // facultatif ; défaut = thème du monde
  schoolYear: 5, // facultatif ; entier 4, 5 ou 6 (convention à valider)
  helperLanguage: 'fr', // fr (défaut) | ar | es | en
  objectives: [
    {id:'prairie-soleil-explorer-v1-rev2', title:'Nommer les animaux et leurs habitats', category:'Vocabulary'},
    {id:'prairie-soleil-explorer-g1-rev2', title:'Décrire les habitudes au présent simple', category:'Grammar'}
  ],
  weakTopics: ['prairie-soleil-explorer-g1-rev2'], // IDs issus des objectifs, défaut []
  masteredTopics: ['prairie-soleil-explorer-v1-rev2'] // IDs issus des objectifs, défaut []
};
const lesson = await generateLesson(context);
const exercises = await generateExercises(context, lesson);
const publicPayload = toPublicExercises(exercises);
```

Construire le contexte exclusivement côté serveur avec les objectifs actifs du monde ET du niveau de l'enfant. Les objectifs acceptent un `description` facultatif. Ne pas envoyer les lignes SQL brutes (projeter les 3 ou 4 champs autorisés), les profils enfants, ID enfants, noms, PIN, mots de passe, transcriptions ni toute autre donnée personnelle. Le contexte est une liste fermée de champs ; les clés inattendues sont rejetées. IDs d'objectifs : chaîne ASCII, 1–64 caractères, lettres/chiffres/`_`/`-`, commence par lettre ou chiffre. Maximum 40 objectifs ; listes faible/maîtrisé disjointes. Catégories Vocabulary, Grammar, Reading, Speaking. Pour générer les exercices d'un cours, réutiliser le même instantané de contexte pédagogique que lors de sa génération (les objectifs et priorités peuvent évoluer ensuite).

Thèmes : `prairie-soleil` Animals and nature ; `cascade-cristal` Colors and weather ; `sommets-etoiles` Oral expressions and emotions ; `chateau-nuages` Vocabulary and revision. Le prompt traite le thème comme cadre pédagogique et n'invente pas d'objectif. Le catalogue V2 (migration 006 de la PR base adaptative) aligne ces thèmes. Intégrer cette migration avant d'utiliser les nouveaux identifiants en production ou en démonstration.

## Sortie du cours

```json
{
  "title":"Animals and their habits",
  "level":"Explorer",
  "worldId":"prairie-soleil",
  "objectiveIds":["prairie-soleil-explorer-g1-rev2"],
  "introduction":"Let's discover what animals do!",
  "explanation":"Avec he, she ou it, ajoute généralement un s au verbe.",
  "vocabulary":[{"en":"rabbit","translation":"lapin"},{"en":"bird","translation":"oiseau"}],
  "examples":[{"en":"A rabbit eats carrots.","translation":"Un lapin mange des carottes."},{"en":"Birds fly.","translation":"Les oiseaux volent."}],
  "summary":"Observe le sujet avant de conjuguer.",
  "source":"ai"
}
```

1 à 3 objectifs distincts (au moins un objectif faible si la liste est non vide), 2–6 mots distincts, 2–4 exemples distincts. Longueurs bornées. `source` est fixé par le serveur (`ai` ou `fallback`), non par Groq. Les prompts diffèrent selon Starter/A1, Explorer/A1+ et Adventurer/A2. Les tests simulés vérifient la transmission du contexte et ces consignes, pas la qualité pédagogique d'un véritable modèle.

## Sortie des exercices (interne au backend)

```json
{
  "title":"Practise the present simple",
  "level":"Explorer",
  "worldId":"prairie-soleil",
  "questions":[{
    "id":"q1","objectiveId":"prairie-soleil-explorer-g1-rev2","category":"Grammar","difficulty":"Medium",
    "question":"A rabbit usually ___ carrots.",
    "options":[{"id":"A","label":"eat"},{"id":"B","label":"eats"},{"id":"C","label":"eating"}],
    "correctOptionId":"B","explanation":"Avec a rabbit, utilise eats."
  }],
  "source":"ai"
}
```

Extrait illustratif (un objet montré) : la fonction renvoie **exactement cinq** questions, avec IDs et énoncés distincts, trois options A/B/C aux libellés distincts, une correction pointant vers une option existante, tous les objectifs du cours couverts et catégories conformes. Difficulté `Easy | Medium | Hard`. Un QCM Speaking ne mesure que la reconnaissance d'expressions, pas la prononciation ni la production orale. Le backend doit conserver les corrections et expliquer après soumission uniquement. `toPublicExercises` projette uniquement les champs publics et retire `correctOptionId` et `explanation`. Ne jamais exposer le résultat brut de `generateExercises` ni compter un QCM comme preuve d'aisance orale.

### Intégration MySQL future (à faire par Doha)

- Les IDs `q1`... sont locaux à la série, non globaux. Générer les IDs SQL via l'auto-incrément, et renvoyer ces IDs SQL au frontend après insertion. `objectiveId` correspond à `world_objectives.id`.
- `difficulty` doit être converti en minuscules pour l'ENUM SQL `easy/medium/hard` ; `options[].label` peut être transformé en `options[].text` selon le contrat de persistance documenté dans `ADAPTIVE_DATABASE.md`. Conserver les IDs A/B/C tels quels dans les options et `correct_option_id`.
- Insérer le cours puis le contenu exercice lié (`parent_content_id`), et les questions avec leurs champs SQL de périmètre (`child_id`, `world_id`, `english_level`), `content_id`, `objective_id`, `question`, `options`, `correct_option_id`, `explanation`, `difficulty`, `sort_order` (1–5). Les corrections ne doivent pas être incluses dans le JSON public du contenu.
- Autorisation parent/enfant, accès au monde, progression, transactions et correction restent sous la responsabilité du moteur backend. Les services ne décident pas de l'accès aux mondes.

## Erreurs et secours

- `VALIDATION` : contexte/cours d'entrée invalide, avant tout appel IA ; réponse HTTP 400 appropriée à définir dans les routes.
- `AI_CONTENT_UNAVAILABLE` : indisponibilité, délai, JSON invalide ou résultat incohérent sans secours adapté ; message générique, HTTP 503 proposé.
- Secours éditorial volontairement limité : monde `prairie-soleil`, Explorer, FR, thème animaux/nature, objectif `prairie-soleil-explorer-g1-rev2` avec titre exact `Décrire les habitudes au présent simple` (migration 006). Les identifiants génériques et anciens ne déclenchent plus le secours. Ne pas servir le secours si un autre objectif faible est prioritaire ou si le cours ne correspond pas au modèle éditorial (les QCM de secours exigent un cours identique après validation). Autres niveaux, langues ou objectifs : erreur contrôlée plutôt que faux contenu personnalisé.
- Le filtre textuel et les validations de structure ne prouvent ni la vérité des réponses, ni leur adéquation sémantique, ni une modération complète. Avant utilisation par des enfants, prévoir une validation pédagogique et une modération adaptée, et rendre le texte échappé côté frontend. La limite existante de 1500 tokens Groq peut tronquer une série ; prompts compacts, sinon secours/erreur. Pas de modification de `ai.service.js` sans accord.

## Tests hors ligne

Depuis `BACKEND` après `npm ci` :

```bash
node --test tests/lesson.service.test.js tests/exercise.service.test.js
```

Les tests remplacent `ai.generateAIResponse` par des fonctions simulées ; aucune clé API ni MySQL requis. Sur Node 22.16.0, 30/30 tests unitaires réussis dans une copie de test avec un stub du module IA. La vérification sur le vrai dépôt et le modèle Groq reste à effectuer ; les appels réels ne sont pas inclus. Couverture : 3 niveaux, 4 mondes/langues, validation d'entrée et d'objectifs, QCM, rejet des doublons et corrections invalides, indisponibilité et JSON invalide, secours ciblé, projection publique.
