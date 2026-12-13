# Alignement backend avec le catalogue pédagogique MySQL 006 (rev2)

## Source de vérité et statut

La référence du catalogue est la migration `006_pedagogical_catalogue_rev2.sql`, préparée dans la branche `feature/adaptive-learning-database`.

La migration crée **72 nouveaux objectifs actifs** identifiés par le suffixe `-rev2`, conserve les 72 anciens identifiants pour l'historique et désactive ces anciennes lignes. Cette branche backend n'exécute pas la migration et ne modifie pas la base partagée : son application reste sous la responsabilité de la responsable MySQL, après validation et sauvegarde.

Ne pas fusionner ni déployer le backend rev2 sur une base qui n'a pas encore reçu la migration 006.

## Structure vérifiée de la migration

- 4 mondes : `prairie-soleil`, `cascade-cristal`, `sommets-etoiles`, `chateau-nuages`.
- 3 niveaux : `Starter`, `Explorer`, `Adventurer`.
- 6 objectifs par monde et niveau : `v1-rev2`, `v2-rev2`, `g1-rev2`, `g2-rev2`, `r1-rev2`, `s1-rev2`.
- Catégories : v1/v2 = Vocabulary, g1/g2 = Grammar, r1 = Reading, s1 = Speaking.
- Répartition : 18 objectifs par monde, 24 par niveau, 24 Vocabulary, 24 Grammar, 12 Reading, 12 Speaking.

Les 72 IDs SQL ont été comparés au générateur d'identifiants du backend : 72 uniques, aucun ID manquant ou supplémentaire et aucune incohérence catégorie/suffixe dans le fichier de migration examiné.

## Règles d'identifiants et de validation backend

Le module `data/objective-catalog.js` distingue désormais :
- le suffixe logique employé par les contenus de secours (`r1`, `g1`, etc.) ;
- le suffixe SQL canonique (`r1-rev2`, `g1-rev2`, etc.).

`objectiveIdFor(worldId, level, suffix)` accepte les deux formes de suffixe et retourne toujours le nouvel ID SQL rev2.

`validateObjective()` vérifie :
1. que l'ID appartient au monde et au niveau transmis ;
2. que l'ID figure dans les 72 identifiants actifs rev2 ;
3. que la catégorie MySQL correspond au suffixe SQL.

La validation ne compare plus mot à mot le titre ou la description d'un objectif à une liste de mots-clés de son monde. Cette vérification créait des faux rejets pour des compétences correctement rattachées en SQL, par exemple les demandes polies, les recommandations ou les structures grammaticales. Le thème est vérifié au niveau du sujet global de génération ; le périmètre d'un objectif individuel est garanti par world_id, english_level, id et category.

## Histoires de secours et compétences Reading

Les 36 questions des 12 histoires de secours utilisent maintenant explicitement `objectiveSuffix: "r1-rev2"` et sont reliées à l'objectif Reading exact du monde et du niveau.

Les textes ont été revus en fonction des compétences Reading V2 :
- Prairie : description courte d'animal, habitat/nourriture/habitudes, récit avec cause et conséquence.
- Cascade : bulletin météo simple, prévision avec jour/tenue, comparaison de deux prévisions et justification d'un choix.
- Sommets : dialogue sur les émotions (Starter), demande/réponse entre amis (Explorer), dialogue avec résolution (Adventurer).
- Château : mini-récit de révision, aventure avec lieu/météo/émotion/action, récit de synthèse avec enchaînement logique.

## Explications de secours

Les trois explications de secours existantes sont maintenant indexées par :
- `prairie-soleil-explorer-g1-rev2` : habitudes au présent simple, y compris -s/-es/-ies ;
- `prairie-soleil-explorer-v1-rev2` : animaux et habitats ;
- `prairie-soleil-explorer-r1-rev2` : repérer le lieu, la nourriture et les habitudes dans un texte.

La banque reste volontairement limitée à ces notions relues. Pour les autres objectifs, si Groq est indisponible, le service conserve l'erreur contrôlée `NO_EXPLANATION_FALLBACK` au lieu de fournir une explication hors sujet.

## Tests ajoutés ou actualisés

- Test exhaustif des 72 IDs et de leur catégorie ;
- validation de 15 objectifs dont le libellé ne contient pas le mot-clé du monde ;
- rejet des anciens IDs, des IDs hors périmètre et des catégories incorrectes ;
- test des associations Reading des histoires de secours ;
- vérification des dialogues, des comparaisons de prévisions et des textes de révision ;
- vérification des trois clés et contenus d'explication rev2.

Lancer les tests depuis `BACKEND` avec `npm test` (ou le script Node `--test` défini dans `package.json`).

## Coordination d'intégration

La migration 006 doit être approuvée et appliquée par la responsable MySQL. Après confirmation de son application, lancer les tests d'intégration contre cette base et vérifier que les anciennes lignes sont inactives et les 72 nouvelles lignes actives.

Le fichier `OBJECTIVE-WORLD-ALIGNMENT.proposed.sql` est obsolète et ne doit plus être exécuté ; la migration 006 est le nouveau document de référence.
