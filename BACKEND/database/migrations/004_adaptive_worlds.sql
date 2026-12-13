-- 004 : MySQL 8.0.16+, administrateur. Sauvegarder et arrêter les écritures.
-- Réexécutable. Aucune suppression de données. DDL = commits implicites.
USE curiofun;
SET @adaptive_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='children' AND column_name='pet'), 'SELECT 1', 'ALTER TABLE children ADD COLUMN pet ENUM(''Pip'',''Sparky'') NULL');
PREPARE adaptive_stmt FROM @adaptive_ddl;
EXECUTE adaptive_stmt;
DEALLOCATE PREPARE adaptive_stmt;
SET @adaptive_ddl = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='children' AND column_name='profile_completed'), 'SELECT 1', 'ALTER TABLE children ADD COLUMN profile_completed BOOLEAN NOT NULL DEFAULT FALSE CHECK (profile_completed IN (0,1))');
PREPARE adaptive_stmt FROM @adaptive_ddl;
EXECUTE adaptive_stmt;
DEALLOCATE PREPARE adaptive_stmt;

START TRANSACTION;
INSERT INTO worlds(id,title,sort_order,active) VALUES
 ('prairie-soleil','Forêt Verte',1,1),
 ('cascade-cristal','Cascade Bleue',2,1),
 ('sommets-etoiles','Sommets Étoilés',3,1),
 ('chateau-nuages','Château Soleil',4,1)
 ON DUPLICATE KEY UPDATE title=VALUES(title),sort_order=VALUES(sort_order),active=TRUE;
UPDATE worlds SET active=FALSE WHERE id NOT IN ('prairie-soleil','cascade-cristal','sommets-etoiles','chateau-nuages');
UPDATE activities SET active=FALSE WHERE (world_id IS NOT NULL AND world_id NOT IN ('prairie-soleil','cascade-cristal','sommets-etoiles','chateau-nuages')) OR id IN ('placement','final','speaking','forest','castle','village');
INSERT INTO activities(id,world_id,title,kind,active) VALUES
 ('prairie-soleil-vocabulary','prairie-soleil','Forêt Verte — Vocabulary','drill',1),
 ('prairie-soleil-grammar','prairie-soleil','Forêt Verte — Grammar','quiz',1),
 ('prairie-soleil-reading','prairie-soleil','Forêt Verte — Reading','quiz',1),
 ('prairie-soleil-speaking','prairie-soleil','Forêt Verte — Speaking','speaking',1),
 ('cascade-cristal-vocabulary','cascade-cristal','Cascade Bleue — Vocabulary','drill',1),
 ('cascade-cristal-grammar','cascade-cristal','Cascade Bleue — Grammar','quiz',1),
 ('cascade-cristal-reading','cascade-cristal','Cascade Bleue — Reading','quiz',1),
 ('cascade-cristal-speaking','cascade-cristal','Cascade Bleue — Speaking','speaking',1),
 ('sommets-etoiles-vocabulary','sommets-etoiles','Sommets Étoilés — Vocabulary','drill',1),
 ('sommets-etoiles-grammar','sommets-etoiles','Sommets Étoilés — Grammar','quiz',1),
 ('sommets-etoiles-reading','sommets-etoiles','Sommets Étoilés — Reading','quiz',1),
 ('sommets-etoiles-speaking','sommets-etoiles','Sommets Étoilés — Speaking','speaking',1),
 ('chateau-nuages-vocabulary','chateau-nuages','Château Soleil — Vocabulary','drill',1),
 ('chateau-nuages-grammar','chateau-nuages','Château Soleil — Grammar','quiz',1),
 ('chateau-nuages-reading','chateau-nuages','Château Soleil — Reading','quiz',1),
 ('chateau-nuages-speaking','chateau-nuages','Château Soleil — Speaking','speaking',1)
 ON DUPLICATE KEY UPDATE title=VALUES(title),world_id=VALUES(world_id),kind=VALUES(kind),question_count=NULL,active=TRUE;
COMMIT;
