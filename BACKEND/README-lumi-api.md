# Contrats API Lumi — catalogue pédagogique rev2

Base locale : \`http://localhost:3000\`. Toutes les routes \`/api/lumi\` exigent un JWT enfant dans \`Authorization: Bearer <accessToken>\`, un profil enfant valide et un test de niveau terminé. Le niveau utilisé vient du profil enregistré dans \`child_stats\` : Starter (A1), Explorer (A1+) ou Adventurer (A2). Le navigateur ne peut pas imposer un autre niveau.

## Les quatre mondes et leurs objectifs Speaking

\`GET /api/lumi/topics\` renvoie, pour le niveau du compte enfant, les thèmes, les questions autorisées et l'identifiant de l'objectif oral rev2.

| Monde CurioFun | Thème API | ID monde catalogue | Objectif oral |
|---|---|---|---|
| Forêt Verte | Animals and Nature | \`prairie-soleil\` | \`<world>-<level>-s1-rev2\` |
| Cascade Bleue | Colors and Weather | \`cascade-cristal\` | \`<world>-<level>-s1-rev2\` |
| Sommets Étoilés | Expressions and Emotions | \`sommets-etoiles\` | \`<world>-<level>-s1-rev2\` |
| Château Soleil | Vocabulary and Revision | \`chateau-nuages\` | \`<world>-<level>-s1-rev2\` |

Les identifiants exacts sont construits côté serveur avec \`objectiveIdFor(worldId, level, "s1")\`. Le client ne transmet pas l'identifiant de l'objectif et ne peut donc pas choisir un objectif d'un autre monde ou d'un autre niveau. Chaque monde expose quatre questions orales contrôlées par le serveur.

Exemple de réponse de \`GET /api/lumi/topics\` (les objectifs exacts dépendent du niveau enregistré) :

\`\`\`json
{
  "topics": [
    {
      "topic": "animals and nature",
      "worldId": "prairie-soleil",
      "theme": "Animals and Nature",
      "level": "Starter",
      "cefr": "A1",
      "speakingObjectiveId": "prairie-soleil-starter-s1-rev2",
      "optionalForProgression": true,
      "pronunciationAssessed": false,
      "prompts": [
        "What animals can you see in the forest?",
        "Where does a fox live?"
      ]
    }
  ]
}
\`\`\`

## POST /api/lumi/practice

Le client envoie uniquement le thème canonique, la question courante et la transcription courte. Le JWT enfant est envoyé dans l'en-tête HTTP ; le niveau et l'identité sont revalidés depuis le backend.

\`\`\`json
{
  "topic": "colors and weather",
  "currentPrompt": "What is the weather like today?",
  "transcript": "It is sunny today.",
  "helperLanguage": "fr"
}
\`\`\`

Le champ \`level\` est facultatif pour compatibilité ; lorsqu'il est transmis, il doit correspondre au niveau enregistré. Les champs \`worldId\` et \`speakingObjectiveId\` ne sont pas utilisés comme source d'autorité : ils sont résolus par le serveur à partir de \`topic\` et du niveau enfant. La transcription est limitée à 240 caractères et la question doit faire partie de la liste autorisée du thème.

Réponse illustrative :

\`\`\`json
{
  "worldId": "cascade-cristal",
  "speakingObjectiveId": "cascade-cristal-starter-s1-rev2",
  "activityType": "oral-expression",
  "optionalForProgression": true,
  "pronunciationAssessed": false,
  "reply": "Good job! You can say: It is sunny today.",
  "correctedSentence": "It is sunny today.",
  "explanation": "Use 'is' to describe the weather.",
  "nextQuestion": "What color are the clouds?",
  "feedbackType": "correction",
  "source": "ai"
}
\`\`\`

\`feedbackType\` vaut \`correction\`, \`encouragement\`, \`redirect\` ou \`retry\`. En cas de réponse hors sujet, la question courante est conservée et l'enfant est gentiment ramené à l'activité. Le serveur choisit la prochaine question ; il n'accepte ni question générée par le navigateur ni historique libre.

## Confidentialité des enfants et limites vocales

- Le navigateur effectue la reconnaissance vocale à la demande, uniquement après un clic explicite sur le bouton du microphone dans l'activité orale. Aucun microphone flottant n'est injecté au chargement de la page.
- Le microphone est arrêté lorsque la transcription est reçue, avant la réponse vocale de Lumi, lorsqu'on quitte l'activité et lorsqu'une requête est annulée.
- CurioFun n'enregistre ni le fichier audio ni les transcriptions d'échanges dans MySQL ou dans \`localStorage\`. La transcription utile à la correction est envoyée une fois à l'API protégée par le JWT enfant, puis utilisée en mémoire pour l'appel Groq.
- Le fournisseur de reconnaissance vocale du navigateur et ses conditions de traitement de l'audio dépendent du navigateur, de l'appareil et de ses paramètres. CurioFun ne contrôle pas le traitement effectué par ce fournisseur. Informer le parent/enfant avant d'activer le microphone et vérifier les conditions du navigateur choisi avant tout déploiement.
- Un filtre côté navigateur et un filtre serveur bloquent plusieurs formes évidentes de données personnelles (coordonnées, téléphone, adresse, nom complet, secrets et informations sensibles) avant l'appel Groq. Ces filtres réduisent le risque mais ne garantissent pas une détection parfaite ; ne pas inviter l'enfant à dire des informations privées.
- Groq corrige le vocabulaire et la grammaire à partir du texte reconnu. Il ne reçoit pas l'audio et ne peut donc pas noter la prononciation, l'accent ou la qualité de la voix. L'activité est présentée comme **pratique d'expression orale**, sans note de prononciation.
- La pratique orale est facultative pour la progression. Ce service ne crée aucune tentative, ne calcule aucune maîtrise, n'attribue aucune récompense et ne débloque aucun monde. Les QCM écrits ne sont pas utilisés pour déclarer l'objectif Speaking maîtrisé.

La reconnaissance vocale Web Speech n'est pas disponible de manière uniforme sur tous les navigateurs et appareils. Le client affiche un message adapté en cas de refus du microphone, absence de parole, absence de périphérique, erreur réseau, navigateur incompatible, indisponibilité du backend ou limitation HTTP 429.

## Erreurs et limites

| HTTP | Signification |
|---|---|
| 400 | Transcription, thème ou question invalide |
| 401 | JWT absent, invalide ou expiré |
| 403 | Rôle non enfant ou test de niveau non terminé |
| 409 | Niveau client différent du niveau du profil |
| 429 | Limite de requêtes atteinte |
| 500 | Service pédagogique indisponible |

Les limites Lumi restent appliquées par les routes backend. Une indisponibilité de Groq déclenche une réponse de repli invitant l'enfant à réessayer, sans inventer de correction.

## Fichiers concernés

- \`BACKEND/data/objective-catalog.js\` : catalogue rev2 et construction des identifiants d'objectifs Speaking.
- \`BACKEND/services/lumi.service.js\` : thèmes, questions, filtre de confidentialité, validation, appel Groq et réponse guidée.
- \`BACKEND/controllers/lumi.controller.js\` : contexte du profil enfant et niveau enregistré pour les sujets et la pratique.
- \`BACKEND/routes/lumi.routes.js\` : authentification enfant et limites de fréquence.
- \`BACKEND/tests/lumi.service.test.js\` : tests de validation, des quatre mondes/niveaux, de confidentialité, de redirection et de repli.
- \`ai-service.js\`, \`appfr.js\`, \`voice-service.js\`, \`index.html\`, \`config.js\` : client web, interaction microphone, TTS et information de confidentialité.

## Vérifications

Depuis le dossier \`BACKEND\` :

\`\`\`bash
node --test tests/lumi.service.test.js
npm test
\`\`\`

Les tests unitaires utilisent un générateur IA simulé. Ils ne remplacent pas un test de bout en bout avec un compte enfant de test, MySQL et une clé Groq configurée côté serveur. Ne jamais placer de clé Groq ou de fichier \`.env\` dans le frontend ou dans Git.

Avant déploiement, vérifier explicitement : JWT enfant valide/invalide, chaque monde avec chaque niveau, réponse hors sujet, données personnelles, absence de parole, permission microphone refusée, appareil sans reconnaissance vocale, panne Groq/backend, limite 429 et arrêt du microphone lors de la navigation.
