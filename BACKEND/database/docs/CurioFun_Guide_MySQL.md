# CurioFun — Guide d'installation et de validation MySQL

**Version :** catalogue pédagogique V2, migrations 001 à 006 · 12 décembre 2026
**Périmètre :** base relationnelle uniquement. Branche `feature/adaptive-learning-database`, correction de catalogue `3fc6c24` (PR #8). L'intégration dans la branche commune reste à confirmer.

## 1. Architecture et prérequis

MySQL 8.0.16 ou supérieur pour le schéma SQL (8.0.19 ou supérieur recommandé au minimum pour le backend intégré) (InnoDB, `utf8mb4`, contraintes CHECK appliquées), client `mysql`, Git, Node.js compatible avec les outils de test du dépôt. Les commandes suivantes sont prévues pour macOS/zsh, depuis `BACKEND/`. Aucune clé Groq ni serveur HTTP n'est nécessaire aux vérifications SQL.

La base comporte 17 tables :

- Comptes : `parents`, `children`, `child_stats`.
- Activités historiques : `worlds`, `activities`, `progress`, `attempts`.
- Récompenses et présence : `rewards`, `child_rewards`, `daily_presence`.
- Placement : `level_test_results`.
- Apprentissage adaptatif : `world_objectives`, `child_world_progress`, `child_objective_progress`, `generated_contents`, `generated_questions`, `question_attempts`.

Consulter [MCD/MLD (PDF)](CurioFun_MCD_MLD.pdf), [MCD/MLD (Markdown)](CurioFun_MCD_MLD.md), [dictionnaire des données](CurioFun_dictionnaire_donnees.md) et [contrat adaptatif](../../ADAPTIVE_DATABASE.md).

## 2. Installation vierge de démonstration (reproductible)

Utiliser uniquement un serveur MySQL **local**. Ne pas employer `--force`. Les mots de passe sont saisis au prompt, jamais dans les commandes ni dans Git. Vérifier la version et l'identité du serveur :

```sh
mysql --version
mysql -h 127.0.0.1 -P 3306 -u root -p -e 'SELECT VERSION(), @@hostname, @@port;'
```

Ordre d'installation : `database/schema.sql`, migrations 001 à 006, puis `database/seed.sql`. Le générateur `prepare-test-sql.js` assemble cet ordre et cible normalement `curiofun_test`. Le bloc suivant en fait une copie isolée, sans modifier le dépôt et sans exécuter de SQL :

```sh
(
set -e
set -o pipefail
tmpdir=$(mktemp -d)
trap 'rm -rf "$tmpdir"' EXIT
cp database/schema.sql database/seed.sql database/prepare-test-sql.js "$tmpdir/"
cp -R database/migrations "$tmpdir/"
node "$tmpdir/prepare-test-sql.js"
sed -e 's/curiofun_test/curiofun_demo_test/g' \
    -e 's/^CREATE DATABASE IF NOT EXISTS /CREATE DATABASE /' \
    "$tmpdir/test-setup.local.sql" > /tmp/curiofun_demo_install.sql
grep -nE '^(CREATE DATABASE|USE )' /tmp/curiofun_demo_install.sql
)
```

Vérifier que toutes les destinations sont `curiofun_demo_test` et que cette base n'existe pas :

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p -e "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='curiofun_demo_test';"
```

Si la base existe déjà, ne pas la supprimer ou relancer l'installation. Si elle a déjà été peuplée avec le jeu de démonstration, passer directement aux requêtes de lecture. Sinon, vérifier son contenu avant toute décision. Pour une base absente uniquement :

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p < /tmp/curiofun_demo_install.sql
```

Arrêter à la première erreur ; les DDL MySQL peuvent avoir des commits implicites. Vérifier :

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p curiofun_demo_test -e "SHOW TABLES; SELECT active,COUNT(*) AS total,SUM(is_required) AS obligatoires FROM world_objectives GROUP BY active; SELECT COUNT(*) AS mondes_actifs FROM worlds WHERE active=1;"
```

Attendus : 17 tables, 4 mondes actifs, 72 objectifs actifs (60 obligatoires), 72 anciens objectifs inactifs (60 anciennement obligatoires). Chaque couple monde/niveau contient 6 objectifs actifs dont 5 obligatoires.

## 3. Données fictives et présentation

Les scripts `database/demo_seed.sql` et `database/demo_queries.sql` ciblent explicitement `curiofun_demo_test`. Ils sont indépendants du seed pédagogique normal et ne doivent jamais être importés dans la base partagée. `demo_seed.sql` est à exécuter une seule fois sur une base vierge déjà initialisée ; le contrôle initial exige notamment l'absence de parents et le catalogue V2 complet. Ne pas employer `--force`.

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p curiofun_demo_test < database/demo_seed.sql
mysql -h 127.0.0.1 -P 3306 -u root -p curiofun_demo_test < database/demo_queries.sql
```

Le second script est en lecture seule et peut être rejoué. Il présente les profils et niveaux, le catalogue actif, la progression, les cours et exercices, les taux de réussite, les compteurs par objectif, la cohérence des agrégats et les versions du catalogue. Q8 doit renvoyer zéro ligne sur ce jeu fictif (aucune divergence des compteurs).

| Donnée | Attendu et observé |
|---|---:|
| Parents | 2 |
| Enfants / résultats de placement | 3 / 3 |
| Cours / séries d'exercices | 6 / 6 |
| Questions / tentatives | 30 / 45 |
| Progressions par objectif / monde | 15 / 12 |

| Profil fictif | Niveau | Réponses correctes | Maîtrise de Forêt Verte |
|---|---|---:|---:|
| Demo-Lina | Starter (A1) | 7/15 (46,67 %) | 0 % |
| Demo-Noah | Explorer (A1+) | 13/15 (86,67 %) | 0 % |
| Demo-Maya | Adventurer (A2) | 15/15 (100 %) | 0 % |

Les trois profils restent dans Forêt Verte et Cascade Bleue demeure verrouillée. Les contenus de démonstration sont formatifs (`assessmentEligible=false`). Leurs tentatives sont conservées mais exclues des preuves de maîtrise. Le backend exige au moins quatre bonnes réponses parmi les cinq dernières questions distinctes admissibles. Ce jeu SQL ne démontre pas une exécution réelle du moteur de déverrouillage. Le taux de réussite brut n'est pas la proportion d'objectifs maîtrisés. Les profils ont des identifiants de connexion volontairement invalides ; les contenus ont été rédigés manuellement et portent `source=fallback` conformément à l'ENUM disponible. Aucun appel IA n'a été réalisé. Ces données illustrent le stockage relationnel, pas un parcours API complet. La politique des contenus admissibles reste à finaliser avec l'équipe backend.

## 4. Migration d'une base existante

Sur une base déjà à la version 005, l'équipe doit valider le catalogue, arrêter les écritures, confirmer la destination, vérifier les migrations déjà appliquées, et sauvegarder avant toute application. Ne pas lancer `schema.sql` à la place d'une migration. Si des migrations antérieures manquent, les appliquer dans l'ordre après vérification. Ne pas appliquer en parallèle `OBJECTIVE-WORLD-ALIGNMENT.proposed.sql` : c'est une proposition concurrente pour le même problème.

Exemple **uniquement après autorisation**, si la base commune est effectivement `curiofun` et que le serveur ciblé a été vérifié :

```sh
umask 077
mkdir -p "$HOME/curiofun-backups"
backup="$HOME/curiofun-backups/curiofun-before-006-$(date +%Y%m%d-%H%M%S).sql"
mysqldump -h 127.0.0.1 -P 3306 -u root -p --single-transaction --set-gtid-purged=OFF --databases curiofun > "$backup" && test -s "$backup" && echo "Sauvegarde : $backup"
```

Vérifier la réussite de la sauvegarde et sa restaurabilité dans un environnement isolé avant de poursuivre. Adapter hôte, port et compte si la base commune est ailleurs ; ne pas transmettre une sauvegarde contenant des données personnelles. Une fois les préconditions satisfaites :

```sh
grep -n '^USE ' database/migrations/006_pedagogical_catalogue_rev2.sql
mysql -h 127.0.0.1 -P 3306 -u root -p curiofun < database/migrations/006_pedagogical_catalogue_rev2.sql
mysql -h 127.0.0.1 -P 3306 -u root -p curiofun -e "SELECT active,COUNT(*) AS total FROM world_objectives GROUP BY active;"
```

La migration 006 ajoute les identifiants `-rev2` et désactive les 72 anciens objectifs sans les supprimer ni changer leur signification. Elle ne transfère pas la maîtrise. Les lectures du catalogue courant doivent filtrer `active=1`. Le recalcul des agrégats de monde et le traitement des accès déjà acquis nécessitent une décision d'équipe ; les historiques ne doivent pas être effacés. Une réexécution n'écrase pas les lignes V2 déjà présentes : si des données divergent, il faut les examiner plutôt que compter sur une réexécution pour les réparer.

## 5. Vérifications et résultats locaux

Résultats observés sur le Mac de développement, 11–12 décembre 2026 :

| Vérification | Résultat |
|---|---|
| Installation MySQL vierge, migrations 001–006 et seed | Réussie |
| Tests initiaux de base / adaptatifs | 9/9 et 6/6 |
| Tests adaptatifs actualisés V2 | 6/6 |
| Première application 006 sur ancien catalogue | Réussie |
| Deux réexécutions 006 sur catalogue V2 | Aucun doublon supplémentaire, 72 actifs / 72 inactifs |
| Historique fictif préexistant | Cours, exercice, question, réponse, compteurs et anciens identifiants conservés |
| Maîtrise de l'ancien objectif | 100 % inchangé ; aucun transfert au nouvel objectif |
| Progression du monde dans ce scénario | 20 % inchangé |
| Jeu de démonstration et 9 requêtes | Exécutés sans erreur |
| Index | 45 index (17 primaires, 9 autres uniques, 19 non uniques) |

Les tests unitaires d'intégrité peuvent être relancés depuis `BACKEND`, après `npm ci` et préparation d'une **base de test isolée** `curiofun_test` avec le générateur `node database/prepare-test-sql.js` (il refuse d'écraser un fichier généré existant), puis import via MySQL CLI. Configurer `.env.test` localement et le compte de test limité à `curiofun_test.*`, avec SELECT, INSERT, UPDATE, DELETE nécessaires aux tests ; ne pas réutiliser le compte applicatif ou root pour exécuter les tests Node. Les tests de la branche ont des vérifications du nom de la base et du compte.

```sh
node --env-file=.env.test --test tests/database.test.js
node --env-file=.env.test --test tests/adaptive.test.js
```

Les 9 tests initiaux de base n'ont pas été relancés sur la nouvelle installation V2 dans les résultats communiqués ; les 6 tests adaptatifs V2 ont été exécutés avec une copie temporaire adaptée à `curiofun_install_test`. Pas de test de charge, d'audit de sécurité complet ou de validation du parcours web.

## 6. Index et plans d'exécution

Inventaire reproductible :

```sql
SELECT TABLE_NAME, INDEX_NAME,
       GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS colonnes,
       NON_UNIQUE
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'curiofun_demo_test'
GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
ORDER BY TABLE_NAME, INDEX_NAME;
```

| Requête EXPLAIN sur données fictives | Index choisi | Lignes estimées lors de la recherche |
|---|---|---:|
| Objectifs actifs et obligatoires du monde/niveau | idx_wo_catalogue | 5 |
| Progression des mondes par enfant | PRIMARY | 4 |
| Progression des objectifs par enfant | PRIMARY | 5 |
| Dernier cours d'un enfant, monde, niveau | idx_gc_resume (reverse) | 2 avant LIMIT |
| Historique des réponses par date | idx_qa_history (reverse) | 15 |
| Questions par enfant et objectif | idx_gq_objective | 2 avant filtre enfant |

Aucune de ces six recherches ne fait de parcours complet de table dans les plans observés. Les estimations ne sont pas des mesures de latence. Aucun ajout d'index n'est recommandé à ce stade ; la charge réelle n'a pas été mesurée. Les clés uniques composites servent aussi aux contraintes référentielles et à l'idempotence des tentatives ; ne pas les supprimer sur la seule base de leur apparente redondance.

## 7. Limites et règles d'exploitation

- Utiliser le compte applicatif à privilèges réduits (pas de DDL), un compte de test séparé et root uniquement pour les tâches d'administration locale. Ne jamais commiter `.env`, `.env.test`, mots de passe, clés ni sauvegardes réelles.
- Les clés étrangères composites protègent le périmètre enfant/monde/niveau des contenus et questions. Les contraintes SQL ne garantissent pas à elles seules la validité pédagogique, l'autorisation d'accès ou la cohérence de tous les JSON.
- Ne pas conserver de transcriptions vocales ou d'audio dans les JSON. Ne pas exposer les corrections avant soumission. Les agrégats et le déverrouillage relèvent des règles métier du backend ; aucun trigger ne les calcule automatiquement.
- Vérifier la fusion de la PR #8, appliquer la migration sur la base commune seulement après accord, contrôler les objectifs actifs et refaire les tests d'intégration avec l'équipe. Ce guide ne confirme pas que l'application complète est déployée ou fonctionnelle.
