-- 005 : après 004 et 003. MySQL 8.0.16+, administrateur.
-- Aucune suppression. Les DDL ne sont pas transactionnels. Relancer après correction si nécessaire.
USE curiofun;
SET @adaptive_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='level_test_results' AND column_name='skill_results'), 'SELECT 1', 'ALTER TABLE level_test_results ADD COLUMN skill_results JSON NULL CHECK (skill_results IS NULL OR JSON_TYPE(skill_results)=''OBJECT'')');
PREPARE adaptive_stmt FROM @adaptive_ddl;
EXECUTE adaptive_stmt;
DEALLOCATE PREPARE adaptive_stmt;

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

START TRANSACTION;
INSERT INTO world_objectives(id,world_id,english_level,title,category,description,is_required,active) VALUES
 ('prairie-soleil-starter-v1','prairie-soleil','Starter','Lexique : la famille et les animaux','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique : la famille et les animaux. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-starter-v2','prairie-soleil','Starter','Lexique en contexte : la vie quotidienne','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique en contexte : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-starter-g1','prairie-soleil','Starter','Structures : les routines','Grammar','Identifier et utiliser des mots ou phrases très simples sur structures : les routines. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-starter-g2','prairie-soleil','Starter','Phrases : les goûts','Grammar','Identifier et utiliser des mots ou phrases très simples sur phrases : les goûts. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-starter-r1','prairie-soleil','Starter','Lire : la vie quotidienne','Reading','Identifier et utiliser des mots ou phrases très simples sur lire : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-starter-s1','prairie-soleil','Starter','Parler : la vie quotidienne','Speaking','Identifier et utiliser des mots ou phrases très simples sur parler : la vie quotidienne. Proposition à valider par l’équipe.',0,1),
 ('prairie-soleil-explorer-v1','prairie-soleil','Explorer','Lexique : la famille et les animaux','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique : la famille et les animaux. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-explorer-v2','prairie-soleil','Explorer','Lexique en contexte : la vie quotidienne','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique en contexte : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-explorer-g1','prairie-soleil','Explorer','Structures : les routines','Grammar','Comprendre et produire des phrases courtes en contexte sur structures : les routines. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-explorer-g2','prairie-soleil','Explorer','Phrases : les goûts','Grammar','Comprendre et produire des phrases courtes en contexte sur phrases : les goûts. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-explorer-r1','prairie-soleil','Explorer','Lire : la vie quotidienne','Reading','Comprendre et produire des phrases courtes en contexte sur lire : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-explorer-s1','prairie-soleil','Explorer','Parler : la vie quotidienne','Speaking','Comprendre et produire des phrases courtes en contexte sur parler : la vie quotidienne. Proposition à valider par l’équipe.',0,1),
 ('prairie-soleil-adventurer-v1','prairie-soleil','Adventurer','Lexique : la famille et les animaux','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique : la famille et les animaux. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-adventurer-v2','prairie-soleil','Adventurer','Lexique en contexte : la vie quotidienne','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique en contexte : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-adventurer-g1','prairie-soleil','Adventurer','Structures : les routines','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur structures : les routines. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-adventurer-g2','prairie-soleil','Adventurer','Phrases : les goûts','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur phrases : les goûts. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-adventurer-r1','prairie-soleil','Adventurer','Lire : la vie quotidienne','Reading','Comprendre et produire des phrases liées et justifier une réponse simple sur lire : la vie quotidienne. Proposition à valider par l’équipe.',1,1),
 ('prairie-soleil-adventurer-s1','prairie-soleil','Adventurer','Parler : la vie quotidienne','Speaking','Comprendre et produire des phrases liées et justifier une réponse simple sur parler : la vie quotidienne. Proposition à valider par l’équipe.',0,1),
 ('cascade-cristal-starter-v1','cascade-cristal','Starter','Lexique : les objets scolaires','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique : les objets scolaires. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-starter-v2','cascade-cristal','Starter','Lexique en contexte : l’école','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique en contexte : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-starter-g1','cascade-cristal','Starter','Structures : les consignes','Grammar','Identifier et utiliser des mots ou phrases très simples sur structures : les consignes. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-starter-g2','cascade-cristal','Starter','Phrases : les lieux','Grammar','Identifier et utiliser des mots ou phrases très simples sur phrases : les lieux. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-starter-r1','cascade-cristal','Starter','Lire : l’école','Reading','Identifier et utiliser des mots ou phrases très simples sur lire : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-starter-s1','cascade-cristal','Starter','Parler : l’école','Speaking','Identifier et utiliser des mots ou phrases très simples sur parler : l’école. Proposition à valider par l’équipe.',0,1),
 ('cascade-cristal-explorer-v1','cascade-cristal','Explorer','Lexique : les objets scolaires','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique : les objets scolaires. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-explorer-v2','cascade-cristal','Explorer','Lexique en contexte : l’école','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique en contexte : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-explorer-g1','cascade-cristal','Explorer','Structures : les consignes','Grammar','Comprendre et produire des phrases courtes en contexte sur structures : les consignes. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-explorer-g2','cascade-cristal','Explorer','Phrases : les lieux','Grammar','Comprendre et produire des phrases courtes en contexte sur phrases : les lieux. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-explorer-r1','cascade-cristal','Explorer','Lire : l’école','Reading','Comprendre et produire des phrases courtes en contexte sur lire : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-explorer-s1','cascade-cristal','Explorer','Parler : l’école','Speaking','Comprendre et produire des phrases courtes en contexte sur parler : l’école. Proposition à valider par l’équipe.',0,1),
 ('cascade-cristal-adventurer-v1','cascade-cristal','Adventurer','Lexique : les objets scolaires','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique : les objets scolaires. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-adventurer-v2','cascade-cristal','Adventurer','Lexique en contexte : l’école','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique en contexte : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-adventurer-g1','cascade-cristal','Adventurer','Structures : les consignes','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur structures : les consignes. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-adventurer-g2','cascade-cristal','Adventurer','Phrases : les lieux','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur phrases : les lieux. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-adventurer-r1','cascade-cristal','Adventurer','Lire : l’école','Reading','Comprendre et produire des phrases liées et justifier une réponse simple sur lire : l’école. Proposition à valider par l’équipe.',1,1),
 ('cascade-cristal-adventurer-s1','cascade-cristal','Adventurer','Parler : l’école','Speaking','Comprendre et produire des phrases liées et justifier une réponse simple sur parler : l’école. Proposition à valider par l’équipe.',0,1),
 ('sommets-etoiles-starter-v1','sommets-etoiles','Starter','Lexique : les directions et les transports','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique : les directions et les transports. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-starter-v2','sommets-etoiles','Starter','Lexique en contexte : les voyages','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique en contexte : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-starter-g1','sommets-etoiles','Starter','Structures : les descriptions','Grammar','Identifier et utiliser des mots ou phrases très simples sur structures : les descriptions. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-starter-g2','sommets-etoiles','Starter','Phrases : les comparaisons','Grammar','Identifier et utiliser des mots ou phrases très simples sur phrases : les comparaisons. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-starter-r1','sommets-etoiles','Starter','Lire : les voyages','Reading','Identifier et utiliser des mots ou phrases très simples sur lire : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-starter-s1','sommets-etoiles','Starter','Parler : les voyages','Speaking','Identifier et utiliser des mots ou phrases très simples sur parler : les voyages. Proposition à valider par l’équipe.',0,1),
 ('sommets-etoiles-explorer-v1','sommets-etoiles','Explorer','Lexique : les directions et les transports','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique : les directions et les transports. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-explorer-v2','sommets-etoiles','Explorer','Lexique en contexte : les voyages','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique en contexte : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-explorer-g1','sommets-etoiles','Explorer','Structures : les descriptions','Grammar','Comprendre et produire des phrases courtes en contexte sur structures : les descriptions. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-explorer-g2','sommets-etoiles','Explorer','Phrases : les comparaisons','Grammar','Comprendre et produire des phrases courtes en contexte sur phrases : les comparaisons. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-explorer-r1','sommets-etoiles','Explorer','Lire : les voyages','Reading','Comprendre et produire des phrases courtes en contexte sur lire : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-explorer-s1','sommets-etoiles','Explorer','Parler : les voyages','Speaking','Comprendre et produire des phrases courtes en contexte sur parler : les voyages. Proposition à valider par l’équipe.',0,1),
 ('sommets-etoiles-adventurer-v1','sommets-etoiles','Adventurer','Lexique : les directions et les transports','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique : les directions et les transports. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-adventurer-v2','sommets-etoiles','Adventurer','Lexique en contexte : les voyages','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique en contexte : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-adventurer-g1','sommets-etoiles','Adventurer','Structures : les descriptions','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur structures : les descriptions. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-adventurer-g2','sommets-etoiles','Adventurer','Phrases : les comparaisons','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur phrases : les comparaisons. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-adventurer-r1','sommets-etoiles','Adventurer','Lire : les voyages','Reading','Comprendre et produire des phrases liées et justifier une réponse simple sur lire : les voyages. Proposition à valider par l’équipe.',1,1),
 ('sommets-etoiles-adventurer-s1','sommets-etoiles','Adventurer','Parler : les voyages','Speaking','Comprendre et produire des phrases liées et justifier une réponse simple sur parler : les voyages. Proposition à valider par l’équipe.',0,1),
 ('chateau-nuages-starter-v1','chateau-nuages','Starter','Lexique : les émotions et les actions','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique : les émotions et les actions. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-starter-v2','chateau-nuages','Starter','Lexique en contexte : les aventures','Vocabulary','Identifier et utiliser des mots ou phrases très simples sur lexique en contexte : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-starter-g1','chateau-nuages','Starter','Structures : les événements passés','Grammar','Identifier et utiliser des mots ou phrases très simples sur structures : les événements passés. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-starter-g2','chateau-nuages','Starter','Phrases : les projets','Grammar','Identifier et utiliser des mots ou phrases très simples sur phrases : les projets. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-starter-r1','chateau-nuages','Starter','Lire : les aventures','Reading','Identifier et utiliser des mots ou phrases très simples sur lire : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-starter-s1','chateau-nuages','Starter','Parler : les aventures','Speaking','Identifier et utiliser des mots ou phrases très simples sur parler : les aventures. Proposition à valider par l’équipe.',0,1),
 ('chateau-nuages-explorer-v1','chateau-nuages','Explorer','Lexique : les émotions et les actions','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique : les émotions et les actions. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-explorer-v2','chateau-nuages','Explorer','Lexique en contexte : les aventures','Vocabulary','Comprendre et produire des phrases courtes en contexte sur lexique en contexte : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-explorer-g1','chateau-nuages','Explorer','Structures : les événements passés','Grammar','Comprendre et produire des phrases courtes en contexte sur structures : les événements passés. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-explorer-g2','chateau-nuages','Explorer','Phrases : les projets','Grammar','Comprendre et produire des phrases courtes en contexte sur phrases : les projets. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-explorer-r1','chateau-nuages','Explorer','Lire : les aventures','Reading','Comprendre et produire des phrases courtes en contexte sur lire : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-explorer-s1','chateau-nuages','Explorer','Parler : les aventures','Speaking','Comprendre et produire des phrases courtes en contexte sur parler : les aventures. Proposition à valider par l’équipe.',0,1),
 ('chateau-nuages-adventurer-v1','chateau-nuages','Adventurer','Lexique : les émotions et les actions','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique : les émotions et les actions. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-adventurer-v2','chateau-nuages','Adventurer','Lexique en contexte : les aventures','Vocabulary','Comprendre et produire des phrases liées et justifier une réponse simple sur lexique en contexte : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-adventurer-g1','chateau-nuages','Adventurer','Structures : les événements passés','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur structures : les événements passés. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-adventurer-g2','chateau-nuages','Adventurer','Phrases : les projets','Grammar','Comprendre et produire des phrases liées et justifier une réponse simple sur phrases : les projets. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-adventurer-r1','chateau-nuages','Adventurer','Lire : les aventures','Reading','Comprendre et produire des phrases liées et justifier une réponse simple sur lire : les aventures. Proposition à valider par l’équipe.',1,1),
 ('chateau-nuages-adventurer-s1','chateau-nuages','Adventurer','Parler : les aventures','Speaking','Comprendre et produire des phrases liées et justifier une réponse simple sur parler : les aventures. Proposition à valider par l’équipe.',0,1)
 ON DUPLICATE KEY UPDATE id=world_objectives.id;
-- Initialisation des enfants existants, sans réinitialiser les progrès.
INSERT INTO child_world_progress(child_id,world_id,status,unlocked_at)
 SELECT c.id,w.id,IF(w.id='prairie-soleil','unlocked','locked'),IF(w.id='prairie-soleil',CURRENT_TIMESTAMP,NULL)
 FROM children c CROSS JOIN worlds w WHERE w.active=TRUE AND w.id IN ('prairie-soleil','cascade-cristal','sommets-etoiles','chateau-nuages')
 ON DUPLICATE KEY UPDATE child_id=child_world_progress.child_id;
COMMIT;
