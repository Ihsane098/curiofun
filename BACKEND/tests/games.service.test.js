"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { createGamesService } = require("../services/games.service");
const { objectiveIdFor, SUFFIX_CATEGORIES } = require("../data/objective-catalog");

const worldId = "prairie-soleil";
const start = { worldId, game: "picture" };
const reply = (state, answer = "a") => ({ sessionId: state.sessionId, step: state.step, answer });

function plan(level = "Explorer") {
    return {
        worldId, level,
        objectives: Object.entries(SUFFIX_CATEGORIES).map(([suffix, category]) => ({
            id: objectiveIdFor(worldId, level, suffix),
            title: "Mission " + suffix, category, isRequired: category !== "Speaking"
        }))
    };
}

// Moteur réduit à deux étapes pour tester le cycle de vie indépendamment des tirages.
const engine = {
    createSession: data => ({ ...data, privateSolution: "b", step: 0 }),
    view: ({ step, game, level }) => ({ step, game, level, done: step === 2 }),
    submit(session, answer) {
        if (answer === "invalid") throw Object.assign(Error(), { code: "INVALID_ANSWER" });
        session.step++;
        return this.view(session);
    }
};
function create(options) {
    return createGamesService({ engine, getAdaptivePlan: async () => plan(), ...options });
}

test("jeux : niveau du plan serveur, aucune donnée interne, champs stricts", async () => {
    const games = create({ getAdaptivePlan: async (id, world) => {
        assert.equal(id, 13);
        assert.equal(world, worldId);
        return plan("Adventurer");
    } });
    for (const game of ["pairs", "mystery", "sentence", "picture"]) {
        const { sessionId, ...state } = await games.start(13, { worldId, game });
        assert.deepEqual(state, { step: 0, game, level: "Adventurer", done: false });
        assert.equal(sessionId.length, 36);
    }
    for (const body of [null, [], {}, { ...start, level: "Starter" }, { ...start, childId: 2 },
        { ...start, game: "voice" }, { ...start, worldId: "other" }, { ...start, score: 10 }]) {
        await assert.rejects(games.start(13, body), { code: "INVALID_GAME" });
    }
});

test("jeux : placement, verrou et catalogue vérifiés avant création", async () => {
    for (const code of ["PLACEMENT_REQUIRED", "WORLD_LOCKED", "NOT_FOUND"]) {
        const games = create({ getAdaptivePlan: async () => { throw Object.assign(Error(), { code }); } });
        await assert.rejects(games.start(13, start), { code });
    }
    const games = create({ getAdaptivePlan: async () => ({ ...plan(), objectives: [] }) });
    await assert.rejects(games.start(13, start), { code: "CATALOGUE_ALIGNMENT_REQUIRED" });
});

test("jeux : isolation par enfant, double clic, suppression à la fin", async () => {
    const games = create();
    const first = await games.start(13, start);
    assert.throws(() => games.answer(9, reply(first)), { code: "GAME_NOT_FOUND" });
    assert.throws(() => games.answer(13, reply(first, "invalid")), { code: "INVALID_ANSWER" });
    const second = games.answer(13, reply(first));
    assert.equal(second.step, 1);
    assert.equal(second.sessionId, first.sessionId);
    assert.throws(() => games.answer(13, reply(first)), { code: "STALE_STEP" });
    const result = games.answer(13, reply(second, ["a", "b"]));
    assert.equal(result.done, true);
    assert.equal(Object.hasOwn(result, "privateSolution"), false);
    assert.throws(() => games.answer(13, reply(result)), { code: "GAME_NOT_FOUND" });
});

test("jeux : les requêtes incorrectes ne modifient pas la partie", async () => {
    const games = create();
    const first = await games.start(1, start);
    for (const answer of [null, {}, [], [1], [""], "a".repeat(129), Array(21).fill("a")]) {
        assert.throws(() => games.answer(1, reply(first, answer)), { code: "INVALID_ANSWER" });
    }
    for (const patch of [{ step: "0" }, { step: -1 }, { sessionId: [] }, { score: 1 }]) {
        assert.throws(() => games.answer(1, { ...reply(first), ...patch }), { code: "INVALID_ANSWER" });
    }
    assert.equal(games.answer(1, reply(first)).step, 1);
});

test("jeux : durée limitée, capacité globale et éviction par enfant", async () => {
    let time = 0;
    const games = create({ capacity: 5, now: () => time });
    const other = await games.start(2, start);
    const oldest = await games.start(1, start);
    for (let i = 0; i < 4; i++) await games.start(1, start);
    assert.throws(() => games.answer(1, reply(oldest)), { code: "GAME_NOT_FOUND" });
    await assert.rejects(games.start(3, start), { code: "GAMES_BUSY" });
    const next = games.answer(2, reply(other));
    time += 30 * 60 * 1000;
    assert.throws(() => games.answer(2, reply(next)), { code: "GAME_NOT_FOUND" });
    await games.start(3, start);
    await games.start(4, start);
});

test("jeux HTTP : le JWT enfant contrôle l’accès aux deux routes", async t => {
    // Tests dans un processus Node isolé, sans serveur MySQL ni clé de production.
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    process.env.DB_PASSWORD = randomBytes(16).toString("hex");
    process.env.JWT_EXPIRES_IN = "5m";
    const { generateToken } = require("../services/token.service");
    const child = generateToken({ id: 13, role: "child" });
    const parent = generateToken({ id: 13, role: "parent" });
    t.mock.method(require("../models/adaptive.model"), "getAdaptivePlan", async (id, world) => {
        assert.equal(id, 13);
        if (world !== worldId) throw Object.assign(Error("interne"), { code: "WORLD_LOCKED" });
        return plan();
    });

    const express = require("express");
    const app = express();
    app.use(express.json());
    app.use("/api/games", require("../routes/games.routes"));
    app.use(require("../middleware/error.middleware").errorHandler);
    const server = app.listen(0, "127.0.0.1");
    t.after(() => server.close());
    await once(server, "listening");
    const post = async (route, body, jwt) => {
        const headers = { "Content-Type": "application/json" };
        if (jwt) headers.Authorization = "Bearer " + jwt;
        const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/games/" + route,
            { method: "POST", headers, body: JSON.stringify(body) });
        return { status: res.status, data: await res.json() };
    };
    for (const route of ["start", "answer"]) {
        assert.equal((await post(route, start)).status, 401);
        assert.equal((await post(route, start, parent)).status, 403);
    }
    const locked = await post("start", { ...start, worldId: "cascade-cristal" }, child);
    assert.equal(locked.status, 403);
    assert.equal(locked.data.code, "WORLD_LOCKED");
    assert.notEqual(locked.data.message, "interne");
    assert.equal((await post("start", { ...start, level: "Starter" }, child)).status, 400);
    const first = await post("start", start, child);
    assert.equal(first.status, 201);
    assert.equal(first.data.level, "Explorer");
    const stale = await post("answer", { ...reply(first.data), step: first.data.step + 1 }, child);
    assert.equal(stale.status, 409);
    assert.equal(stale.data.code, "STALE_STEP");
    const invalid = await post("answer", reply(first.data, "not-a-choice"), child);
    assert.equal(invalid.status, 400);
    assert.equal(invalid.data.code, "INVALID_ANSWER");
    const body = reply(first.data, first.data.question.choices[0].id);
    const stranger = generateToken({ id: 14, role: "child" });
    assert.equal((await post("answer", body, stranger)).status, 404);
    const second = await post("answer", body, child);
    assert.equal(second.status, 200);
    assert.equal(second.data.sessionId, first.data.sessionId);
    assert.equal(typeof second.data.feedback.correct, "boolean");
    assert.equal((await post("answer", body, child)).status, 409);
});
