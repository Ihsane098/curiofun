# CurioFun — Dictionnaire des données

Référence : `BACKEND/database/schema.sql` transmis par l’équipe, branche `feature/adaptive-learning-database`, catalogue migration 006 (commit 3fc6c24). MySQL 8.0.16+, InnoDB, utf8mb4. Documentation descriptive : aucune modification SQL.

## Conventions

- PK : clé primaire ; FK : clé étrangère ; UQ : unicité ; NULL : valeur absente autorisée. Les contraintes de table sont listées séparément, notamment les clés composées.
- Les valeurs par défaut et les contraintes de colonne sont reproduites dans leur notation SQL. Les index indiqués sont ceux explicitement déclarés dans le schéma, complétés par l’index de présence issu de la migration 001 (déjà vérifié localement).
- Les empreintes de mots de passe et PIN ne sont pas des secrets en clair. Les corrections des questions sont des données internes.

## 1. `parents` — Comptes parents

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant du parent |
| `name` | `VARCHAR(80)` | Non | — | Nom affiché |
| `email` | `VARCHAR(254)` | Non | `UNIQUE` | Adresse de connexion |
| `password_hash` | `VARCHAR(255)` | Non | — | Empreinte du mot de passe |
| `created_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de création |

## 2. `children` — Profils enfants

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant enfant |
| `parent_id` | `INT UNSIGNED` | Non | — | Parent responsable |
| `nickname` | `VARCHAR(60)` | Non | — | Pseudonyme unique |
| `pin_hash` | `VARCHAR(255)` | Non | — | Empreinte du PIN |
| `school_year` | `TINYINT UNSIGNED` | Non | `CHECK (school_year BETWEEN 4 AND 6)` | Année scolaire (4 à 6) |
| `avatar` | `VARCHAR(80)` | Non | `DEFAULT 'lumi'` | Avatar choisi |
| `pet` | `ENUM('Pip','Sparky')` | Oui | — | Compagnon sélectionné |
| `profile_completed` | `BOOLEAN` | Non | `DEFAULT FALSE CHECK (profile_completed IN (0,1))` | Profil complété |
| `helper_language` | `ENUM('fr','ar','es','en')` | Non | `DEFAULT 'fr'` | Langue d’aide |
| `created_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de création |

**Contraintes et index de table**

- `UNIQUE KEY uq_children_nickname (nickname)`
- `INDEX idx_children_parent (parent_id)`
- `CONSTRAINT fk_children_parent FOREIGN KEY(parent_id) REFERENCES parents(id)`

## 3. `worlds` — Catalogue des mondes

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `VARCHAR(64)` | Non | `PRIMARY KEY` | Identifiant stable du monde |
| `title` | `VARCHAR(120)` | Non | — | Nom du monde |
| `sort_order` | `SMALLINT UNSIGNED` | Non | — | Ordre pédagogique |
| `active` | `BOOLEAN` | Non | `DEFAULT TRUE` | Visibilité dans le catalogue |

## 4. `activities` — Catalogue des activités

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `VARCHAR(64)` | Non | `PRIMARY KEY` | Identifiant activité |
| `world_id` | `VARCHAR(64)` | Oui | — | Monde associé, éventuellement absent |
| `title` | `VARCHAR(120)` | Non | — | Titre activité |
| `kind` | `ENUM('placement','quiz','speaking','drill','final')` | Non | — | Type d’activité |
| `question_count` | `SMALLINT UNSIGNED` | Oui | `CHECK(question_count > 0)` | Nombre prévu de questions |
| `active` | `BOOLEAN` | Non | `DEFAULT TRUE` | Activité disponible |

**Contraintes et index de table**

- `INDEX idx_activities_world (world_id)`
- `CONSTRAINT fk_activities_world FOREIGN KEY(world_id) REFERENCES worlds(id)`

## 5. `progress` — État courant des activités

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | — | Enfant concerné |
| `activity_id` | `VARCHAR(64)` | Non | — | Activité concernée |
| `score` | `DECIMAL(5,2)` | Non | `CHECK(score BETWEEN 0 AND 100)` | Score normalisé |
| `status` | `ENUM('not_started','in_progress','completed')` | Non | — | État de réalisation |
| `updated_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Dernière modification |

**Contraintes et index de table**

- `PRIMARY KEY(child_id,activity_id)`
- `CONSTRAINT fk_progress_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_progress_activity FOREIGN KEY(activity_id) REFERENCES activities(id)`

## 6. `attempts` — Historique des activités

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant tentative |
| `child_id` | `INT UNSIGNED` | Non | — | Enfant auteur |
| `activity_id` | `VARCHAR(64)` | Non | — | Activité évaluée |
| `attempt_key` | `VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin` | Non | — | Clé stable de soumission |
| `score` | `DECIMAL(5,2)` | Non | `CHECK(score BETWEEN 0 AND 100)` | Score normalisé |
| `status` | `ENUM('not_started','in_progress','completed')` | Non | — | État à la tentative |
| `created_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de tentative |

**Contraintes et index de table**

- `UNIQUE KEY uq_attempt (child_id,attempt_key)`
- `INDEX idx_attempt_activity (child_id,activity_id,created_at)`
- `CONSTRAINT fk_attempt_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_attempt_activity FOREIGN KEY(activity_id) REFERENCES activities(id)`

## 7. `child_stats` — Statistiques et récompenses cumulées

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | `PRIMARY KEY` | Enfant concerné |
| `english_level` | `VARCHAR(40)` | Oui | — | Niveau anglais mémorisé |
| `lumi_level` | `INT UNSIGNED` | Non | `DEFAULT 1 CHECK(lumi_level >= 1)` | Niveau de Lumi |
| `stars` | `INT UNSIGNED` | Non | `DEFAULT 0` | Nombre d’étoiles |
| `xp` | `INT UNSIGNED` | Non | `DEFAULT 0` | Points d’expérience |
| `gems` | `INT UNSIGNED` | Non | `DEFAULT 0` | Nombre de gemmes |
| `streak` | `INT UNSIGNED` | Non | `DEFAULT 0` | Série de présence |
| `version` | `INT UNSIGNED` | Non | `DEFAULT 0` | Version des statistiques |
| `updated_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Dernière modification |

**Contraintes et index de table**

- `CONSTRAINT fk_stats_child FOREIGN KEY(child_id) REFERENCES children(id)`

## 8. `rewards` — Catalogue des récompenses

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `VARCHAR(64)` | Non | `PRIMARY KEY` | Identifiant récompense |
| `title` | `VARCHAR(120)` | Non | — | Nom récompense |
| `kind` | `ENUM('trophy','badge','cosmetic')` | Non | — | Nature de récompense |

## 9. `child_rewards` — Récompenses attribuées

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | — | Enfant récompensé |
| `reward_id` | `VARCHAR(64)` | Non | — | Récompense obtenue |
| `awarded_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date d’attribution |

**Contraintes et index de table**

- `PRIMARY KEY(child_id,reward_id)`
- `CONSTRAINT fk_cr_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_cr_reward FOREIGN KEY(reward_id) REFERENCES rewards(id)`

## 10. `daily_presence` — Présences quotidiennes

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | — | Enfant présent |
| `activity_date` | `DATE` | Non | — | Jour de présence |

**Contraintes et index de table**

- `PRIMARY KEY(child_id,activity_date)`
- `CONSTRAINT fk_presence_child FOREIGN KEY(child_id) REFERENCES children(id)`

Index supplémentaire : `idx_presence_date` (migration 001, hors définition initiale du schéma).

## 11. `level_test_results` — Résultat du positionnement

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant résultat |
| `child_id` | `INT UNSIGNED` | Non | — | Enfant évalué |
| `english_level` | `ENUM('Starter','Explorer','Adventurer')` | Non | — | Niveau attribué |
| `cefr` | `ENUM('A1','A1+','A2')` | Non | — | Niveau de référence |
| `score` | `SMALLINT UNSIGNED` | Non | — | Points obtenus |
| `max_score` | `SMALLINT UNSIGNED` | Non | — | Maximum possible |
| `strengths` | `JSON` | Non | — | Points forts (JSON) |
| `weaknesses` | `JSON` | Non | — | Points faibles (JSON) |
| `feedback` | `TEXT` | Non | — | Retour pédagogique |
| `skill_results` | `JSON` | Oui | `CHECK (skill_results IS NULL OR JSON_TYPE(skill_results)='OBJECT')` | Détail par compétence (objet JSON facultatif) |
| `created_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de résultat |

**Contraintes et index de table**

- `CHECK (max_score > 0 AND score <= max_score)`
- `UNIQUE KEY uq_level_result_child (child_id)`
- `CONSTRAINT fk_level_results_child FOREIGN KEY (child_id) REFERENCES children(id)`

## 12. `world_objectives` — Catalogue des objectifs

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `VARCHAR(64)` | Non | `PRIMARY KEY` | Identifiant versionné de l’objectif |
| `world_id` | `VARCHAR(64)` | Non | — | Monde concerné |
| `english_level` | `ENUM('Starter','Explorer','Adventurer')` | Non | — | Niveau visé |
| `title` | `VARCHAR(120)` | Non | — | Intitulé |
| `category` | `ENUM('Vocabulary','Grammar','Reading','Speaking')` | Non | — | Compétence évaluée |
| `description` | `TEXT` | Non | — | Critère pédagogique |
| `is_required` | `BOOLEAN` | Non | `DEFAULT TRUE CHECK(is_required IN (0,1))` | Objectif obligatoire |
| `active` | `BOOLEAN` | Non | `DEFAULT TRUE CHECK(active IN (0,1))` | Objectif utilisable dans le catalogue courant |

**Contraintes et index de table**

- `UNIQUE KEY uq_wo_scope (id,world_id,english_level)`
- `INDEX idx_wo_catalogue (world_id,english_level,active,is_required)`
- `CONSTRAINT fk_wo_world FOREIGN KEY(world_id) REFERENCES worlds(id)`

## 13. `child_world_progress` — Progression par monde

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | — | Enfant concerné |
| `world_id` | `VARCHAR(64)` | Non | — | Monde concerné |
| `status` | `ENUM('locked','unlocked','in_progress','completed')` | Non | `DEFAULT 'locked'` | État du monde pour cet enfant |
| `mastery_percentage` | `DECIMAL(5,2)` | Non | `DEFAULT 0 CHECK(mastery_percentage BETWEEN 0 AND 100)` | Pourcentage de maîtrise stocké |
| `unlocked_at` | `TIMESTAMP` | Oui | `DEFAULT NULL` | Date de déverrouillage |
| `completed_at` | `TIMESTAMP` | Oui | `DEFAULT NULL` | Date d’achèvement |
| `updated_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Dernière modification |

**Contraintes et index de table**

- `PRIMARY KEY(child_id,world_id)`
- `CONSTRAINT fk_cwp_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_cwp_world FOREIGN KEY(world_id) REFERENCES worlds(id)`

## 14. `child_objective_progress` — Progression par objectif

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `child_id` | `INT UNSIGNED` | Non | — | Enfant concerné |
| `objective_id` | `VARCHAR(64)` | Non | — | Objectif évalué |
| `total_answers` | `INT UNSIGNED` | Non | `DEFAULT 0` | Nombre total de réponses |
| `correct_answers` | `INT UNSIGNED` | Non | `DEFAULT 0` | Nombre de réponses correctes |
| `incorrect_answers` | `INT UNSIGNED` | Non | `DEFAULT 0` | Nombre de réponses incorrectes |
| `mastery_percentage` | `DECIMAL(5,2)` | Non | `DEFAULT 0 CHECK(mastery_percentage BETWEEN 0 AND 100)` | Pourcentage de maîtrise stocké |
| `is_mastered` | `BOOLEAN` | Non | `DEFAULT FALSE CHECK(is_mastered IN (0,1))` | Indicateur de maîtrise |
| `updated_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Dernière modification |

**Contraintes et index de table**

- `PRIMARY KEY(child_id,objective_id)`
- `CHECK(total_answers=correct_answers+incorrect_answers)`
- `CONSTRAINT fk_cop_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_cop_objective FOREIGN KEY(objective_id) REFERENCES world_objectives(id)`

## 15. `generated_contents` — Contenus pédagogiques

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant du contenu |
| `child_id` | `INT UNSIGNED` | Non | — | Enfant destinataire |
| `world_id` | `VARCHAR(64)` | Non | — | Monde pédagogique |
| `parent_content_id` | `INT UNSIGNED` | Oui | — | Contenu parent facultatif |
| `english_level` | `ENUM('Starter','Explorer','Adventurer')` | Non | — | Niveau ciblé |
| `content_type` | `ENUM('lesson','exercise','story')` | Non | — | Nature du contenu |
| `title` | `VARCHAR(160)` | Non | — | Titre du contenu |
| `content` | `JSON` | Non | `CHECK(JSON_TYPE(content)='OBJECT')` | Objet JSON de contenu pédagogique |
| `source` | `ENUM('ai','fallback')` | Non | — | Origine du contenu |
| `created_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de création |

**Contraintes et index de table**

- `UNIQUE KEY uq_gc_scope (id,child_id,world_id,english_level)`
- `INDEX idx_gc_resume (child_id,world_id,english_level,content_type,created_at)`
- `CONSTRAINT fk_gc_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_gc_world FOREIGN KEY(world_id) REFERENCES worlds(id)`
- `CONSTRAINT fk_gc_parent FOREIGN KEY(parent_content_id,child_id,world_id,english_level) REFERENCES generated_contents(id,child_id,world_id,english_level)`

## 16. `generated_questions` — Questions et corrections

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant question |
| `content_id` | `INT UNSIGNED` | Non | — | Contenu associé |
| `objective_id` | `VARCHAR(64)` | Non | — | Objectif évalué |
| `child_id` | `INT UNSIGNED` | Non | — | Enfant destinataire |
| `world_id` | `VARCHAR(64)` | Non | — | Monde associé |
| `english_level` | `ENUM('Starter','Explorer','Adventurer')` | Non | — | Niveau associé |
| `question` | `TEXT` | Non | — | Énoncé |
| `options` | `JSON` | Non | `CHECK(JSON_TYPE(options)='ARRAY' AND JSON_LENGTH(options)>=2)` | Liste JSON des choix |
| `correct_option_id` | `VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin` | Non | — | Identifiant du choix correct |
| `explanation` | `TEXT` | Non | — | Explication de la correction |
| `difficulty` | `ENUM('easy','medium','hard')` | Non | — | Difficulté |
| `sort_order` | `SMALLINT UNSIGNED` | Non | `CHECK(sort_order>=1)` | Position dans le contenu |

**Contraintes et index de table**

- `UNIQUE KEY uq_gq_child (id,child_id)`
- `UNIQUE KEY uq_gq_order (content_id,sort_order)`
- `INDEX idx_gq_objective (objective_id,id)`
- `INDEX idx_gq_child_objective (child_id,objective_id)`
- `CONSTRAINT fk_gq_content FOREIGN KEY(content_id,child_id,world_id,english_level) REFERENCES generated_contents(id,child_id,world_id,english_level)`
- `CONSTRAINT fk_gq_objective FOREIGN KEY(objective_id,world_id,english_level) REFERENCES world_objectives(id,world_id,english_level)`

## 17. `question_attempts` — Historique des réponses

| Colonne | Type SQL | NULL autorisé | Contraintes et défaut | Signification |
|---|---|:---:|---|---|
| `id` | `INT UNSIGNED` | Non | `AUTO_INCREMENT PRIMARY KEY` | Identifiant tentative |
| `child_id` | `INT UNSIGNED` | Non | — | Enfant répondant |
| `question_id` | `INT UNSIGNED` | Non | — | Question évaluée |
| `attempt_key` | `VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin` | Non | — | Clé stable de soumission |
| `selected_option_id` | `VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin` | Non | — | Choix sélectionné |
| `is_correct` | `BOOLEAN` | Non | `CHECK(is_correct IN (0,1))` | Résultat de la correction |
| `answered_at` | `TIMESTAMP` | Non | `DEFAULT CURRENT_TIMESTAMP` | Date de réponse |

**Contraintes et index de table**

- `UNIQUE KEY uq_qa_submission (child_id,question_id,attempt_key)`
- `INDEX idx_qa_history (child_id,answered_at)`
- `INDEX idx_qa_question (question_id,child_id)`
- `CONSTRAINT fk_qa_child FOREIGN KEY(child_id) REFERENCES children(id)`
- `CONSTRAINT fk_qa_question FOREIGN KEY(question_id,child_id) REFERENCES generated_questions(id,child_id)`

## Règles métier à distinguer des contraintes SQL

- Le catalogue V2 comprend 72 objectifs actifs, dont 60 obligatoires, et conserve les 72 anciens objectifs désactivés. Une requête pédagogique courante filtre `active = 1`.
- Les scores et pourcentages sont bornés à 0–100 là où le schéma l’impose ; le calcul des pourcentages, la maîtrise et le déverrouillage ne sont pas automatisés par les tables.
- La clé étrangère composée d’une question garantit la cohérence enfant/monde/niveau avec le contenu et monde/niveau avec l’objectif. Elle ne garantit pas que l’objectif est actif ni que le texte évalue réellement cet objectif.
- La base impose l’unicité du résultat de placement par enfant, mais ne vérifie pas la correspondance entre `english_level` et `cefr`.
- Les choix JSON comportent au moins deux éléments ; la présence du choix correct ou sélectionné dans cette liste et la cohérence de `is_correct` ne sont pas garanties par une contrainte SQL.
- Les données de progression historiques restent attachées à l’ancien identifiant lors de la migration 006. Un éventuel recalcul de la progression globale doit être coordonné.
- Les contenus JSON et les champs de statistiques ne doivent pas être considérés comme des données calculées ou validées intégralement par MySQL.

**Périmètre : 17 tables, 117 colonnes documentées.** Les types et contraintes sont ceux du schéma transmis ; aucun audit en direct de la base commune n’a été effectué.
