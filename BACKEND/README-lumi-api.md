# Contrats API Lumi — prototype guide

Base locale : http://localhost:3000. Toutes les routes /api/lumi exigent Authorization: Bearer <accessToken enfant>, le test de niveau termine, et Content-Type: application/json pour POST.
Le niveau vient de child_stats. Starter=A1, Explorer=A1+, Adventurer=A2. Envoyer le niveau est facultatif ; s'il est fourni, il doit correspondre au profil. helperLanguage: fr/ar/es/en, par defaut la preference du profil.

## GET /api/lumi/topics
Sans corps. Renvoie {topics:[{topic,aliases,prompts},...]}. Les sujets et questions d'oral sont controles par le serveur. Utiliser un prompt de cette liste, puis nextQuestion. Le catalogue initial contient foret/animaux, ecole/vie quotidienne, ville/lieux. Les alias sont acceptes mais ramenes au theme principal.

## POST /api/lumi/story
Exemple JSON (pour enfant Starter) :
```json
{"level":"A1","topic":"forest and animals","weakTopics":["animals","colors"],"helperLanguage":"fr"}
```
weakTopics facultatif : maximum 8 mots-cles ; seuls les termes pedagogiques reconnus sont transmis. Exemple de reponse (fallback) :
```json
{
  "title": "The Little Fox",
  "emoji": "🦊🌲",
  "english": "A little fox lives in a green forest. One morning, it sees a bird near a tree. The fox and the bird look for water. They find a small river and drink.",
  "words": [
    {
      "en": "fox",
      "fr": "renard",
      "translation": "renard"
    },
    {
      "en": "forest",
      "fr": "forêt",
      "translation": "forêt"
    },
    {
      "en": "river",
      "fr": "rivière",
      "translation": "rivière"
    }
  ],
  "questions": [
    {
      "id": "q1",
      "question": "Where does the fox live?",
      "options": [
        {
          "id": "A",
          "label": "In a forest"
        },
        {
          "id": "B",
          "label": "In a city"
        },
        {
          "id": "C",
          "label": "In the sea"
        }
      ],
      "correctOptionId": "A",
      "topic": "reading comprehension",
      "explanation": "The fox lives in a green forest."
    },
    {
      "id": "q2",
      "question": "What animal does it see?",
      "options": [
        {
          "id": "A",
          "label": "A cat"
        },
        {
          "id": "B",
          "label": "A bird"
        },
        {
          "id": "C",
          "label": "A dog"
        }
      ],
      "correctOptionId": "B",
      "topic": "reading comprehension",
      "explanation": "It sees a bird near a tree."
    },
    {
      "id": "q3",
      "question": "What do they find?",
      "options": [
        {
          "id": "A",
          "label": "A book"
        },
        {
          "id": "B",
          "label": "A ball"
        },
        {
          "id": "C",
          "label": "A river"
        }
      ],
      "correctOptionId": "C",
      "topic": "reading comprehension",
      "explanation": "They find a small river."
    }
  ],
  "source": "fallback",
  "level": "Starter"
}
```
source=ai ou fallback. Fallback fixe en cas d'erreur Groq/JSON ; ne garantit pas une difficulte adaptee. Validation structurelle : exactement 3 questions, 3 options distinctes, une correction valide, texte borne. Le contenu semantique produit par le modele doit encore etre teste. Les reponses correctes sont visibles du navigateur : ces histoires sont des exercices formatifs et ne doivent pas attribuer de recompenses serveur a partir d'un score client.

## POST /api/lumi/practice
```json
{"transcript":"The forest are green","level":"A1","topic":"colors and nature","currentPrompt":"What color is the forest?","helperLanguage":"fr"}
```
Exemple de reponse IA attendue (illustrative, pas un resultat Postman) :
```json
{"reply":"Good try! The forest is green.","correctedSentence":"The forest is green.","explanation":"Utilise is avec un sujet singulier.","nextQuestion":"What animals can you see in the forest?","feedbackType":"correction","source":"ai"}
```
feedbackType : correction, encouragement, redirect, retry. En cas d'indisponibilite IA, reponse fallback invitant a reessayer, sans inventer de correction. nextQuestion est imposee par le serveur. Transcription max 240 caracteres ; aucune sauvegarde dans MySQL ni journalisation intentionnelle. Le texte necessaire a l'evaluation est transmis a Groq : verifier les conditions de traitement des donnees des mineurs avant deployment. Filtre minimal des donnees personnelles, pas garantie de moderation parfaite. Le frontend conserve STT/TTS. Le navigateur doit afficher tous les champs comme texte, pas HTML.

## Erreurs et limites
400 entree invalide ; 401 session invalide ; 403 role/niveau ; 409 niveau incoherent ; 429 limite ; 500 erreur interne ; 410 ancienne route POST /api/chat. En cas d'erreur Groq, les routes Lumi renvoient 200 avec source=fallback.
Limites locales, par heure : histoires 4/enfant, pratique 15/enfant, total Lumi 60 pour le processus. Les compteurs sont en memoire et redemarrent avec Node.
Aucun prompt systeme ni historique libre accepte. Aucune cle API dans le navigateur.

## Tests
Depuis BACKEND : node --test tests/lumi.service.test.js
Tests unitaires avec IA simulee. Tests Postman reels a effectuer avec JWT, MySQL et Groq locaux : GET topics, POST story, POST practice, hors-sujet, JSON invalide, token absent, niveau incoherent, limite 429, indisponibilite Groq. Les exemples ci-dessus ne sont pas des resultats de tests reels.
