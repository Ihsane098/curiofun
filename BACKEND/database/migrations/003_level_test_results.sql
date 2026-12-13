-- CurioFun : un seul resultat de placement par enfant.
-- Executer comme administrateur MySQL avant de demarrer le nouveau backend.
USE curiofun;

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
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (max_score > 0 AND score <= max_score),
    UNIQUE KEY uq_level_result_child (child_id),
    CONSTRAINT fk_level_results_child
        FOREIGN KEY (child_id) REFERENCES children(id)
) ENGINE=InnoDB;
