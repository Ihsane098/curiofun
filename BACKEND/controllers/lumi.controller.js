"use strict";

const childModel = require("../models/child.model");
const progressModel = require("../models/progress.model");
const worldModel = require("../models/world.model");
const lumi = require("../services/lumi.service");

async function withChild(req, res, work) {
    const childId = Number(req.user?.id);
    if (!Number.isSafeInteger(childId) || childId < 1 || childId > 4294967295) {
        return res.status(401).json({ message: "Session enfant invalide" });
    }

    const abortController = new AbortController();
    const abortOnDisconnect = () => {
        if (!res.writableEnded) {
            abortController.abort(Object.assign(new Error("Client disconnected"), {
                name: "AbortError"
            }));
        }
    };
    req.once("aborted", abortOnDisconnect);
    res.once("close", abortOnDisconnect);

    try {
        const child = await childModel.findChildById(childId);
        if (!child) return res.status(404).json({ message: "Profil enfant introuvable" });
        const stats = await progressModel.getStats(childId, Number(child.parentId));
        if (!stats?.englishLevel) {
            return res.status(403).json({
                message: "Test de niveau obligatoire",
                has_taken_test: false
            });
        }

        const result = await work(child, stats.englishLevel, childId, abortController.signal);
        if (abortController.signal.aborted || res.destroyed) return;
        return res.status(200).json(result);
    } catch (error) {
        if (abortController.signal.aborted || res.destroyed) return;

        const codes = {
            VALIDATION: 400,
            PLACEMENT_REQUIRED: 403,
            LEVEL_MISMATCH: 409,
            WORLD_LOCKED: 403,
            NOT_FOUND: 404
        };
        if (Object.hasOwn(codes, error.code)) {
            return res.status(codes[error.code]).json({
                message: error.message,
                code: error.code
            });
        }
        console.error("Lumi controller:", error.code || error.name);
        return res.status(500).json({ message: "Service pedagogique indisponible" });
    } finally {
        req.removeListener("aborted", abortOnDisconnect);
        res.removeListener("close", abortOnDisconnect);
    }
}

function story(req, res) {
    return withChild(req, res, async (child, level, childId, signal) => {
        const ctx = lumi.validateStoryInput(req.body, child, level);
        await worldModel.getWorldProgress(childId, ctx.worldId);
        if (signal.aborted) return null;
        return lumi.createStory(ctx, { signal });
    });
}

function practice(req, res) {
    return withChild(req, res, async (child, level, childId, signal) => {
        const ctx = lumi.validatePracticeInput(req.body, child, level);
        await worldModel.getWorldProgress(childId, ctx.worldId);
        if (signal.aborted) return null;
        return lumi.guidedPractice(ctx, { signal });
    });
}

function topics(req, res) {
    return withChild(req, res, async (_child, level, childId) => {
        const state = await worldModel.listWorlds(childId);
        const accessibleWorldIds = state.worlds
            .filter(world => world.status !== "locked")
            .map(world => world.id);
        return { topics: lumi.getTopics(level, accessibleWorldIds) };
    });
}

module.exports = { story, practice, topics };
