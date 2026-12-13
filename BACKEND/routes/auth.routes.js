const express = require("express");

// Importation des controleurs
const {
    register,
    login,
    getProfile,
    updateProfile,
    changePassword
} = require("../controllers/auth.controller");

// Importation des protections
const authenticate =
    require("../middleware/auth.middleware");

const authorizeRoles =
    require("../middleware/role.middleware");

const {
    parentLoginLimiter,
    registerLimiter
} = require("../middleware/rate-limit.middleware");

const router = express.Router();

// Inscription du parent
router.post(
    "/register",
    registerLimiter,
    register
);

// Connexion du parent
router.post(
    "/login",
    parentLoginLimiter,
    login
);

// Consultation du profil parent
router.get(
    "/profile",
    authenticate,
    authorizeRoles("parent"),
    getProfile
);

// Modification du profil parent
router.patch(
    "/profile",
    authenticate,
    authorizeRoles("parent"),
    updateProfile
);

// Changement du mot de passe
router.patch(
    "/password",
    authenticate,
    authorizeRoles("parent"),
    parentLoginLimiter,
    changePassword
);

module.exports = router;