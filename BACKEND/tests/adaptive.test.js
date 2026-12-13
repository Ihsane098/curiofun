// MySQL réel : uniquement la base et le compte de test. Aucune donnée durable.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
if(process.env.DB_NAME!=='curiofun_test'||process.env.DB_USER!=='curiofun_test_app') throw new Error('Base et compte de test obligatoires');
const pool=require('../config/db');
test('CurioFun : intégrité adaptative',async t=>{
 let conn;
 try {
  conn=await pool.getConnection();
  const [[db]]=await conn.query('SELECT DATABASE() AS name'); assert.equal(db.name,'curiofun_test');
  await conn.beginTransaction();
  const exec=(s,p=[])=>conn.execute(s,p);
  const [[count]]=await exec("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name IN ('parents','children','worlds','activities','progress','attempts','child_stats','rewards','child_rewards','daily_presence','level_test_results','world_objectives','child_world_progress','child_objective_progress','generated_contents','generated_questions','question_attempts')"); assert.equal(Number(count.n),17);
  const [ws]=await exec('SELECT id FROM worlds WHERE active=TRUE ORDER BY sort_order');
  assert.deepEqual(ws.map(w=>w.id),['prairie-soleil','cascade-cristal','sommets-etoiles','chateau-nuages']);
  const [[old]]=await exec("SELECT COUNT(*) AS n FROM activities WHERE active=TRUE AND id IN ('forest','castle','village','placement','final','speaking')"); assert.equal(Number(old.n),0);
  const [objectives]=await exec('SELECT world_id,english_level,COUNT(*) AS total,SUM(is_required) AS n FROM world_objectives WHERE active=TRUE GROUP BY world_id,english_level'); assert.equal(objectives.length,12); assert.ok(objectives.every(r=>Number(r.n)===5 && Number(r.total)===6));
  const [p]=await exec('INSERT INTO parents(name,email,password_hash) VALUES (?,?,?)',['Parent test',randomUUID()+'@example.invalid','!test-only-disabled!']);
  const pin='$2b$10$/fheGBFSTHifNBKXXemKXewKf9zyG4mmSLt.nTbxdTuBY54b/UDM6';
  async function child(){const [r]=await exec('INSERT INTO children(parent_id,nickname,pin_hash,school_year) VALUES (?,?,?,5)',[p.insertId,randomUUID(),pin]);return r.insertId;}
  const c=await child(),other=await child(),w='prairie-soleil',level='Starter';
  await t.test('Profil, mondes et pourcentages',async()=>{
   const [[ch]]=await exec('SELECT pet,profile_completed FROM children WHERE id=?',[c]);assert.equal(ch.pet,null);assert.equal(Number(ch.profile_completed),0);
   await exec('UPDATE children SET pet=?,profile_completed=TRUE WHERE id=?',['Pip',c]);
   for(const world of ws) await exec('INSERT INTO child_world_progress(child_id,world_id,status) VALUES (?,?,?)',[c,world.id,world.id===w?'unlocked':'locked']);
   const [[n]]=await exec("SELECT COUNT(*) AS n FROM child_world_progress WHERE child_id=? AND status='locked'",[c]);assert.equal(Number(n.n),3);
   await assert.rejects(exec('UPDATE child_world_progress SET mastery_percentage=101 WHERE child_id=? AND world_id=?',[c,w]),{code:'ER_CHECK_CONSTRAINT_VIOLATED'});
   await assert.rejects(exec('INSERT INTO child_world_progress(child_id,world_id) VALUES (?,?)',[c,w]),{code:'ER_DUP_ENTRY'});
  });
  const obj=w+'-starter-v1-rev2';
  const [[activeObj]]=await exec('SELECT active FROM world_objectives WHERE id=?',[obj]); assert.equal(Number(activeObj.active),1);
  const [[legacyObj]]=await exec('SELECT active FROM world_objectives WHERE id=?',[w+'-starter-v1']); assert.equal(Number(legacyObj.active),0);
  await t.test('Mémoire pédagogique : compteurs cohérents',async()=>{
   await exec('INSERT INTO child_objective_progress(child_id,objective_id,total_answers,correct_answers,incorrect_answers,mastery_percentage) VALUES (?,?,4,3,1,75)',[c,obj]);
   await assert.rejects(exec('UPDATE child_objective_progress SET incorrect_answers=2 WHERE child_id=? AND objective_id=?',[c,obj]),{code:'ER_CHECK_CONSTRAINT_VIOLATED'});
  });
  const [content]=await exec("INSERT INTO generated_contents(child_id,world_id,english_level,content_type,title,content,source) VALUES (?,?,?,'exercise','Test',?,'fallback')",[c,w,level,JSON.stringify({instructions:'Choose'})]);
  const cid=content.insertId;
  const addQ=(objective)=>exec("INSERT INTO generated_questions(content_id,objective_id,child_id,world_id,english_level,question,options,correct_option_id,explanation,difficulty,sort_order) VALUES (?,?,?,?,?,'Choose',?,'a','Explanation','easy',1)",[cid,objective,c,w,level,JSON.stringify([{id:'a',text:'Apple'},{id:'b',text:'Dog'}])]);
  await t.test('Périmètre du contenu et de l’objectif',async()=>{
   await assert.rejects(addQ('cascade-cristal-starter-v1-rev2'),{code:'ER_NO_REFERENCED_ROW_2'});
   await assert.rejects(exec("INSERT INTO generated_contents(child_id,world_id,parent_content_id,english_level,content_type,title,content,source) VALUES (?,?,?,?,'exercise','Test',JSON_OBJECT(),'fallback')",[other,w,cid,level]),{code:'ER_NO_REFERENCED_ROW_2'});
  });
  const [question]=await addQ(obj),qid=question.insertId;
  await t.test('Tentatives : identité enfant et idempotence',async()=>{
   const k=randomUUID();const attempt=(child,key)=>exec("INSERT INTO question_attempts(child_id,question_id,attempt_key,selected_option_id,is_correct) VALUES (?,?,?,'a',TRUE)",[child,qid,key]);
   await attempt(c,k);await assert.rejects(attempt(c,k),{code:'ER_DUP_ENTRY'});await assert.rejects(attempt(other,k),{code:'ER_NO_REFERENCED_ROW_2'});
  });
  await t.test('Test de niveau unique et détail JSON',async()=>{
   const sql="INSERT INTO level_test_results(child_id,english_level,cefr,score,max_score,strengths,weaknesses,feedback,skill_results) VALUES (?,'Starter','A1',1,3,JSON_ARRAY(),JSON_ARRAY(),'Test',?)";
   const detail=JSON.stringify({Vocabulary:{correct:1,total:1},Grammar:{correct:0,total:1},Reading:{correct:0,total:1}});
   await exec(sql,[c,detail]);await assert.rejects(exec(sql,[c,detail]),{code:'ER_DUP_ENTRY'});
  });
 } finally {try {if(conn){await conn.rollback();conn.release();}} finally {await pool.end();}}
});
