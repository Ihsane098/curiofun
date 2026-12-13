# Soumission et correction des QCM

POST /api/learning/submit avec JWT enfant :
{"contentId":9,"attemptKey":"uuid-ou-cle-unique","answers":[{"questionId":1,"selectedOptionId":"B"}]}
Exemple de forme uniquement : envoyer toutes les 5 questions d'un exercice ou 3 d'une histoire.
La cle ASCII (1-64 caracteres alphanumeriques, tiret, underscore) est unique par enfant.
Le meme corps et la meme cle renvoient la correction sans re-ecriture; une autre
reponse, un autre contenu ou lot partiel avec la meme cle retourne 409.
Le serveur verifie proprietaire, niveau, monde accessible, objectifs actifs, choix
et lot complet, puis calcule les scores depuis les corrections SQL. Aucun appel Groq.
Un nouveau lot avec une autre cle est une revision; les premieres tentatives seules
peuvent compter comme preuves distinctes selon mastery.service.js.
La reponse contient score sur 100, correct, total, answers (corrections), objectiveProgress,
world (maitrise et canComplete), replay. Pour un rejeu, la progression est celle du moment.
Les corrections sont renvoyees uniquement apres validation de tout le lot.
La transaction verrouille l'enfant, insere les tentatives et recalcule les agregats,
y compris la maitrise du monde. La route de completion existante reste explicite
POST /api/worlds/:id/complete; aucun deblocage automatique ni XP dans ce commit.
Le niveau initial reste inchange.

## Preuves de maitrise
saveGeneratedContent accepte desormais un parametre interne assessmentEligible,
false par defaut, conserve dans le JSON prive du contenu. Ce parametre ne provient
ni du client ni de la reponse IA. La projection publique ne l'expose pas.
Aucun contenu n'est declare eligible automatiquement. Lors de l'integration,
un adaptateur doit verifier la pertinence pedagogique, la non-exposition de la
correction, et decide si le lot constitue une evaluation. Ne jamais modifier le
flag apres creation; anciens contenus sans flag = formatifs. Le schema 005 reste
inchange. Tous les essais sont conserves, mais seuls les premiers essais distincts
admissibles contribuent a la maitrise. Les QCM Speaking ne la valident pas.
Les seuils 4/5 et la politique d'eligibilite restent a valider avec l'equipe.
Pour les donnees historiques hors regle, prevoir une politique de reconciliation;
ne pas appliquer ce calcul a une base de production sans revue et sauvegarde.
L'IA peut fournir une correction erronee : la comparaison deterministe ne verifie
pas sa justesse pedagogique. Les tests SQL/HTTP reels restent necessaires.
Tests : node --test tests/submission.service.test.js tests/mastery.service.test.js.
