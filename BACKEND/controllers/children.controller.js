
// Importation des services d'authentification
const {
    hashPassword,
    verifyPassword
} = require("../services/auth.service");

const {
    generateToken
} = require("../services/token.service");

// Importation des modeles MySQL
const childModel = require("../models/child.model");
const progressModel = require("../models/progress.model");
const { profileState } = require("../services/profile.service");


// ==========================================
// FONCTIONS DE VALIDATION
// ==========================================

// Verification du pseudonyme
function isValidNickname(nickname) {
    return (
        typeof nickname === "string" &&
        nickname.trim().length >= 1 &&
        nickname.trim().length <= 24
    );
}

// Verification du code PIN
function isValidPin(pin) {
    return (
        typeof pin === "string" &&
        /^\d{4,8}$/.test(pin)
    );
}

// Verification des identifiants
function validId(value) {

    if (!/^[1-9]\d*$/.test(String(value))) {
        return false;
    }

    const number = Number(value);

    return (
        Number.isSafeInteger(number) &&
        number <= 4294967295
    );
}


// ==========================================
// GESTION DES ERREURS
// ==========================================

function handleError(res, error) {

    const databaseConnectionErrors = new Set([
        "ECONNREFUSED",
        "ETIMEDOUT",
        "EHOSTUNREACH",
        "ENOTFOUND",
        "ECONNRESET",
        "PROTOCOL_CONNECTION_LOST",
        "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
        "ER_ACCESS_DENIED_ERROR",
        "ER_DBACCESS_DENIED_ERROR"
    ]);

    const databaseSchemaErrors = new Set([
        "ER_NO_SUCH_TABLE",
        "ER_BAD_FIELD_ERROR",
        "ER_BAD_DB_ERROR"
    ]);

    if (databaseConnectionErrors.has(error.code)) {
        console.error("Connexion MySQL enfant indisponible :", error.code);
        return res.status(503).json({
            code: "DATABASE_UNAVAILABLE",
            message: "La base de données est temporairement inaccessible. Réessaie dans un instant."
        });
    }

    if (databaseSchemaErrors.has(error.code)) {
        console.error("Schéma MySQL enfant à vérifier :", error.code);
        return res.status(503).json({
            code: "DATABASE_SCHEMA_NOT_READY",
            message: "La base de données n'est pas encore correctement initialisée. L'équipe technique doit vérifier sa configuration."
        });
    }

    if (error.code === "DUPLICATE") {
        return res.status(409).json({
            message: "Ce pseudonyme est deja utilise"
        });
    }

    if (error.code === "VALIDATION") {
        return res.status(400).json({
            message: "Donnees invalides"
        });
    }

    if (error.code === "NOT_FOUND") {
        return res.status(404).json({
            message: "Profil enfant introuvable"
        });
    }

    console.error(
        "Erreur enfant :",
        error.code || error.name
    );

    return res.status(500).json({
        message: "Erreur interne du serveur"
    });
}


// ==========================================
// CREATION D'UN PROFIL ENFANT
// ==========================================

async function createChild(req, res) {

    try {

        const {
            nickname,
            pin,
            schoolYear,
            avatar = "lumi",
            helperLanguage = "fr"
        } = req.body || {};

        // Identification du parent connecte
        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        const parentId = Number(req.user.id);

        // Validation du pseudonyme
        if (!isValidNickname(nickname)) {
            return res.status(400).json({
                message: "Pseudonyme invalide"
            });
        }

        // Validation du PIN
        if (!isValidPin(pin)) {
            return res.status(400).json({
                message:
                    "Le PIN doit contenir entre 4 et 8 chiffres"
            });
        }

        // Validation de l'annee scolaire
        if (![5, 6, "5", "6"].includes(schoolYear)) {
            return res.status(400).json({
                message: "Annee scolaire invalide"
            });
        }

        // Validation de l'avatar
        if (
            typeof avatar !== "string" ||
            avatar.trim().length === 0 ||
            avatar.length > 80
        ) {
            return res.status(400).json({
                message: "Avatar invalide"
            });
        }

        // Validation de la langue
        if (
            !["fr", "ar", "es", "en"].includes(
                helperLanguage
            )
        ) {
            return res.status(400).json({
                message: "Langue invalide"
            });
        }

        // Hachage du PIN
        const pinHash = await hashPassword(pin);

        // Enregistrement dans MySQL
        const child = await childModel.createChild({
            parentId,
            nickname: nickname.trim(),
            schoolYear: Number(schoolYear),
            avatar: avatar.trim(),
            helperLanguage,
            pinHash
        });

        return res.status(201).json({
            message: "Profil enfant cree avec succes",
            child
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// RECUPERATION DES ENFANTS DU PARENT
// ==========================================

async function getChildren(req, res) {

    try {

        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        const parentId = Number(req.user.id);

        const children =
            await childModel.listChildrenByParent(
                parentId
            );

        return res.status(200).json({
            children
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// CONSTRUCTION DE LA SESSION ENFANT
// ==========================================

async function buildChildSession(child) {

    // Recuperation du niveau et des statistiques
    const stats = await progressModel.getStats(
        Number(child.id),
        Number(child.parentId)
    );

    const englishLevel = stats?.englishLevel ?? null;

    // Generation du token JWT enfant
    const accessToken = generateToken({
        id: child.id,
        role: "child"
    });

    // Informations publiques uniquement
    return {
        child: {
            id: child.id,
            parentId: child.parentId,
            nickname: child.nickname,
            schoolYear: child.schoolYear,
            avatar: child.avatar,
            helperLanguage: child.helperLanguage,
            ...profileState(child, englishLevel)
        },
        accessToken
    };
}


// ==========================================
// CONNEXION DIRECTE DE L'ENFANT
// ==========================================

async function loginChild(req, res) {

    try {

        const { nickname, pin } = req.body || {};

        // Validation des identifiants
        if (
            !isValidNickname(nickname) ||
            !isValidPin(pin)
        ) {
            return res.status(400).json({
                message: "Pseudonyme ou PIN invalide"
            });
        }

        // Recherche de l'enfant
        const child =
            await childModel.findChildByNickname(
                nickname.trim()
            );

        if (!child) {
            return res.status(401).json({
                message: "Pseudonyme ou PIN incorrect"
            });
        }

        // Verification du PIN avec bcrypt
        const validPin = await verifyPassword(
            pin,
            child.pinHash
        );

        if (!validPin) {
            return res.status(401).json({
                message: "Pseudonyme ou PIN incorrect"
            });
        }

        // Construction de la session
        const session = await buildChildSession(child);

        return res.status(200).json({
            message: "Connexion enfant reussie",
            ...session
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// OUVERTURE D'UNE SESSION ENFANT PAR LE PARENT
// ==========================================

async function createChildSession(req, res) {

    try {

        // Verification du parent
        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        // Verification de l'identifiant enfant
        if (!validId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant enfant invalide"
            });
        }

        const parentId = Number(req.user.id);
        const childId = Number(req.params.id);

        // Verification que l'enfant appartient au parent
        const child =
            await childModel.findChildByIdAndParent(
                childId,
                parentId
            );

        if (!child) {
            return res.status(404).json({
                message: "Profil enfant introuvable"
            });
        }

        // Construction de la session enfant
        const session = await buildChildSession(child);

        return res.status(200).json({
            message: "Session enfant ouverte avec succes",
            ...session
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// MODIFICATION DU PROFIL ENFANT
// ==========================================

async function updateChild(req, res) {

    try {

        // Verification du parent authentifie
        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        // Verification de l'identifiant enfant
        if (!validId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant enfant invalide"
            });
        }

        const parentId = Number(req.user.id);
        const childId = Number(req.params.id);

        const body = req.body;

        // Verification du corps de la requete
        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body)
        ) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        // Liste des champs modifiables
        const allowedFields = [
            "nickname",
            "schoolYear",
            "avatar",
            "helperLanguage"
        ];

        const keys = Object.keys(body);

        if (
            keys.length === 0 ||
            keys.some(key => !allowedFields.includes(key))
        ) {
            return res.status(400).json({
                message: "Champs de modification invalides"
            });
        }

        const patch = {};

        // Modification du pseudonyme
        if (Object.hasOwn(body, "nickname")) {

            if (!isValidNickname(body.nickname)) {
                return res.status(400).json({
                    message: "Pseudonyme invalide"
                });
            }

            patch.nickname = body.nickname.trim();
        }

        // Modification de l'annee scolaire
        if (Object.hasOwn(body, "schoolYear")) {

            if (
                ![5, 6, "5", "6"].includes(body.schoolYear)
            ) {
                return res.status(400).json({
                    message: "Annee scolaire invalide"
                });
            }

            patch.schoolYear = Number(body.schoolYear);
        }

        // Modification de l'avatar
        if (Object.hasOwn(body, "avatar")) {

            if (
                typeof body.avatar !== "string" ||
                body.avatar.trim().length === 0 ||
                body.avatar.length > 80
            ) {
                return res.status(400).json({
                    message: "Avatar invalide"
                });
            }

            patch.avatar = body.avatar.trim();
        }

        // Modification de la langue d'aide
        if (Object.hasOwn(body, "helperLanguage")) {

            if (
                !["fr", "ar", "es", "en"].includes(
                    body.helperLanguage
                )
            ) {
                return res.status(400).json({
                    message: "Langue invalide"
                });
            }

            patch.helperLanguage = body.helperLanguage;
        }

        // Mise a jour du profil dans MySQL
        const child = await childModel.updateChild({
            childId,
            parentId,
            ...patch
        });

        return res.status(200).json({
            message: "Profil enfant modifie avec succes",
            child
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// REINITIALISATION DU PIN ENFANT
// ==========================================

async function resetChildPin(req, res) {

    try {

        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        if (!validId(req.params.id)) {
            return res.status(400).json({
                message: "Identifiant enfant invalide"
            });
        }

        const parentId = Number(req.user.id);
        const childId = Number(req.params.id);

        const { newPin } = req.body || {};

        // Validation du nouveau PIN
        if (!isValidPin(newPin)) {
            return res.status(400).json({
                message:
                    "Le PIN doit contenir entre 4 et 8 chiffres"
            });
        }

        // Verification de la propriete du profil
        const child =
            await childModel.findChildByIdAndParent(
                childId,
                parentId
            );

        if (!child) {
            return res.status(404).json({
                message: "Profil enfant introuvable"
            });
        }

        // Hachage du nouveau PIN
        const pinHash = await hashPassword(newPin);

        // Enregistrement dans MySQL
        await childModel.resetChildPin({
            childId,
            parentId,
            pinHash
        });

        return res.status(200).json({
            message: "Code PIN reinitialise avec succes"
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// EXPORTATION DES CONTROLEURS
// ==========================================

module.exports = {
    createChild,
    getChildren,
    loginChild,
    createChildSession,
    updateChild,
    resetChildPin
};
