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
const router = express.Router();
router.get("/preferences", authenticate, authorizeRoles("child"), getPreferences);
router.patch("/preferences", authenticate, authorizeRoles("child"), savePreferences);
router.get("/worlds/:worldId/plan", authenticate, authorizeRoles("child"), getPlan);
router.get("/contents/:contentId", authenticate, authorizeRoles("child"), readContent);
router.post("/submit", authenticate, authorizeRoles("child"), submit);
router.get("/catalog", authenticate, authorizeRoles("child"), getCatalog);
router.get("/progress", authenticate, authorizeRoles("child"), getMyProgress);
router.get("/children/:id/progress", authenticate, authorizeRoles("parent"), getChildProgress);
router.get("/children/:id/dashboard", authenticate, authorizeRoles("parent"), dashboard);
module.exports = router;
