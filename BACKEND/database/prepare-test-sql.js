// Génère un script SQL séparé, à lancer comme administrateur dans Workbench.
const fs=require('node:fs');
const path=require('node:path');
const names=['schema.sql','migrations/001_presence_date_index.sql','migrations/002_authentication.sql','migrations/003_level_test_results.sql','migrations/004_adaptive_worlds.sql','migrations/005_adaptive_learning.sql','migrations/006_pedagogical_catalogue_rev2.sql','seed.sql'];
const sql=names.map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')
 .replace(/CREATE DATABASE IF NOT EXISTS curiofun\b/g,'CREATE DATABASE IF NOT EXISTS curiofun_test')
 .replace(/USE curiofun;/g,'USE curiofun_test;')).join('\n');
// Ecriture hors de la base normale. Refuse d'écraser un fichier existant.
const out=path.join(__dirname,'test-setup.local.sql');
fs.writeFileSync(out,sql,{flag:'wx'}); console.log(out);
