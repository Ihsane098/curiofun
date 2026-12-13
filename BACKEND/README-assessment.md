# Evaluation et maitrise pedagogique
## Configuration
Dans BACKEND/.env (local, jamais versionne), definir AI_ASSESSMENT_ENABLED=true
pour le prototype encadre, puis redemarrer le serveur. Par defaut false :
les QCM Groq restent formatifs. Les contenus de secours editoriaux provenant
des adaptateurs valides peuvent etre admissibles. Ce choix conserve un mode
sans IA evaluative, mais les secours ne couvrent pas tous les objectifs.
Ne pas presenter cette evaluation comme une certification de niveau.
## Admission
Les adaptateurs Exercise et Story demandent une evaluation. Le modele central
normalise le contenu et revalide le cours ou l'instantane Reading sous verrou.
assessment.service decide du flag persiste : uniquement exercise/story, nombre
de questions conforme, objectif actif obligatoire rev2, categorie ecrite
(Vocabulary, Grammar, Reading), Reading uniquement pour story, source reconnue.
Les questions Groq ne sont admises que si la configuration l'autorise.
Ni le client ni le JSON brut de Groq ne choisissent ce flag.
Le champ public assessmentEligible indique le statut du contenu, jamais ses reponses.
Les cours, explications et QCM Speaking ne prouvent pas la maitrise.
## Historique
Les nouveaux contenus prennent la configuration lors de leur enregistrement.
Aucun changement retroactif des contenus ou des preuves historiques : arreter
les nouvelles admissions IA ne retire pas les preuves deja enregistrees.
Les anciens contenus formatifs restent formatifs. Leur premiere tentative
empeche de recompter la meme question regeneree. Les tentatives de revision
restent enregistrees et corrigees. Seuls les premiers essais admissibles
distincts comptent; deduplication par ID et enonce normalise, pas par equivalence
semantique. Les corrections peuvent parfois etre devinees depuis un cours :
la validation technique ne garantit ni la nouveaute semantique ni la justesse.
## Progression
5 questions admissibles distinctes minimum par objectif; 4 bonnes reponses
parmi les 5 dernieres. Le pourcentage peut diminuer; le monde deja termine
reste termine. Le monde suivant est ouvert par POST /api/worlds/:id/complete
lorsque 80 % des objectifs obligatoires sont maitrises (4 sur 5 dans rev2).
Le submit renvoie assessmentEligible, objectiveProgress, world et helpSuggestions.
Les mini-exercices d'explication restent formatifs. Aucun changement XP/gemmes.
## Validation
Revue pedagogique de contenus reels et tests MySQL, Postman et Groq requis
avant mise a disposition des enfants. La migration 006 doit etre installee.
Tests: node --test tests/assessment.service.test.js tests/mastery.service.test.js
tests/exercise-integration.service.test.js tests/story-integration.service.test.js
(sur une seule ligne). Les anciens README d'integration mentionnent encore le
mode formatif initial; cette politique le remplace. Pas de migration nouvelle.
