"use strict";

// Difficulte relative au niveau initial, jamais un nouveau niveau CECRL.
// Proposition : les preuves recentes ne seront exploitees qu'apres integration
// des soumissions et du calcul de mastery_percentage par le serveur.
const LEVELS = ["Starter","Explorer","Adventurer"];
function recommendDifficulty({level,category,placementRate=null,totalAnswers=0,mastery=0,isMastered=false}={}) {
    if(!LEVELS.includes(level) ||
        !["Vocabulary","Grammar","Reading","Speaking"].includes(category) ||
        !Number.isInteger(totalAnswers) || totalAnswers<0 ||
        !Number.isFinite(mastery) || mastery<0 || mastery>100 ||
        typeof isMastered!=="boolean" ||
        (placementRate!==null && (!Number.isFinite(placementRate)||placementRate<0||placementRate>1))) {
        throw Object.assign(new Error("Donnees de difficulte invalides"),{code:"VALIDATION"});
    }
    const baseline = level==="Starter"?"easy":"medium";
    // Pas de mesure orale inventee a partir du placement ecrit ou des QCM.
    if(category==="Speaking")return {difficulty:baseline,reason:"speaking_unassessed"};
    // La maitrise exige cinq preuves admissibles ; un taux seul ne suffit pas.
    if(totalAnswers>=5 && isMastered && mastery>=80)
        return {difficulty:"hard",reason:"recent_mastery"};
    // Deux preuves au minimum avant d'utiliser le taux recent.
    if(totalAnswers>=2){
        if(mastery<50)return {difficulty:"easy",reason:"recent_difficulty"};
        if(mastery>=80 && level==="Starter")
            return {difficulty:"medium",reason:"recent_progress"};
        return {difficulty:baseline,reason:"consolidation"};
    }
    if(placementRate!==null && placementRate<0.5)
        return {difficulty:"easy",reason:"placement_support"};
    return {difficulty:baseline,reason:"level_baseline"};
}
module.exports={recommendDifficulty};
