# Règle individuelle de maîtrise — proposition

Le seuil de passage d'un monde (80 % des objectifs obligatoires) est indépendant
de la règle de maîtrise individuelle proposée ici : quatre réponses correctes
sur les cinq dernières questions distinctes admissibles d'un même objectif.

Le service pur mastery.service.js ne modifie aucune donnée et ne contacte pas l'IA.
Il reçoit uniquement des données internes : objectiveId, category, attempts
[{attemptId,questionId,objectiveId,question,isCorrect,eligible}].
L'identité enfant, l'objectif actif, le niveau et le monde doivent être vérifiés
dans le modèle de soumission avant son appel. isCorrect vient de la correction
serveur et eligible d'une décision serveur sur la qualité du contenu et le mode
d'évaluation, jamais du navigateur ni de l'IA.

Le premier essai par question et par énoncé normalisé est retenu. Le modèle
doit fournir l'historique complet y compris les essais formatifs/non admissibles,
pas seulement les cinq dernières lignes SQL. Une correction déjà exposée ne
constitue pas une nouvelle preuve. Les reformulations sémantiques proches ne
sont pas détectées par la normalisation ; elle peut aussi exclure prudemment
des énoncés identiques dans des histoires différentes. Dédupliquer les
générations et valider leur adéquation pédagogique lors de l'intégration.
Les contenus de secours ne comptent que si leur question est réellement
adaptée à l'objectif et admissible ; les contenus douteux restent formatifs.
Les QCM ne prouvent pas la compétence Speaking.

totalAnswers/correctAnswers/incorrectAnswers : cumul des preuves distinctes
admissibles. masteryPercentage : taux sur les cinq dernières preuves au plus.
isMastered reste faux avant cinq preuves même avec 100 % de réussite.
La fenêtre glissante permet une réévaluation de la maîtrise; aucune suppression
de l'historique. La conservation des mondes précédemment débloqués reste la
politique du modèle existant ; à confirmer avec l'équipe avant branchement.

Prochaine étape : intégrer le service à la correction des soumissions et
écrire les agrégats dans child_objective_progress sous verrou enfant.
L'éligibilité persistante, la réexposition aux corrections et les règles
d'XP doivent être définies avant branchement. Aucun changement de schéma
ni écriture sur les données des enfants dans ce commit.

Tests : node --test tests/mastery.service.test.js.
