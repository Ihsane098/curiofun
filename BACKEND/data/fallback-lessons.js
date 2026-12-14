'use strict';
// Contenu editorial cible : Explorer, monde 1, present simple, assistance FR.
// Aucun fallback generique qui invente un objectif ou change le niveau.
const {comparativeLesson}=require('./fallback-comparatives');
function fallbackLesson(ctx) {
  const comparative=comparativeLesson(ctx);
  if(comparative)return comparative;
  if(ctx.worldId!=='prairie-soleil'||ctx.level!=='Explorer'||ctx.helperLanguage!=='fr'||
    !['animals and nature','forest and animals','animaux et nature'].includes(ctx.topic.toLowerCase())) return null;
  const o=ctx.objectives.find(o=>o.category==='Grammar' && (
    (o.id==='prairie-soleil-explorer-g1-rev2'&&o.title==='Décrire les habitudes au présent simple')));
  if(!o||(ctx.weakTopics.length&&!ctx.weakTopics.includes(o.id))) return null;
  return {title:'Animals and their habits',level:ctx.level,worldId:ctx.worldId,objectiveIds:[o.id],
    introduction:'Let’s discover what animals do!',
    explanation:'Au présent simple, ajoute généralement -s avec he, she ou it. Avec I, you, we et they, utilise la base du verbe. Pour fly, it devient flies.',
    vocabulary:[{en:'rabbit',translation:'lapin'},{en:'bird',translation:'oiseau'},{en:'forest',translation:'forêt'},{en:'fly',translation:'voler'}],
    examples:[{en:'A rabbit eats carrots.',translation:'Un lapin mange des carottes.'},{en:'A bird flies in the sky.',translation:'Un oiseau vole dans le ciel.'},{en:'Rabbits live in a forest.',translation:'Les lapins vivent dans une forêt.'}],
    summary:'Avec un sujet singulier comme a rabbit, utilise eats ; avec rabbits, utilise eat.'};
}
module.exports={fallbackLesson};
