// Test réel MySQL. Refus de démarrer sur une base autre que curiofun_test.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
if(process.env.DB_NAME!=='curiofun_test') throw new Error('Définir DB_NAME=curiofun_test avant les tests');
if(process.env.DB_USER!=='curiofun_test_app') throw new Error('Définir DB_USER=curiofun_test_app : compte de test dédié');
const pool=require('../config/db');
const P=require('../models/parent.model'), C=require('../models/child.model');
const G=require('../models/progress.model'), R=require('../models/reward.model');
const key=()=>randomUUID();
// Hash bcrypt d'un PIN fictif, réservé aux tests ; aucun vrai identifiant.
const pinHash='$2b$10$/fheGBFSTHifNBKXXemKXewKf9zyG4mmSLt.nTbxdTuBY54b/UDM6';
test('CurioFun : intégration MySQL',async t=>{
 const parentIds=[],childIds=[];
 try {
  const [[db]]=await pool.query('SELECT DATABASE() AS name');
  assert.equal(db.name,'curiofun_test');
  assert.equal(await pool.testConnection(),true);
  const [[idx]]=await pool.query("SELECT COUNT(*) AS n FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='daily_presence' AND index_name='idx_presence_date'");
  assert.equal(Number(idx.n),1);
  const email=key()+'@example.invalid';
  // Hash factice, jamais utilisé pour une authentification.
  const a=await P.createParent({name:'Parent test A',email,passwordHash:'!test-only-disabled!'}); parentIds.push(a.id);
  const b=await P.createParent({name:'Parent test B',email:key()+'@example.invalid',passwordHash:'!test-only-disabled!'}); parentIds.push(b.id);
  await t.test('Email unique, hash non exposé',async()=>{
   assert.equal(a.name,'Parent test A');
   assert.equal(a.passwordHash,undefined);
   assert.equal((await P.findParentById(a.id)).name,a.name);
   assert.equal((await P.findParentByEmail(email)).passwordHash,'!test-only-disabled!');
   await assert.rejects(P.createParent({email:key()+'@example.invalid',passwordHash:'!test-only-disabled!'}),{code:'VALIDATION'});
   assert.equal((await P.findParentByEmail(email.toUpperCase())).id,a.id);
   await assert.rejects(P.createParent({name:'Parent test A',email,passwordHash:'!test-only-disabled!'}),{code:'DUPLICATE'});
  });
  const c=await C.createChild({parentId:a.id,nickname:'Demo-'+key(),schoolYear:5,pinHash}); childIds.push(c.id);
  const ctx={childId:c.id,parentId:a.id};
  await t.test('Clés étrangères et isolation parent-enfant',async()=>{
   await assert.rejects(pool.execute('INSERT INTO children(parent_id,nickname,school_year,pin_hash) VALUES (0,?,5,?)',['Orphan-'+key(),pinHash]),{code:'ER_NO_REFERENCED_ROW_2'});
   assert.equal(await C.findChildByIdAndParent(c.id,b.id),null);
   assert.equal((await C.listChildrenByParent(b.id)).length,0);
   await assert.rejects(C.updateChild({childId:c.id,parentId:b.id,nickname:'Interdit'}),{code:'NOT_FOUND'});
   assert.equal((await C.updateChild({...ctx,helperLanguage:'ar'})).helperLanguage,'ar');
   await assert.rejects(G.getProgress(c.id,b.id),{code:'NOT_FOUND'});
   await assert.rejects(R.awardReward({childId:c.id,parentId:b.id,rewardId:'first-quest'}),{code:'NOT_FOUND'});
  });
  await t.test('PIN bcrypt, pseudonyme unique et hash réservé à l’authentification',async()=>{
   assert.equal(c.pinHash,undefined);
   const auth=await C.findChildByNickname(c.nickname.toUpperCase());
   assert.equal(auth.id,c.id); assert.equal(auth.pinHash,pinHash);
   assert.equal(await C.findChildByNickname('absent-'+key()),null);
   assert.equal((await C.findChildByIdAndParent(c.id,a.id)).pinHash,undefined);
   assert.equal((await C.listChildrenByParent(a.id))[0].pinHash,undefined);
   await assert.rejects(C.createChild({parentId:b.id,nickname:'bad-'+key(),schoolYear:5,pinHash:'1234'}),{code:'VALIDATION'});
   await assert.rejects(C.createChild({parentId:b.id,nickname:c.nickname.toUpperCase(),schoolYear:5,pinHash}).then(row=>{childIds.push(row.id);return row;}),{code:'DUPLICATE'});
   const d=await C.createChild({parentId:b.id,nickname:'Demo-'+key(),schoolYear:5,pinHash}); childIds.push(d.id);
   await assert.rejects(C.updateChild({childId:d.id,parentId:b.id,nickname:c.nickname}),{code:'DUPLICATE'});
   assert.equal((await C.findChildByIdAndParent(d.id,b.id)).nickname,d.nickname);
  });
  const attemptKey=key();
  const stats={englishLevel:'Apprenti',lumiLevel:1,stars:3,xp:50,gems:1,streak:1,expectedVersion:0};
  const payload={...ctx,activityId:'prairie-soleil-vocabulary',attemptKey,score:75,status:'completed',stats,rewardIds:['first-quest']};
  await t.test('Scores, référence, idempotence et concurrence',async()=>{
   await assert.rejects(G.saveProgress({...payload,score:101}),{code:'VALIDATION'});
   await assert.rejects(G.saveProgress({...payload,activityId:'inconnue'}),{code:'NOT_FOUND'});
   await assert.rejects(pool.execute('INSERT INTO progress(child_id,activity_id,score,status) VALUES (?,?,?,?)',[c.id,'prairie-soleil-vocabulary',101,'completed']),{code:'ER_CHECK_CONSTRAINT_VIOLATED'});
   const outcomes=await Promise.all([G.saveProgress(payload),G.saveProgress(payload)]);
   assert.equal(outcomes.filter(r=>!r.duplicate).length,1);
   assert.equal((await G.listAttempts(c.id,a.id)).length,1);
   assert.equal((await G.getProgress(c.id,a.id))[0].score,75);
   assert.equal((await G.getStats(c.id,a.id)).xp,50);
   assert.equal((await G.getStats(c.id,a.id)).version,1);
   await assert.rejects(G.saveProgress({...payload,score:80}),{code:'CONFLICT'});
   await assert.rejects(G.saveStats({...ctx,...stats}),{code:'CONFLICT'});
  });
  await t.test('Récompense unique et présence quotidienne unique',async()=>{
   assert.equal((await R.awardReward({...ctx,rewardId:'first-quest'})).awarded,false);
   assert.equal((await R.listRewards(c.id,a.id)).length,1);
   await G.markPresence({...ctx,date:'2026-12-07'}); await G.markPresence({...ctx,date:'2026-12-07'});
   assert.deepEqual(await G.listPresence(c.id,a.id),['2026-12-07']);
  });
  await t.test('Rollback sur opération multi-table échouée',async()=>{
   await assert.rejects(G.saveProgress({...payload,attemptKey:key(),score:100,stats:{...stats,xp:99,expectedVersion:1},rewardIds:['inconnue']}),{code:'ER_NO_REFERENCED_ROW_2'});
   assert.equal((await G.getProgress(c.id,a.id))[0].score,75);
   assert.equal((await G.getStats(c.id,a.id)).xp,50);
   assert.equal((await G.listAttempts(c.id,a.id)).length,1);
  });
  await t.test('Niveau anglais indépendant, autorisation et contrôle de version',async()=>{
   const before=await G.getStats(c.id,a.id);
   await assert.rejects(G.updateEnglishLevel({childId:c.id,parentId:b.id,englishLevel:'A1'}),{code:'NOT_FOUND'});
   await assert.rejects(G.updateEnglishLevel({...ctx,englishLevel:''}),{code:'VALIDATION'});
   const updated=await G.updateEnglishLevel({...ctx,englishLevel:'A1'});
   assert.deepEqual(updated,{...before,englishLevel:'A1',version:before.version+1});
   assert.deepEqual(await G.getStats(c.id,a.id),updated);
   await assert.rejects(G.saveStats({...ctx,...stats,expectedVersion:before.version}),{code:'CONFLICT'});
  });
  await t.test('Persistance après démarrage d’un autre processus Node',()=>{
   const model=require.resolve('../models/progress.model'); const db=require.resolve('../config/db');
   const code=`(async()=>{const p=require(${JSON.stringify(db)});try{const g=require(${JSON.stringify(model)});const r=await g.getProgress(${c.id},${a.id});process.stdout.write(JSON.stringify(r));}finally{await p.end()}})().catch(e=>{console.error(e);process.exitCode=1})`;
   const rows=JSON.parse(execFileSync(process.execPath,['-e',code],{encoding:'utf8',env:process.env}));
   assert.equal(rows[0].score,75);
  });
 } finally {
  // Nettoyage ciblé : uniquement les identifiants fictifs créés par ce test.
  try {
   for(const cid of childIds){
    for(const table of ['daily_presence','child_rewards','attempts','progress','child_stats']) await pool.execute(`DELETE FROM ${table} WHERE child_id=?`,[cid]);
    await pool.execute('DELETE FROM children WHERE id=?',[cid]);
   }
   for(const pid of parentIds) await pool.execute('DELETE FROM parents WHERE id=?',[pid]);
  } finally { await pool.end(); }
 }
});
