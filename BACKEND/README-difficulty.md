# Adaptation de la difficulté (proposition)
Le plan pédagogique GET /api/learning/worlds/:worldId/plan expose désormais
difficulty (easy/medium/hard) et reason pour chaque objectif, ainsi que
difficultyPlan : {objectiveId: difficulty}. Aucun changement du niveau initial.
- Starter : easy par défaut ; Explorer/Adventurer : medium par défaut.
- Avant deux preuves distinctes : easy si le placement de la catégorie est <50%.
- Dès deux preuves : easy si la maîtrise récente est <50%; sinon consolidation
  au niveau par défaut, sauf Starter qui passe à medium si >=80%.
- hard seulement si au moins cinq preuves et is_mastered=true et maîtrise >=80%.
- Speaking : difficulté de départ uniquement, aucune preuve orale déduite du QCM.

La difficulté est relative aux objectifs du niveau courant, pas au niveau CECRL.
Le taux recent est mastery_percentage de child_objective_progress, à alimenter
par la règle de maîtrise lors des soumissions. Les anciens compteurs non
conformes à cette règle ne doivent pas être utilisés comme preuves V2.
Le code ne génère pas les questions, ne modifie pas les données et ne fait
aucun appel IA. Il fournit une recommandation à transmettre côté serveur aux
générateurs après adaptation de leur contrat de validation ; ne pas ajouter
un champ inconnu au contexte actuel (certains services refusent les champs inconnus).
Les seuils sont une proposition à valider. Le niveau initial et le seuil de
déblocage des mondes restent inchangés. Tests : node --test
tests/difficulty.service.test.js tests/adaptive.service.test.js.
