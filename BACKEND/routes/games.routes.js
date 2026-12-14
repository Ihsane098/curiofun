"use strict";

const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");
const { sessionLimiter, readLimiter } = require("../middleware/rate-limit.middleware");
const controller = require("../controllers/games.controller");

const router = express.Router();
router.use(authenticate, authorizeRoles("child"));
router.post("/start", sessionLimiter, controller.start);
// Les essais de jeu sont rapides et indépendants du quota des exercices notés.
router.post("/answer", readLimiter, controller.answer);

module.exports = router;
