# Guide frontend CurioFun
Référence : feature/adaptive-core 21de05a3c1e087574282b7bec1233a5d3b6cb6dd. Aucun changement frontend effectué.
## 1. Configuration
Définir API_BASE_URL selon le serveur réellement accessible. localhost pointe vers la machine du navigateur, pas vers l'ordinateur de Doha à distance. Une page GitHub Pages HTTPS peut bloquer un backend HTTP distant (mixed content). Pour développement local, configurer le port réel dans CORS_ALLOWED_ORIGINS; pour distant, backend HTTPS autorisé. Ne jamais exposer MySQL directement ni mettre API_KEY/JWT_SECRET dans le bundle.
Exemple client (JS) :
```js
async function api(path, {method="GET", token, body}={}) {
  const headers = {Accept:"application/json"};
  if (token) headers.Authorization = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"]="application/json";
  const r = await fetch(API_BASE_URL+path,{method,headers,
    ...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data = await r.json().catch(()=>({message:"Réponse inattendue"}));
  if (!r.ok) throw Object.assign(new Error(data.message||"Erreur"),{status:r.status,code:data.code});
  return data;
}
```
Préférer garder les JWT en mémoire; stockage persistant = décision sécurité séparée. Ne jamais journaliser tokens/PIN. Afficher les textes IA comme texte, pas HTML injecté.
## 2. Navigation
1. POST /auth/login ou /auth/register -> parentToken.
2. GET /children -> profils, POST /children pour créer. POST /children/:id/session -> childToken; ou /children/login directement.
3. GET /api/learning/preferences (JWT enfant). Suivre nextStep : placement, personalization ou learning.
4. Placement : GET /api/level-test/questions; afficher options textuelles, envoyer les 11 réponses avec questionId et studentAnswer à evaluate. score est sur maxScore (11), pas /100. Ne jamais redemander un placement déjà validé (409, relire /result).
5. PATCH preferences {avatar:"avatar-1.webp",pet:"Pip"} avec les deux choix. Pour un avatar choisi avant placement, retenir le choix et finaliser ensuite.
6. GET /api/worlds; afficher title et status. locked : aucune entrée; unlocked : accessible; completed : révision possible. GET /api/worlds/:id/progress et GET /api/learning/worlds/:worldId/plan. Ne pas fabriquer un ID.
7. Dans chaque monde, choisir Lesson, Exercises, Short Story, aide Lumi. Speaking est complémentaire, pas requis.
## 3. Apprentissage
POST /api/lumi/lesson {worldId} -> contentId. POST /api/lumi/exercises {worldId,lessonId:contentId} -> nouveau contentId et 5 questions. POST /api/lumi/story {worldId} -> contentId, english, words, 3 questions. Afficher options[].label, conserver options[].id. Reprendre GET /api/learning/contents/:contentId sans appel IA. Désactiver les boutons pendant la génération, éviter les doublons et signaler fallback (source).
Pour la correction, construire answers à partir des IDs numériques du contenu affiché et des choix réels. Générer attemptKey une seule fois par tentative (crypto.randomUUID si disponible), conserver en cas d'erreur réseau. POST /api/learning/submit {contentId,attemptKey,answers}. Afficher correctOptionId et explanation seulement après réponse. Les questions non admissibles peuvent être corrigées sans faire progresser la maîtrise. Utiliser objectiveProgress, world.canComplete. Si helpSuggestions non vide, proposer une aide (pas appel automatique).
POST /api/lumi/explanation {worldId,objectiveId} -> explanationId, practiceQuestion. POST /api/lumi/explanation/check {explanationId,selectedOptionId}. Cache temporaire (30 minutes maximum, perte au redémarrage/éviction); 404 => message et demande volontaire d'une nouvelle aide. Aucun score pour ce mini-exercice.
Lorsque world.canComplete=true, afficher un bouton de validation -> POST /api/worlds/:id/complete avec {}. Actualiser la liste depuis le résultat. Ne pas déverrouiller côté client. Si currentWorldId=null, parcours terminé; révision des mondes terminés possible.
## 4. Tableau de bord parent
JWT parent uniquement : GET /api/learning/children/:id/dashboard. Sélectionner un enfant de GET /children. Utiliser summary.progression (fraction des 20 objectifs obligatoires maîtrisés), summary.successRate (taux sur premières preuves), worlds[].mastery, skills[].successRate, strengths/improvements, dailyResults (7 dates MySQL), stats/rewards. Ne pas confondre taux de réussite et maîtrise; null signifie non évalué. Speaking non évalué à ce stade. Ne pas présenter les valeurs de gamification comme calculées par une API non intégrée.
## 5. Erreurs
401 : réauthentifier le bon rôle. 403 : vérifier placement, accès monde, rôle et CORS. 404 : ressource inconnue/non possédée ou aide expirée. 409 : actualiser état ou plan, ne pas contourner. 429 : attendre la durée Retry-After si présente. 502/503 : conserver les réponses, proposer une reprise manuelle sans faux résultat. Ne pas exposer les détails techniques à l'enfant.
## 6. Tests manuels
Importer la collection Postman, choisir une base de test et des profils fictifs, renseigner localement les variables. Les scripts capturent JWT et IDs, ne pas exporter la collection après remplissage. Répondre manuellement aux 11 questions avec placementAnswersJson; pour submit, renseigner answersJson (lot 3/5), attemptKey et contentId. Ne jamais exécuter la collection entière : mutations et consommation Groq. Vérifier migration 006, AI_ASSESSMENT_ENABLED et serveur. Voir API-DOCUMENTATION.md pour les routes et openapi.yaml (import Swagger Editor/local, pas de serveur Swagger installé). La pratique orale et la gamification restent à coordonner; ne pas utiliser de vraies données d'enfants dans les tests.
