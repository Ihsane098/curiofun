# Stockage des contenus adaptatifs (005)

Le modèle interne saveGeneratedContent(childId,{worldId,level,type,parentContentId,generated})
persiste dans generated_contents et generated_questions en une seule transaction.
Il est appelé uniquement après génération côté serveur ; aucune route publique de création.
Le verrou enfant, le niveau actuel, les objectifs actifs et l'accès au monde sont revérifiés.
Un exercice nécessite un cours parent du même enfant, niveau et monde. Ses cinq questions
doivent couvrir les objectifs de ce cours. Une histoire contient trois questions Reading.
Le JSON du contenu est projeté sur une liste blanche. Les corrections des questions
(correct_option_id, explanation) sont stockées séparément ; pas d'objets IA bruts.
Le champ explanation d'un cours est son texte pédagogique, pas une correction de QCM.
Options SQL : [{id,text}], options API : [{id,label}]. Les IDs de contenu/question exposés
sont les IDs numériques MySQL, pas les IDs temporaires de l'IA.
Les histoires n'ayant pas de difficulté déclarée, on stocke la difficulté recommandée
par objectif ; elle n'est pas une mesure indépendante de la complexité.
Ce contrôle structurel ne garantit pas la justesse sémantique ni la sûreté du contenu IA.

GET /api/learning/contents/:contentId, JWT enfant, retourne contentId, worldId, level,
type, parentContentId, title, source, objectiveIds, corps du contenu, questions.
Un autre enfant reçoit 404 ; monde verrouillé 403 ; objectif ancien/inactif ou niveau
différent 409. L'historique SQL est conservé. Les corrections ne sont jamais sélectionnées
par cette route. Le frontend doit afficher le texte comme texte, pas HTML.
La route n'initie aucun appel IA. Les services de génération ne sont pas intégrés ici.

Aucune migration additionnelle pour lesson/exercise/story. Les explications nécessitent
un contrat séparé (le type explanation n'existe pas en 005). L'éligibilité à la maîtrise,
la répétition des requêtes de génération et la correction/soumission seront traitées
séparément ; ce commit ne comptabilise aucune preuve ni XP. Tests SQL/HTTP à réaliser
sur curiofun_test. Tests logiques : node --test tests/content-storage.service.test.js.
