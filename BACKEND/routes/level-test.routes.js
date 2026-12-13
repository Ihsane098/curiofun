const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { getQuestions, evaluateLevelTest, getResult } =
    require("../controllers/level-test.controller");
const authenticate = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");

const router = express.Router();

// Limites de demonstration, en memoire, pour un seul processus Node.js.
const commonLimit = {
    windowMs: 60 * 60 * 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Trop de demandes. Reessayez plus tard." }
};
const childLimiter = rateLimit({
    ...commonLimit, limit: 3,
    keyGenerator: req => "placement-child-" + req.user.id
});
const globalLimiter = rateLimit({
    ...commonLimit, limit: 30,
    keyGenerator: () => "placement-global"
});

router.use(authenticate, authorizeRoles("child"));
router.get("/questions", getQuestions);
router.get("/result", getResult);
router.post("/evaluate", childLimiter, globalLimiter, evaluateLevelTest);

module.exports = router;
