# CurioFun — MCD et MLD

Schéma de référence : branche `feature/adaptive-learning-database`, catalogue V2, migration 006.

## MCD — associations et cardinalités

Cardinalités Merise : chaque borne désigne le nombre de participations d’une occurrence de l’entité indiquée. Les associations porteuses de données sont représentées sous forme d’entités associatives.

| Entité A | Association | Cardinalité A | Entité B | Cardinalité B |

|---|---|---|---|---|

| Parent | possède | 0,N | Enfant | 1,1 |

| Enfant | dispose de | 0,1 | Statistiques enfant | 1,1 |

| Enfant | passe | 0,1 | Test de niveau | 1,1 |

| Enfant | enregistre | 0,N | Présence quotidienne | 1,1 |

| Monde | regroupe | 0,N | Activité | 0,1 |

| Enfant | suit | 0,N | Progression activité | 1,1 |

| Activité | concerne | 0,N | Progression activité | 1,1 |

| Enfant | effectue | 0,N | Tentative activité | 1,1 |

| Activité | concerne | 0,N | Tentative activité | 1,1 |

| Enfant | obtient | 0,N | Attribution récompense | 1,1 |

| Récompense | attribuée | 0,N | Attribution récompense | 1,1 |

| Monde | définit | 0,N | Objectif pédagogique | 1,1 |

| Enfant | suit | 0,N | Progression monde | 1,1 |

| Monde | concerne | 0,N | Progression monde | 1,1 |

| Enfant | maîtrise | 0,N | Progression objectif | 1,1 |

| Objectif pédagogique | concerne | 0,N | Progression objectif | 1,1 |

| Enfant | reçoit | 0,N | Contenu pédagogique | 1,1 |

| Monde | concerne | 0,N | Contenu pédagogique | 1,1 |

| Contenu pédagogique | dérive de | 0,N | Contenu pédagogique | 0,1 |

| Contenu pédagogique | contient | 0,N | Question | 1,1 |

| Objectif pédagogique | évalue | 0,N | Question | 1,1 |

| Question | reçoit | 0,N | Tentative réponse | 1,1 |

| Enfant | répond | 0,N | Tentative réponse | 1,1 |



Les questions héritent de l’enfant, du monde et du niveau du contenu via la clé étrangère composite. Les tentatives référencent une question du même enfant.

## MLD — 17 relations

PK = clé primaire ; FK = clé étrangère ; UQ = unicité.

### `parents`

**id**, name, email, password_hash, created_at

- PK : id

- UQ : (email)

### `children`

**id**, parent_id, nickname, pin_hash, school_year, avatar, pet, profile_completed, helper_language, created_at

- PK : id

- FK : (parent_id) → parents(id)

- UQ : (nickname)

### `worlds`

**id**, title, sort_order, active

- PK : id

### `activities`

**id**, world_id, title, kind, question_count, active

- PK : id

- FK : (world_id) → worlds(id)

### `progress`

**child_id**, **activity_id**, score, status, updated_at

- PK : child_id, activity_id

- FK : (child_id) → children(id) ; (activity_id) → activities(id)

### `attempts`

**id**, child_id, activity_id, attempt_key, score, status, created_at

- PK : id

- FK : (child_id) → children(id) ; (activity_id) → activities(id)

- UQ : (child_id,attempt_key)

### `child_stats`

**child_id**, english_level, lumi_level, stars, xp, gems, streak, version, updated_at

- PK : child_id

- FK : (child_id) → children(id)

### `rewards`

**id**, title, kind

- PK : id

### `child_rewards`

**child_id**, **reward_id**, awarded_at

- PK : child_id, reward_id

- FK : (child_id) → children(id) ; (reward_id) → rewards(id)

### `daily_presence`

**child_id**, **activity_date**

- PK : child_id, activity_date

- FK : (child_id) → children(id)

### `level_test_results`

**id**, child_id, english_level, cefr, score, max_score, strengths, weaknesses, feedback, skill_results, created_at

- PK : id

- FK : (child_id) → children(id)

- UQ : (child_id)

### `world_objectives`

**id**, world_id, english_level, title, category, description, is_required, active

- PK : id

- FK : (world_id) → worlds(id)

- UQ : (id,world_id,english_level)

### `child_world_progress`

**child_id**, **world_id**, status, mastery_percentage, unlocked_at, completed_at, updated_at

- PK : child_id, world_id

- FK : (child_id) → children(id) ; (world_id) → worlds(id)

### `child_objective_progress`

**child_id**, **objective_id**, total_answers, correct_answers, incorrect_answers, mastery_percentage, is_mastered, updated_at

- PK : child_id, objective_id

- FK : (child_id) → children(id) ; (objective_id) → world_objectives(id)

### `generated_contents`

**id**, child_id, world_id, parent_content_id, english_level, content_type, title, content, source, created_at

- PK : id

- FK : (child_id) → children(id) ; (world_id) → worlds(id) ; (parent_content_id,child_id,world_id,english_level) → generated_contents(id,child_id,world_id,english_level)

- UQ : (id,child_id,world_id,english_level)

### `generated_questions`

**id**, content_id, objective_id, child_id, world_id, english_level, question, options, correct_option_id, explanation, difficulty, sort_order

- PK : id

- FK : (content_id,child_id,world_id,english_level) → generated_contents(id,child_id,world_id,english_level) ; (objective_id,world_id,english_level) → world_objectives(id,world_id,english_level)

- UQ : (id,child_id) ; (content_id,sort_order)

### `question_attempts`

**id**, child_id, question_id, attempt_key, selected_option_id, is_correct, answered_at

- PK : id

- FK : (child_id) → children(id) ; (question_id,child_id) → generated_questions(id,child_id)

- UQ : (child_id,question_id,attempt_key)

## Limites et règles métier

Le catalogue V2 est versionné par identifiant ; les anciens objectifs restent référencés mais inactifs. Les règles de maîtrise, le recalcul des mondes et la validité sémantique des réponses ne sont pas garantis par les seules clés SQL. Le modèle décrit le schéma fourni, et non l’état de la branche commune.