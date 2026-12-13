const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const authorizeRoles = require("../middleware/role.middleware");
const { getCatalog, getMyProgress, getChildProgress } =
    require("../controllers/learning.controller");

const { getPreferences, savePreferences } = require("../controllers/profile.controller");
const { getPlan } = require("../controllers/adaptive.controller");
const { readContent } = require("../controllers/content.controller");
const { submit } = require("../controllers/submission.controller");
const { dashboard } = require("../controllers/parent-dashboard.controller");
const {readLimiter,submitLimiter}=require("../middleware/rate-limit.middleware");
const router = express.Router();
router.get("/preferences", authenticate, authorizeRoles("child"), readLimiter, getPreferences);
router.patch("/preferences", authenticate, authorizeRoles("child"), submitLimiter, savePreferences);
router.get("/worlds/:worldId/plan", authenticate, authorizeRoles("child"), readLimiter, getPlan);
router.get("/contents/:contentId", authenticate, authorizeRoles("child"), readLimiter, readContent);
router.post("/submit", authenticate, authorizeRoles("child"), submitLimiter, submit);
router.get("/catalog", authenticate, authorizeRoles("child"), readLimiter, getCatalog);
router.get("/progress", authenticate, authorizeRoles("child"), readLimiter, getMyProgress);
router.get("/children/:id/progress", authenticate, authorizeRoles("parent"), readLimiter, getChildProgress);
router.get("/children/:id/dashboard", authenticate, authorizeRoles("parent"), readLimiter, dashboard);
module.exports = router;
