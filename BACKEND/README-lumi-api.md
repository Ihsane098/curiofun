# Contrats API Lumi — pratique orale guidée

Base locale : `http://localhost:3000`. Toutes les routes `/api/lumi` exigent un JWT enfant dans `Authorization: Bearer <accessToken>` et un test de niveau terminé. Le serveur lit le niveau dans `child_stats` : Starter (A1), Explorer (A1+) ou Adventurer (A2). Le navigateur ne peut pas choisir le niveau à la place du profil.

## Mondes accessibles et questions par niveau

`GET /api/lumi/topics` renvoie uniquement les mondes actuellement accessibles à l'enfant (`unlocked`, `in_progress` ou `completed`). Les mondes verrouillés ne sont pas proposés. Le résultat contient quatre questions contrôlées par le serveur pour le niveau réel de l'enfant.

Les quatre mondes sont :
- Forêt Verte : `animals and nature` (`prairie-soleil`)
- Cascade Bleue : `colors and weather` (`cascade-cristal`)
- Sommets Étoilés : `expressions and emotions` (`sommets-etoiles`)
- Château Soleil : `vocabulary and revision` (`chateau-nuages`)

Les questions Starter sont simples et concrètes, Explorer demande des descriptions et des raisons, Adventurer demande de comparer, expliquer ou développer une réponse. Les questions ne sont donc pas identiques entre les trois niveaux. Toujours utiliser exactement un `currentPrompt` renvoyé par `/topics`.

## POST /api/lumi/practice

Exemple de corps JSON :
```json
{
  "topic": "animals and nature",
  "currentPrompt": "What animals can you see in the forest?",
  "transcript": "I can see a fox.",
  "helperLanguage": "fr"
}
```

Le niveau et l'identité viennent du JWT et du profil enfant. Le serveur vérifie que le thème correspond à un monde autorisé, puis réutilise `world.model.getWorldProgress()` pour refuser un monde verrouillé (HTTP 403, code `WORLD_LOCKED`) avant tout appel à Groq. La question doit appartenir à la liste du thème et du niveau enregistrés. La transcription est limitée à 240 caractères.

Le retour contient une courte réponse de Lumi, une éventuelle correction, une explication dans la langue d'aide et la prochaine question sélectionnée par le serveur. Les réponses sont formatives : aucune note de prononciation, tentative, maîtrise, récompense ou modification de progression n'est créée.

## Confidentialité et annulation

Les filtres avant Groq repèrent notamment les coordonnées, e-mails, noms/adresses déclarés, secrets, informations bancaires ou médicales, ainsi que des numéros dictés sous forme de mots en anglais, français, espagnol, arabe et formes courantes de darija marocaine. Un filtre heuristique ne peut pas garantir une détection parfaite : ne jamais demander ni encourager l'enfant à partager des données personnelles.

Aucun fichier audio ni transcript n'est enregistré dans MySQL ou `localStorage`. Le navigateur réalise la reconnaissance vocale ; Groq reçoit uniquement le texte nécessaire à la correction, pas l'audio. Le traitement audio effectué par le navigateur ou son fournisseur reste soumis à ses propres conditions.

Lorsqu'un client annule la requête ou quitte l'activité, le contrôleur propage l'annulation jusqu'à l'appel Groq. Une requête Groq est limitée à 30 secondes. Une annulation côté navigateur et l'arrêt du microphone/TTS restent également à vérifier dans le navigateur réel.

## POST /api/lumi/story

Le corps accepte `topic`, une liste optionnelle de `weakTopics` (maximum 8 mots-clés contrôlés) et `helperLanguage`. Le serveur utilise toujours le niveau enregistré et vérifie l'accessibilité du monde demandé avant de générer l'histoire.

## Erreurs, limites et tests

- 400 : entrée invalide ou question non autorisée.
- 401 : JWT absent ou invalide.
- 403 : test de niveau requis, mauvais rôle ou monde verrouillé.
- 409 : niveau transmis différent du niveau enregistré.
- 429 : limite de fréquence atteinte.
- 500 : service pédagogique indisponible.

Les limites des routes restent appliquées par enfant : histoires 4/heure, pratique 15/heure, plafond Lumi global 60/heure par processus. Aucune clé API n'est envoyée au navigateur.

Depuis `BACKEND` :
```bash
node --test tests/lumi.service.test.js
npm test
```

Les tests unitaires utilisent un fournisseur IA simulé et des modèles de progression simulés. Ils ne remplacent pas un test de bout en bout avec un compte enfant de test, la base MySQL approuvée par l'équipe, Groq configuré côté serveur, un navigateur autorisé à utiliser le microphone et le TTS activé.