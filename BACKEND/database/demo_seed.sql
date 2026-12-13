-- CurioFun : données fictives de démonstration SQL (catalogue V2).
-- Exécution unique, uniquement après schema + migrations 001..006 + seed.
-- AUCUNE migration, suppression, modification du schéma permanent ou appel API.
-- Comptes non authentifiables : valeurs de hash volontairement invalides.
-- Les contenus sont écrits manuellement ; source=fallback est la valeur ENUM
-- disponible pour des exemples non générés par IA, pas un nouveau service de secours.
-- Démonstration SQL formative : assessmentEligible=false.
-- Les réponses restent dans l'historique mais ne constituent pas
-- des preuves de maîtrise.
-- Règle backend : 4 bonnes réponses parmi les 5 dernières
-- questions distinctes admissibles pour maîtriser un objectif.
-- Validation mondiale : au moins 4 objectifs obligatoires sur 5.
-- Aucun déverrouillage artificiel dans ce jeu de données.
-- Lancer avec mysql CLI en mode batch, SANS --force. Une seconde exécution échoue
-- au contrôle initial, sans ajouter de données.
USE curiofun_demo_test;
SET NAMES utf8mb4;
CREATE TEMPORARY TABLE demo_seed_guard (ok TINYINT NOT NULL CHECK (ok=1));
INSERT INTO demo_seed_guard SELECT IF(
 (SELECT COUNT(*) FROM parents)=0 AND
 (SELECT COUNT(*) FROM worlds WHERE active=1)=4 AND
 (SELECT COUNT(*) FROM world_objectives WHERE active=1)=72 AND
 (SELECT COUNT(*) FROM world_objectives WHERE active=0)=72 AND
 (SELECT COUNT(*) FROM world_objectives WHERE active=1 AND id LIKE '%-rev2')=72 AND
 (SELECT COUNT(*) FROM world_objectives WHERE world_id='prairie-soleil' AND active=1 AND is_required=1)=15,
 1,0);
DROP TEMPORARY TABLE demo_seed_guard;
START TRANSACTION;
INSERT INTO parents(name,email,password_hash) VALUES ('Parent Démo A','curiofun-demo-a@example.invalid','DEMO_LOGIN_DISABLED');
SET @pa=LAST_INSERT_ID();
INSERT INTO parents(name,email,password_hash) VALUES ('Parent Démo B','curiofun-demo-b@example.invalid','DEMO_LOGIN_DISABLED');
SET @pb=LAST_INSERT_ID();

-- Profil Starter
INSERT INTO children(parent_id,nickname,pin_hash,school_year,pet,profile_completed,helper_language) VALUES (@pa,'Demo-Lina','DEMO_LOGIN_DISABLED',4,'Pip',1,'fr');
SET @c=LAST_INSERT_ID();
INSERT INTO level_test_results(child_id,english_level,cefr,score,max_score,strengths,weaknesses,feedback,skill_results) VALUES (@c,'Starter','A1',6,15,'[]','["Vocabulary","Grammar","Reading"]','Résultat fictif pour démonstration SQL.','{"Vocabulary":{"correct":2,"total":5},"Grammar":{"correct":2,"total":5},"Reading":{"correct":2,"total":5}}');
INSERT INTO child_stats(child_id,english_level) VALUES (@c,'Starter');
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Starter','lesson','Animals and nature','{"title":"Animals and nature","level":"Starter","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-starter-v1-rev2","prairie-soleil-starter-v2-rev2"],"introduction":"Animals and nature","explanation":"Learn animal names and nature words.","summary":"cat, dog, bird, tree, river","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Starter','exercise','Animals and nature — quiz','{"title":"Animals and nature — quiz","level":"Starter","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-starter-v1-rev2","prairie-soleil-starter-v2-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-v1-rev2',@c,'prairie-soleil','Starter','Which word means chat?','[{"id":"A","text":"cat"},{"id":"B","text":"dog"},{"id":"C","text":"bird"}]','A','Cat signifie chat.','easy',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-v1-rev2',@c,'prairie-soleil','Starter','Which word means chien?','[{"id":"A","text":"bird"},{"id":"B","text":"dog"},{"id":"C","text":"fish"}]','B','Dog signifie chien.','easy',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r1','C',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r2','C',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-v1-rev2',@c,'prairie-soleil','Starter','Which animal can fly?','[{"id":"A","text":"fish"},{"id":"B","text":"rabbit"},{"id":"C","text":"bird"}]','C','A bird can fly.','easy',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r1','C',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r2','C',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-v2-rev2',@c,'prairie-soleil','Starter','Which word means arbre?','[{"id":"A","text":"tree"},{"id":"B","text":"river"},{"id":"C","text":"grass"}]','A','Tree signifie arbre.','easy',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r1','B',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r2','B',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-v2-rev2',@c,'prairie-soleil','Starter','Which word means rivière?','[{"id":"A","text":"flower"},{"id":"B","text":"river"},{"id":"C","text":"forest"}]','B','River signifie rivière.','easy',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r1','C',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s1-r2','C',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Starter','lesson','This is a bird','{"title":"This is a bird","level":"Starter","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-starter-g1-rev2","prairie-soleil-starter-g2-rev2","prairie-soleil-starter-r1-rev2"],"introduction":"This is a bird","explanation":"Use is and can to describe animals.","summary":"This is a cat. A bird can fly.","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Starter','exercise','This is a bird — quiz','{"title":"This is a bird — quiz","level":"Starter","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-starter-g1-rev2","prairie-soleil-starter-g2-rev2","prairie-soleil-starter-r1-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-g1-rev2',@c,'prairie-soleil','Starter','This ___ a cat.','[{"id":"A","text":"am"},{"id":"B","text":"is"},{"id":"C","text":"are"}]','B','This is a cat.','easy',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-g1-rev2',@c,'prairie-soleil','Starter','It is ___ bird.','[{"id":"A","text":"a"},{"id":"B","text":"are"},{"id":"C","text":"can"}]','A','A bird est un nom singulier.','easy',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s2-r1','B',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-g2-rev2',@c,'prairie-soleil','Starter','A bird ___ fly.','[{"id":"A","text":"is"},{"id":"B","text":"can"},{"id":"C","text":"am"}]','B','Can exprime une capacité.','easy',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s2-r1','C',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-g2-rev2',@c,'prairie-soleil','Starter','A fish ___ climb a tree.','[{"id":"A","text":"cannot"},{"id":"B","text":"is"},{"id":"C","text":"are"}]','A','A fish cannot climb a tree.','easy',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s2-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-starter-r1-rev2',@c,'prairie-soleil','Starter','This is a rabbit. It is white. What color is it?','[{"id":"A","text":"black"},{"id":"B","text":"white"},{"id":"C","text":"blue"}]','B','Le texte indique white.','easy',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-1-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO child_objective_progress(child_id,objective_id,total_answers,correct_answers,incorrect_answers,mastery_percentage,is_mastered)
SELECT qa.child_id,gq.objective_id,0,0,0,0,0
FROM question_attempts qa JOIN generated_questions gq ON gq.id=qa.question_id AND gq.child_id=qa.child_id
WHERE qa.child_id=@c GROUP BY qa.child_id,gq.objective_id;
SET @mastered=(SELECT COUNT(*) FROM child_objective_progress cp JOIN world_objectives wo ON wo.id=cp.objective_id WHERE cp.child_id=@c AND wo.active=1 AND wo.is_required=1 AND wo.world_id='prairie-soleil' AND wo.english_level='Starter' AND cp.is_mastered=1);
INSERT INTO child_world_progress(child_id,world_id,status,mastery_percentage,unlocked_at,completed_at)
SELECT @c,id,CASE WHEN id='prairie-soleil' THEN IF(@mastered>=4,'completed','in_progress') WHEN id='cascade-cristal' AND @mastered>=4 THEN 'unlocked' ELSE 'locked' END,
CASE WHEN id='prairie-soleil' THEN 20*@mastered ELSE 0 END,
CASE WHEN id='prairie-soleil' OR (id='cascade-cristal' AND @mastered>=4) THEN CURRENT_TIMESTAMP ELSE NULL END,
CASE WHEN id='prairie-soleil' AND @mastered>=4 THEN CURRENT_TIMESTAMP ELSE NULL END
FROM worlds WHERE active=1;
INSERT INTO daily_presence(child_id,activity_date) VALUES (@c,CURRENT_DATE - INTERVAL 1 DAY),(@c,CURRENT_DATE);

-- Profil Explorer
INSERT INTO children(parent_id,nickname,pin_hash,school_year,pet,profile_completed,helper_language) VALUES (@pa,'Demo-Noah','DEMO_LOGIN_DISABLED',5,'Sparky',1,'fr');
SET @c=LAST_INSERT_ID();
INSERT INTO level_test_results(child_id,english_level,cefr,score,max_score,strengths,weaknesses,feedback,skill_results) VALUES (@c,'Explorer','A1+',10,15,'["Vocabulary"]','["Grammar","Reading"]','Résultat fictif pour démonstration SQL.','{"Vocabulary":{"correct":4,"total":5},"Grammar":{"correct":3,"total":5},"Reading":{"correct":3,"total":5}}');
INSERT INTO child_stats(child_id,english_level) VALUES (@c,'Explorer');
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Explorer','lesson','Animal habitats','{"title":"Animal habitats","level":"Explorer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-explorer-v1-rev2","prairie-soleil-explorer-v2-rev2"],"introduction":"Animal habitats","explanation":"Learn where animals live and what they do.","summary":"pond, nest, ocean, eat, swim","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Explorer','exercise','Animal habitats — quiz','{"title":"Animal habitats — quiz","level":"Explorer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-explorer-v1-rev2","prairie-soleil-explorer-v2-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-v1-rev2',@c,'prairie-soleil','Explorer','Where does a fish usually live?','[{"id":"A","text":"nest"},{"id":"B","text":"pond"},{"id":"C","text":"tree"}]','B','A fish can live in a pond.','medium',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r2','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-v1-rev2',@c,'prairie-soleil','Explorer','A bird makes a ___ in a tree.','[{"id":"A","text":"nest"},{"id":"B","text":"ocean"},{"id":"C","text":"farm"}]','A','Nest signifie nid.','medium',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-v1-rev2',@c,'prairie-soleil','Explorer','Where do many whales live?','[{"id":"A","text":"farm"},{"id":"B","text":"nest"},{"id":"C","text":"ocean"}]','C','Whales live in the ocean.','medium',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r1','C',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r2','C',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-v2-rev2',@c,'prairie-soleil','Explorer','Fish usually ___ in water.','[{"id":"A","text":"climb"},{"id":"B","text":"swim"},{"id":"C","text":"fly"}]','B','Swim signifie nager.','medium',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r2','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-v2-rev2',@c,'prairie-soleil','Explorer','Birds ___ seeds.','[{"id":"A","text":"eat"},{"id":"B","text":"climb"},{"id":"C","text":"sleep"}]','A','Eat signifie manger.','medium',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Explorer','lesson','Animal habits and descriptions','{"title":"Animal habits and descriptions","level":"Explorer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-explorer-g1-rev2","prairie-soleil-explorer-g2-rev2","prairie-soleil-explorer-r1-rev2"],"introduction":"Animal habits and descriptions","explanation":"Use the present simple and have or has.","summary":"A rabbit eats grass. Birds have wings.","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Explorer','exercise','Animal habits and descriptions — quiz','{"title":"Animal habits and descriptions — quiz","level":"Explorer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-explorer-g1-rev2","prairie-soleil-explorer-g2-rev2","prairie-soleil-explorer-r1-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-g1-rev2',@c,'prairie-soleil','Explorer','A rabbit usually ___ grass.','[{"id":"A","text":"eat"},{"id":"B","text":"eats"},{"id":"C","text":"eating"}]','B','Avec a rabbit, le verbe prend -s.','medium',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-g1-rev2',@c,'prairie-soleil','Explorer','Birds ___ every day.','[{"id":"A","text":"flies"},{"id":"B","text":"fly"},{"id":"C","text":"flying"}]','B','Birds est pluriel.','medium',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-g2-rev2',@c,'prairie-soleil','Explorer','A cat ___ four legs.','[{"id":"A","text":"have"},{"id":"B","text":"has"},{"id":"C","text":"are"}]','B','A cat est singulier : has.','medium',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-g2-rev2',@c,'prairie-soleil','Explorer','Birds ___ wings.','[{"id":"A","text":"has"},{"id":"B","text":"is"},{"id":"C","text":"have"}]','C','Birds est pluriel : have.','medium',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s2-r1','A',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-explorer-r1-rev2',@c,'prairie-soleil','Explorer','A duck lives near a pond. It swims and eats plants. Where does it live?','[{"id":"A","text":"near a pond"},{"id":"B","text":"in the ocean"},{"id":"C","text":"in a nest"}]','A','Le texte dit near a pond.','medium',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-2-s2-r1','B',0,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO child_objective_progress(child_id,objective_id,total_answers,correct_answers,incorrect_answers,mastery_percentage,is_mastered)
SELECT qa.child_id,gq.objective_id,0,0,0,0,0
FROM question_attempts qa JOIN generated_questions gq ON gq.id=qa.question_id AND gq.child_id=qa.child_id
WHERE qa.child_id=@c GROUP BY qa.child_id,gq.objective_id;
SET @mastered=(SELECT COUNT(*) FROM child_objective_progress cp JOIN world_objectives wo ON wo.id=cp.objective_id WHERE cp.child_id=@c AND wo.active=1 AND wo.is_required=1 AND wo.world_id='prairie-soleil' AND wo.english_level='Explorer' AND cp.is_mastered=1);
INSERT INTO child_world_progress(child_id,world_id,status,mastery_percentage,unlocked_at,completed_at)
SELECT @c,id,CASE WHEN id='prairie-soleil' THEN IF(@mastered>=4,'completed','in_progress') WHEN id='cascade-cristal' AND @mastered>=4 THEN 'unlocked' ELSE 'locked' END,
CASE WHEN id='prairie-soleil' THEN 20*@mastered ELSE 0 END,
CASE WHEN id='prairie-soleil' OR (id='cascade-cristal' AND @mastered>=4) THEN CURRENT_TIMESTAMP ELSE NULL END,
CASE WHEN id='prairie-soleil' AND @mastered>=4 THEN CURRENT_TIMESTAMP ELSE NULL END
FROM worlds WHERE active=1;
INSERT INTO daily_presence(child_id,activity_date) VALUES (@c,CURRENT_DATE - INTERVAL 1 DAY),(@c,CURRENT_DATE);

-- Profil Adventurer
INSERT INTO children(parent_id,nickname,pin_hash,school_year,pet,profile_completed,helper_language) VALUES (@pb,'Demo-Maya','DEMO_LOGIN_DISABLED',6,'Pip',1,'fr');
SET @c=LAST_INSERT_ID();
INSERT INTO level_test_results(child_id,english_level,cefr,score,max_score,strengths,weaknesses,feedback,skill_results) VALUES (@c,'Adventurer','A2',14,15,'["Vocabulary","Grammar","Reading"]','[]','Résultat fictif pour démonstration SQL.','{"Vocabulary":{"correct":5,"total":5},"Grammar":{"correct":5,"total":5},"Reading":{"correct":4,"total":5}}');
INSERT INTO child_stats(child_id,english_level) VALUES (@c,'Adventurer');
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Adventurer','lesson','Habitats and protection','{"title":"Habitats and protection","level":"Adventurer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-adventurer-v1-rev2","prairie-soleil-adventurer-v2-rev2"],"introduction":"Habitats and protection","explanation":"Describe habitats and how animals survive.","summary":"habitat, shelter, wild, migrate, protect","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Adventurer','exercise','Habitats and protection — quiz','{"title":"Habitats and protection — quiz","level":"Adventurer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-adventurer-v1-rev2","prairie-soleil-adventurer-v2-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-v1-rev2',@c,'prairie-soleil','Adventurer','A natural home of an animal is its ___.','[{"id":"A","text":"habitat"},{"id":"B","text":"danger"},{"id":"C","text":"weather"}]','A','Habitat désigne le milieu de vie.','hard',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-v1-rev2',@c,'prairie-soleil','Adventurer','A safe place that protects an animal is a ___.','[{"id":"A","text":"storm"},{"id":"B","text":"shelter"},{"id":"C","text":"river"}]','B','Shelter signifie abri.','hard',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r2','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-v1-rev2',@c,'prairie-soleil','Adventurer','Animals living freely in nature are ___.','[{"id":"A","text":"wild"},{"id":"B","text":"wet"},{"id":"C","text":"tired"}]','A','Wild signifie sauvage.','hard',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-v2-rev2',@c,'prairie-soleil','Adventurer','Some birds ___ to warmer places in winter.','[{"id":"A","text":"hide"},{"id":"B","text":"migrate"},{"id":"C","text":"feed"}]','B','Migrate signifie migrer.','hard',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r2','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-v2-rev2',@c,'prairie-soleil','Adventurer','We can ___ animals by keeping rivers clean.','[{"id":"A","text":"protect"},{"id":"B","text":"hide"},{"id":"C","text":"migrate"}]','A','Protect signifie protéger.','hard',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s1-r2','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 0 DAY));
INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil','Adventurer','lesson','Compare and explain animal behavior','{"title":"Compare and explain animal behavior","level":"Adventurer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-adventurer-g1-rev2","prairie-soleil-adventurer-g2-rev2","prairie-soleil-adventurer-r1-rev2"],"introduction":"Compare and explain animal behavior","explanation":"Use comparatives and explain reasons with because.","summary":"A cheetah is faster than a rabbit. Birds migrate because it is cold.","demo":true,"assessmentEligible":false}','fallback');
SET @lesson=LAST_INSERT_ID();
INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (@c,'prairie-soleil',@lesson,'Adventurer','exercise','Compare and explain animal behavior — quiz','{"title":"Compare and explain animal behavior — quiz","level":"Adventurer","worldId":"prairie-soleil","objectiveIds":["prairie-soleil-adventurer-g1-rev2","prairie-soleil-adventurer-g2-rev2","prairie-soleil-adventurer-r1-rev2"],"demo":true,"assessmentEligible":false}','fallback');
SET @exercise=LAST_INSERT_ID();
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-g1-rev2',@c,'prairie-soleil','Adventurer','A horse is ___ than a rabbit.','[{"id":"A","text":"big"},{"id":"B","text":"bigger"},{"id":"C","text":"biggest"}]','B','Bigger est le comparatif de big.','hard',1);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-g1-rev2',@c,'prairie-soleil','Adventurer','A cheetah is ___ than a turtle.','[{"id":"A","text":"faster"},{"id":"B","text":"fastest"},{"id":"C","text":"fast"}]','A','Faster est le comparatif de fast.','hard',2);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s2-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-g2-rev2',@c,'prairie-soleil','Adventurer','Birds migrate ___ winter is cold.','[{"id":"A","text":"but"},{"id":"B","text":"because"},{"id":"C","text":"or"}]','B','Because introduit une raison.','hard',3);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-g2-rev2',@c,'prairie-soleil','Adventurer','The animal is hungry, ___ it looks for food.','[{"id":"A","text":"so"},{"id":"B","text":"because"},{"id":"C","text":"but"}]','A','So introduit une conséquence.','hard',4);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s2-r1','A',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (@exercise,'prairie-soleil-adventurer-r1-rev2',@c,'prairie-soleil','Adventurer','A fox hid under a tree because a storm began. When the rain stopped, it looked for food. Why did it hide?','[{"id":"A","text":"It was hungry"},{"id":"B","text":"A storm began"},{"id":"C","text":"It was sunny"}]','B','Le texte explique que la tempête a commencé.','hard',5);
SET @question=LAST_INSERT_ID();
INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct,answered_at) VALUES (@c,@question,'demo-3-s2-r1','B',1,DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 DAY));
INSERT INTO child_objective_progress(child_id,objective_id,total_answers,correct_answers,incorrect_answers,mastery_percentage,is_mastered)
SELECT qa.child_id,gq.objective_id,0,0,0,0,0
FROM question_attempts qa JOIN generated_questions gq ON gq.id=qa.question_id AND gq.child_id=qa.child_id
WHERE qa.child_id=@c GROUP BY qa.child_id,gq.objective_id;
SET @mastered=(SELECT COUNT(*) FROM child_objective_progress cp JOIN world_objectives wo ON wo.id=cp.objective_id WHERE cp.child_id=@c AND wo.active=1 AND wo.is_required=1 AND wo.world_id='prairie-soleil' AND wo.english_level='Adventurer' AND cp.is_mastered=1);
INSERT INTO child_world_progress(child_id,world_id,status,mastery_percentage,unlocked_at,completed_at)
SELECT @c,id,CASE WHEN id='prairie-soleil' THEN IF(@mastered>=4,'completed','in_progress') WHEN id='cascade-cristal' AND @mastered>=4 THEN 'unlocked' ELSE 'locked' END,
CASE WHEN id='prairie-soleil' THEN 20*@mastered ELSE 0 END,
CASE WHEN id='prairie-soleil' OR (id='cascade-cristal' AND @mastered>=4) THEN CURRENT_TIMESTAMP ELSE NULL END,
CASE WHEN id='prairie-soleil' AND @mastered>=4 THEN CURRENT_TIMESTAMP ELSE NULL END
FROM worlds WHERE active=1;
INSERT INTO daily_presence(child_id,activity_date) VALUES (@c,CURRENT_DATE - INTERVAL 1 DAY),(@c,CURRENT_DATE);

COMMIT;
-- Contrôle de lecture : 2 parents, 3 enfants, 3 tests, 6 cours, 6 séries,
-- 30 questions, 45 tentatives, 15 agrégats objectifs, 12 états mondes.
SELECT 'parents' AS element,COUNT(*) AS total FROM parents
UNION ALL SELECT 'children',COUNT(*) FROM children
UNION ALL SELECT 'level_test_results',COUNT(*) FROM level_test_results
UNION ALL SELECT 'lessons',COUNT(*) FROM generated_contents WHERE content_type='lesson'
UNION ALL SELECT 'exercises',COUNT(*) FROM generated_contents WHERE content_type='exercise'
UNION ALL SELECT 'questions',COUNT(*) FROM generated_questions
UNION ALL SELECT 'question_attempts',COUNT(*) FROM question_attempts
UNION ALL SELECT 'objective_progress',COUNT(*) FROM child_objective_progress
UNION ALL SELECT 'world_progress',COUNT(*) FROM child_world_progress;
SELECT c.nickname,s.english_level,w.title,p.status,p.mastery_percentage
FROM child_world_progress p JOIN children c ON c.id=p.child_id
JOIN child_stats s ON s.child_id=c.id JOIN worlds w ON w.id=p.world_id
ORDER BY c.id,w.sort_order;
