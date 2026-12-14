"use strict";

const { randomUUID } = require("node:crypto");
const { WORLD_IDS } = require("./world.service");
const { requireV2 } = require("./lesson-integration.service");

const GAMES = ["pairs", "mystery", "sentence", "picture"];
const LIFETIME_MS = 30 * 60 * 1000;
const MAX_PER_CHILD = 4;

function fail(code) {
    throw Object.assign(new Error(code), { code });
}

function hasFields(body, fields) {
    return body !== null && typeof body === "object" && !Array.isArray(body) &&
        Object.keys(body).length === fields.length && fields.every(key => Object.hasOwn(body, key));
}

function validChoice(value) {
    return typeof value === "string" && value.length <= 128 && value.trim().length > 0;
}

// Parties d'entraînement éphémères. Un seul processus Node conserve les parties.
// Aucune soumission officielle, attribution d'XP ou écriture de maîtrise.
function createGamesService({ getAdaptivePlan, engine, now = Date.now, capacity = 1024 }) {
    const sessions = new Map();

    function makeRoom(childId, time) {
        const owned = [];
        for (const [id, entry] of sessions) {
            if (entry.expiresAt <= time) sessions.delete(id);
            else if (entry.childId === childId) owned.push(id);
        }
        // Map suit l'ordre d'ouverture. Un enfant ne peut évincer que sa propre partie.
        if (owned.length >= MAX_PER_CHILD) sessions.delete(owned[0]);
        if (sessions.size >= capacity) fail("GAMES_BUSY");
    }

    async function start(childId, body) {
        if (!hasFields(body, ["worldId", "game"]) ||
            !WORLD_IDS.includes(body.worldId) || !GAMES.includes(body.game)) {
            fail("INVALID_GAME");
        }

        // getAdaptivePlan impose le placement et contrôle le déblocage du monde.
        const { worldId, game } = body;
        const plan = await getAdaptivePlan(childId, worldId);
        if (plan.worldId !== worldId) fail("CATALOGUE_INVALID");
        requireV2(plan);

        const session = engine.createSession({ worldId, level: plan.level, game });
        const state = engine.view(session);
        const sessionId = randomUUID();
        const time = now();
        makeRoom(childId, time);
        sessions.set(sessionId, { childId, session, expiresAt: time + LIFETIME_MS });
        return { sessionId, ...state };
    }

    function answer(childId, body) {
        if (!hasFields(body, ["sessionId", "step", "answer"]) ||
            typeof body.sessionId !== "string" || body.sessionId.length !== 36 ||
            !Number.isSafeInteger(body.step) || body.step < 0) {
            fail("INVALID_ANSWER");
        }
        const { sessionId, step, answer: choice } = body;
        if (!validChoice(choice) && !(Array.isArray(choice) && choice.length > 0 &&
            choice.length <= 20 && choice.every(validChoice))) {
            fail("INVALID_ANSWER");
        }

        const entry = sessions.get(sessionId);
        if (!entry || entry.childId !== childId) fail("GAME_NOT_FOUND");
        if (entry.expiresAt <= now()) {
            sessions.delete(sessionId);
            fail("GAME_NOT_FOUND");
        }

        // La validation de l'étape et la correction sont synchrones pour qu'un
        // double clic ne puisse pas valider deux questions successives.
        if (engine.view(entry.session).step !== step) fail("STALE_STEP");
        const state = engine.submit(entry.session, choice);
        if (state.done) sessions.delete(sessionId);
        return { sessionId, ...state };
    }

    return { start, answer };
}

module.exports = { createGamesService };
