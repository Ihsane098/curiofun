-- Installation initiale MySQL 8.0.16+ : aucune suppression de données.
CREATE DATABASE IF NOT EXISTS curiofun CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE curiofun;
CREATE TABLE IF NOT EXISTS parents (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(80) NOT NULL,
 email VARCHAR(254) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS children (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 parent_id INT UNSIGNED NOT NULL,
 nickname VARCHAR(60) NOT NULL,
 pin_hash VARCHAR(255) NOT NULL,
 school_year TINYINT UNSIGNED NOT NULL CHECK (school_year BETWEEN 4 AND 6),
 avatar VARCHAR(80) NOT NULL DEFAULT 'lumi',
 pet ENUM('Pip','Sparky') NULL,
 profile_completed BOOLEAN NOT NULL DEFAULT FALSE CHECK (profile_completed IN (0,1)),
 helper_language ENUM('fr','ar','es','en') NOT NULL DEFAULT 'fr',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_children_nickname (nickname),
 INDEX idx_children_parent (parent_id),
 CONSTRAINT fk_children_parent FOREIGN KEY(parent_id) REFERENCES parents(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS worlds (
 id VARCHAR(64) PRIMARY KEY,
 title VARCHAR(120) NOT NULL,
 sort_order SMALLINT UNSIGNED NOT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS activities (
 id VARCHAR(64) PRIMARY KEY,
 world_id VARCHAR(64) NULL,
 title VARCHAR(120) NOT NULL,
 kind ENUM('placement','quiz','speaking','drill','final') NOT NULL,
 question_count SMALLINT UNSIGNED NULL CHECK(question_count > 0),
 active BOOLEAN NOT NULL DEFAULT TRUE,
 INDEX idx_activities_world (world_id),
 CONSTRAINT fk_activities_world FOREIGN KEY(world_id) REFERENCES worlds(id)
) ENGINE=InnoDB;
-- Etat actuel : une ligne par enfant et activité. Score normalisé de 0 à 100.
CREATE TABLE IF NOT EXISTS progress (
 child_id INT UNSIGNED NOT NULL,
 activity_id VARCHAR(64) NOT NULL,
 score DECIMAL(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100),
 status ENUM('not_started','in_progress','completed') NOT NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(child_id,activity_id),
 CONSTRAINT fk_progress_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_progress_activity FOREIGN KEY(activity_id) REFERENCES activities(id)
) ENGINE=InnoDB;
-- Historique : identifiant de tentative stable pour éviter les doubles envois.
CREATE TABLE IF NOT EXISTS attempts (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 child_id INT UNSIGNED NOT NULL,
 activity_id VARCHAR(64) NOT NULL,
 attempt_key VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 score DECIMAL(5,2) NOT NULL CHECK(score BETWEEN 0 AND 100),
 status ENUM('not_started','in_progress','completed') NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_attempt (child_id,attempt_key),
 INDEX idx_attempt_activity (child_id,activity_id,created_at),
 CONSTRAINT fk_attempt_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_attempt_activity FOREIGN KEY(activity_id) REFERENCES activities(id)
) ENGINE=InnoDB;
-- Les valeurs sont calculées par Doha, pas par la couche SQL.
CREATE TABLE IF NOT EXISTS child_stats (
 child_id INT UNSIGNED PRIMARY KEY,
 english_level VARCHAR(40) NULL,
 lumi_level INT UNSIGNED NOT NULL DEFAULT 1 CHECK(lumi_level >= 1),
 stars INT UNSIGNED NOT NULL DEFAULT 0,
 xp INT UNSIGNED NOT NULL DEFAULT 0,
 gems INT UNSIGNED NOT NULL DEFAULT 0,
 streak INT UNSIGNED NOT NULL DEFAULT 0,
 version INT UNSIGNED NOT NULL DEFAULT 0,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_stats_child FOREIGN KEY(child_id) REFERENCES children(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS rewards (
 id VARCHAR(64) PRIMARY KEY,
 title VARCHAR(120) NOT NULL,
 kind ENUM('trophy','badge','cosmetic') NOT NULL
) ENGINE=InnoDB;
-- Récompenses non répétables. Les monnaies répétables sont dans child_stats.
CREATE TABLE IF NOT EXISTS child_rewards (
 child_id INT UNSIGNED NOT NULL,
 reward_id VARCHAR(64) NOT NULL,
 awarded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(child_id,reward_id),
 CONSTRAINT fk_cr_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_cr_reward FOREIGN KEY(reward_id) REFERENCES rewards(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS daily_presence (
 child_id INT UNSIGNED NOT NULL,
 activity_date DATE NOT NULL,
 PRIMARY KEY(child_id,activity_date),
 CONSTRAINT fk_presence_child FOREIGN KEY(child_id) REFERENCES children(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS level_test_results (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    child_id INT UNSIGNED NOT NULL,
    english_level ENUM('Starter','Explorer','Adventurer') NOT NULL,
    cefr ENUM('A1','A1+','A2') NOT NULL,
    score SMALLINT UNSIGNED NOT NULL,
    max_score SMALLINT UNSIGNED NOT NULL,
    strengths JSON NOT NULL,
    weaknesses JSON NOT NULL,
    feedback TEXT NOT NULL,
    skill_results JSON NULL CHECK (skill_results IS NULL OR JSON_TYPE(skill_results)='OBJECT'),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (max_score > 0 AND score <= max_score),
    UNIQUE KEY uq_level_result_child (child_id),
    CONSTRAINT fk_level_results_child
        FOREIGN KEY (child_id) REFERENCES children(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS world_objectives (
 id VARCHAR(64) PRIMARY KEY,
 world_id VARCHAR(64) NOT NULL,
 english_level ENUM('Starter','Explorer','Adventurer') NOT NULL,
 title VARCHAR(120) NOT NULL,
 category ENUM('Vocabulary','Grammar','Reading','Speaking') NOT NULL,
 description TEXT NOT NULL,
 is_required BOOLEAN NOT NULL DEFAULT TRUE CHECK(is_required IN (0,1)),
 active BOOLEAN NOT NULL DEFAULT TRUE CHECK(active IN (0,1)),
 UNIQUE KEY uq_wo_scope (id,world_id,english_level),
 INDEX idx_wo_catalogue (world_id,english_level,active,is_required),
 CONSTRAINT fk_wo_world FOREIGN KEY(world_id) REFERENCES worlds(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS child_world_progress (
 child_id INT UNSIGNED NOT NULL,
 world_id VARCHAR(64) NOT NULL,
 status ENUM('locked','unlocked','in_progress','completed') NOT NULL DEFAULT 'locked',
 mastery_percentage DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK(mastery_percentage BETWEEN 0 AND 100),
 unlocked_at TIMESTAMP NULL DEFAULT NULL,
 completed_at TIMESTAMP NULL DEFAULT NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(child_id,world_id),
 CONSTRAINT fk_cwp_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_cwp_world FOREIGN KEY(world_id) REFERENCES worlds(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS child_objective_progress (
 child_id INT UNSIGNED NOT NULL,
 objective_id VARCHAR(64) NOT NULL,
 total_answers INT UNSIGNED NOT NULL DEFAULT 0,
 correct_answers INT UNSIGNED NOT NULL DEFAULT 0,
 incorrect_answers INT UNSIGNED NOT NULL DEFAULT 0,
 mastery_percentage DECIMAL(5,2) NOT NULL DEFAULT 0 CHECK(mastery_percentage BETWEEN 0 AND 100),
 is_mastered BOOLEAN NOT NULL DEFAULT FALSE CHECK(is_mastered IN (0,1)),
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(child_id,objective_id),
 CHECK(total_answers=correct_answers+incorrect_answers),
 CONSTRAINT fk_cop_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_cop_objective FOREIGN KEY(objective_id) REFERENCES world_objectives(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS generated_contents (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 child_id INT UNSIGNED NOT NULL,
 world_id VARCHAR(64) NOT NULL,
 parent_content_id INT UNSIGNED NULL,
 english_level ENUM('Starter','Explorer','Adventurer') NOT NULL,
 content_type ENUM('lesson','exercise','story') NOT NULL,
 title VARCHAR(160) NOT NULL,
 content JSON NOT NULL CHECK(JSON_TYPE(content)='OBJECT'),
 source ENUM('ai','fallback') NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_gc_scope (id,child_id,world_id,english_level),
 INDEX idx_gc_resume (child_id,world_id,english_level,content_type,created_at),
 CONSTRAINT fk_gc_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_gc_world FOREIGN KEY(world_id) REFERENCES worlds(id),
 CONSTRAINT fk_gc_parent FOREIGN KEY(parent_content_id,child_id,world_id,english_level)
   REFERENCES generated_contents(id,child_id,world_id,english_level)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS generated_questions (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 content_id INT UNSIGNED NOT NULL,
 objective_id VARCHAR(64) NOT NULL,
 child_id INT UNSIGNED NOT NULL,
 world_id VARCHAR(64) NOT NULL,
 english_level ENUM('Starter','Explorer','Adventurer') NOT NULL,
 question TEXT NOT NULL,
 options JSON NOT NULL CHECK(JSON_TYPE(options)='ARRAY' AND JSON_LENGTH(options)>=2),
 correct_option_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 explanation TEXT NOT NULL,
 difficulty ENUM('easy','medium','hard') NOT NULL,
 sort_order SMALLINT UNSIGNED NOT NULL CHECK(sort_order>=1),
 UNIQUE KEY uq_gq_child (id,child_id),
 UNIQUE KEY uq_gq_order (content_id,sort_order),
 INDEX idx_gq_objective (objective_id,id),
 INDEX idx_gq_child_objective (child_id,objective_id),
 CONSTRAINT fk_gq_content FOREIGN KEY(content_id,child_id,world_id,english_level)
   REFERENCES generated_contents(id,child_id,world_id,english_level),
 CONSTRAINT fk_gq_objective FOREIGN KEY(objective_id,world_id,english_level)
   REFERENCES world_objectives(id,world_id,english_level)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS question_attempts (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 child_id INT UNSIGNED NOT NULL,
 question_id INT UNSIGNED NOT NULL,
 attempt_key VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 selected_option_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 is_correct BOOLEAN NOT NULL CHECK(is_correct IN (0,1)),
 answered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_qa_submission (child_id,question_id,attempt_key),
 INDEX idx_qa_history (child_id,answered_at),
 INDEX idx_qa_question (question_id,child_id),
 CONSTRAINT fk_qa_child FOREIGN KEY(child_id) REFERENCES children(id),
 CONSTRAINT fk_qa_question FOREIGN KEY(question_id,child_id) REFERENCES generated_questions(id,child_id)
) ENGINE=InnoDB;
