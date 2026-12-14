"use strict";

const { validSubject } = require("../config/security");
const { getAdaptivePlan } = require("../models/adaptive.model");
const { createGamesService } = require("../services/games.service");
const engine = require("../services/games-engine");

const games = createGamesService({ getAdaptivePlan, engine });

// N'envoyer ni les erreurs du moteur, ni les informations internes du profil.
const errors = {
    INVALID_GAME: [400, "Choisis un jeu et un monde."],
    INVALID_ANSWER: [400, "Cette réponse n’est pas disponible. Essaie encore."],
    PLACEMENT_REQUIRED: [403, "Fais d’abord ton test de niveau."],
    WORLD_LOCKED: [403, "Ce monde est encore verrouillé."],
    NOT_FOUND: [404, "Profil ou monde introuvable."],
    GAME_NOT_FOUND: [404, "Cette partie n’est plus disponible. Lance une nouvelle partie."],
    STALE_STEP: [409, "Cette réponse a déjà été traitée. Relance une partie."],
    CATALOGUE_INVALID: [409, "Les activités de ce monde sont indisponibles."],
    CATALOGUE_ALIGNMENT_REQUIRED: [409, "Les activités de ce monde sont indisponibles."],
    GAMES_BUSY: [503, "Les jeux sont occupés. Réessaie dans un instant."]
};

function handle(play, successStatus) {
    return async (req, res, next) => {
        if (!validSubject(req.user?.id)) {
            return res.status(401).json({ message: "Session enfant invalide." });
        }
        try {
            const result = await play(Number(req.user.id), req.body);
            return res.status(successStatus).json(result);
        } catch (error) {
            if (!Object.hasOwn(errors, error.code)) return next(error);
            const [status, message] = errors[error.code];
            return res.status(status).json({ code: error.code, message });
        }
    };
}

module.exports = {
    start: handle(games.start, 201),
    answer: handle(games.answer, 200)
};
