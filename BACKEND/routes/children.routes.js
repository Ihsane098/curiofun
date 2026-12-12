const express = require("express");

// Importation des controleurs
const {
    createChild,
    getChildren,
    loginChild,
    createChildSession,
    updateChild,
    resetChildPin
} = require("../controllers/children.controller");

// Importation des middlewares
const authenticate =
    require("../middleware/auth.middleware");

const authorizeRoles =
    require("../middleware/role.middleware");

const {
    childLoginLimiter,readLimiter,parentWriteLimiter,pinResetLimiter,sessionLimiter
} = require("../middleware/rate-limit.middleware");

const router = express.Router();

// Creation d'un profil enfant
router.post(
    "/",
    authenticate,
    authorizeRoles("parent"),
    parentWriteLimiter,
    createChild
);

// Recuperation des profils enfants
router.get(
    "/",
    authenticate,
    authorizeRoles("parent"),
    readLimiter,
    getChildren
);

// Connexion directe de l'enfant
router.post(
    "/login",
    childLoginLimiter,
    loginChild
);

// Ouverture d'une session enfant
router.post(
    "/:id/session",
    authenticate,
    authorizeRoles("parent"),
    sessionLimiter,
    createChildSession
);

// Modification du profil enfant
router.patch(
    "/:id",
    authenticate,
    authorizeRoles("parent"),
    parentWriteLimiter,
    updateChild
);

// Reinitialisation du PIN enfant
router.patch(
    "/:id/pin",
    authenticate,
    authorizeRoles("parent"),
    pinResetLimiter,
    resetChildPin
);

module.exports = router;