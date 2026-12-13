"use strict";

const BADGES = Object.freeze({
    firstQuest: Object.freeze({ id: "curiofun-first-quest", title: "Premiers pas", kind: "badge" }),
    perfectScore: Object.freeze({ id: "curiofun-perfect-score", title: "Sans faute", kind: "badge" })
});

function calculateActivityRewards({ correct, total } = {}) {
    if (!Number.isInteger(correct) || !Number.isInteger(total) ||
        total < 1 || correct < 0 || correct > total) {
        throw Object.assign(new Error("Resultat de quiz invalide"), { code: "VALIDATION" });
    }
    const rate = correct / total;
    const starsEarned = rate === 1 ? 3 : rate >= 0.8 ? 2 : rate >= 0.6 ? 1 : 0;
    // 5 XP pour participer + 5 XP par bonne réponse.
    const xpEarned = 5 + correct * 5;
    return { xpEarned, starsEarned };
}

async function grantBadge(conn, childId, badge) {
    await conn.execute(
        `INSERT INTO rewards(id,title,kind) VALUES (?,?,?)
         ON DUPLICATE KEY UPDATE title=VALUES(title),kind=VALUES(kind)`,
        [badge.id, badge.title, badge.kind]
    );
    const [inserted] = await conn.execute(
        "INSERT IGNORE INTO child_rewards(child_id,reward_id) VALUES (?,?)",
        [childId, badge.id]
    );
    return inserted.affectedRows === 1 ? { ...badge, newlyAwarded: true } : null;
}

async function awardActivityRewards(conn, childId, result) {
    const reward = calculateActivityRewards(result);
    const [updated] = await conn.execute(
        "UPDATE child_stats SET xp=xp+?, stars=stars+?, version=version+1 WHERE child_id=?",
        [reward.xpEarned, reward.starsEarned, childId]
    );
    if (updated.affectedRows !== 1) {
        throw Object.assign(new Error("Statistiques enfant introuvables"), { code: "NOT_FOUND" });
    }
    const badges = [];
    const first = await grantBadge(conn, childId, BADGES.firstQuest);
    if (first) badges.push(first);
    if (result.correct === result.total) {
        const perfect = await grantBadge(conn, childId, BADGES.perfectScore);
        if (perfect) badges.push(perfect);
    }
    return { ...reward, badges };
}

async function awardWorldCompletionReward(conn, childId, worldId, worldTitle) {
    const badge = {
        id: "curiofun-world-complete-" + worldId,
        title: "Gardien de " + worldTitle,
        kind: "trophy"
    };
    return grantBadge(conn, childId, badge);
}

module.exports = { BADGES, calculateActivityRewards, awardActivityRewards, awardWorldCompletionReward };
