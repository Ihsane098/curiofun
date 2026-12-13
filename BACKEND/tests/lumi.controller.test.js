"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createLumiController } = require("../controllers/lumi.controller");

function response() {
    return {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(value) { this.body = value; return this; }
    };
}
function fixture({ worlds, practiceContext, practiceResult } = {}) {
    let practiceCalls = 0;
    const controller = createLumiController({
        childModel: { async findChildById() { return { id: 7, parentId: 2, helperLanguage: "fr" }; } },
        progressModel: { async getStats() { return { englishLevel: "Starter" }; } },
        worldModel: worlds || {
            async listWorlds() {
                return { worlds: [
                    { id: "prairie-soleil", status: "unlocked" },
                    { id: "cascade-cristal", status: "locked" }
                ] };
            },
            async getWorldProgress(_id, worldId) {
                if (worldId === "cascade-cristal") {
                    throw Object.assign(new Error("Monde verrouillé"), { code: "WORLD_LOCKED" });
                }
                return { objectives: [{ id: "prairie-soleil-starter-s1-rev2", category: "Speaking" }] };
            }
        },
        lumi: {
            getTopics() {
                return [
                    { worldId: "prairie-soleil", speakingObjectiveId: "prairie-soleil-starter-s1-rev2" },
                    { worldId: "cascade-cristal", speakingObjectiveId: "cascade-cristal-starter-s1-rev2" }
                ];
            },
            validatePracticeInput() {
                return practiceContext || {
                    worldId: "prairie-soleil",
                    speakingObjectiveId: "prairie-soleil-starter-s1-rev2"
                };
            },
            async guidedPractice(ctx) { practiceCalls++; return practiceResult || { reply: "Well done!", worldId: ctx.worldId }; }
        }
    });
    return { controller, practiceCalls: () => practiceCalls };
}
const req = { user: { id: "7" }, body: {} };

test("topics only exposes worlds that the child has unlocked and that contain its Speaking objective", async () => {
    const f = fixture();
    const res = response();
    await f.controller.topics(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.topics.map(topic => topic.worldId), ["prairie-soleil"]);
});

test("practice rejects a locked world before invoking the AI service", async () => {
    const f = fixture({
        lumi: undefined,
        practiceContext: {
            worldId: "cascade-cristal",
            speakingObjectiveId: "cascade-cristal-starter-s1-rev2"
        }
    });
    const res = response();
    await f.controller.practice(req, res);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, "WORLD_LOCKED");
    assert.equal(f.practiceCalls(), 0);
});

test("practice is formative and only runs when the Speaking objective exists", async () => {
    const f = fixture();
    const res = response();
    await f.controller.practice(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.reply, "Well done!");
    assert.equal(f.practiceCalls(), 1);
});
