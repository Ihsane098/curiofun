// Importation des services
const {
    hashPassword,
    verifyPassword
} = require("../services/auth.service");

const {
    generateToken
} = require("../services/token.service");

// Importation du modele parent
const parentModel = require("../models/parent.model");


// ==========================================
// VALIDATION DES DONNEES
// ==========================================

function isValidEmail(email) {

    return (
        typeof email === "string" &&
        email.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    );
}

function isValidPassword(password) {

    return (
        typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72
    );
}

function isValidName(name) {

    return (
        typeof name === "string" &&
        name.trim().length >= 1 &&
        name.trim().length <= 80
    );
}

function validId(value) {

    const number = Number(value);

    return (
        /^[1-9]\d*$/.test(String(value)) &&
        Number.isSafeInteger(number) &&
        number <= 4294967295
    );
}


// ==========================================
// GESTION DES ERREURS
// ==========================================

function handleError(res, error) {
    const databaseConnectionErrors = new Set([
        "ECONNREFUSED", "ETIMEDOUT", "EHOSTUNREACH", "ENOTFOUND",
        "ECONNRESET", "PROTOCOL_CONNECTION_LOST",
        "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR", "ER_ACCESS_DENIED_ERROR",
        "ER_DBACCESS_DENIED_ERROR"
    ]);
    const databaseSchemaErrors = new Set([
        "ER_NO_SUCH_TABLE", "ER_BAD_FIELD_ERROR", "ER_BAD_DB_ERROR"
    ]);

    if (databaseConnectionErrors.has(error.code)) {
        console.error("Connexion MySQL indisponible :", error.code);
        return res.status(503).json({
            code: "DATABASE_UNAVAILABLE",
            message: "La base de données est temporairement inaccessible. Réessaie dans un instant."
        });
    }
    if (databaseSchemaErrors.has(error.code)) {
        console.error("Schéma MySQL à vérifier :", error.code);
        return res.status(503).json({
            code: "DATABASE_SCHEMA_NOT_READY",
            message: "La base de données n'est pas encore correctement initialisée. L'équipe technique doit vérifier sa configuration."
        });
    }

    if (error.code === "DUPLICATE") {
        return res.status(409).json({
            message: "Cette adresse email est deja utilisee"
        });
    }
    if (error.code === "VALIDATION") {
        return res.status(400).json({ message: "Donnees invalides" });
    }

    console.error("Erreur authentification :", error.code || error.name);
    return res.status(500).json({ message: "Erreur interne du serveur" });
}


// ==========================================
// INSCRIPTION PARENT
// ==========================================

async function register(req, res) {

    try {

        const { name, email, password } =
            req.body || {};

        if (!isValidName(name)) {
            return res.status(400).json({
                message: "Nom invalide"
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Adresse email invalide"
            });
        }

        if (!isValidPassword(password)) {
            return res.status(400).json({
                message: "Mot de passe invalide : 8 caracteres minimum et 72 octets maximum"
            });
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        const existingParent =
            await parentModel.findParentByEmail(
                normalizedEmail
            );

        if (existingParent) {
            return res.status(409).json({
                message: "Cette adresse email est deja utilisee"
            });
        }

        const passwordHash =
            await hashPassword(password);

        const parent = await parentModel.createParent({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash
        });

        const accessToken = generateToken({
            id: parent.id,
            role: "parent"
        });

        return res.status(201).json({
            message: "Compte parent cree avec succes",
            parent,
            accessToken
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// CONNEXION PARENT
// ==========================================

async function login(req, res) {

    try {

        const { email, password } =
            req.body || {};

        if (
            !isValidEmail(email) ||
            !isValidPassword(password)
        ) {
            return res.status(400).json({
                message: "Email ou mot de passe invalide"
            });
        }

        const parent =
            await parentModel.findParentByEmail(
                email.trim().toLowerCase()
            );

        if (!parent) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect"
            });
        }

        const validPassword = await verifyPassword(
            password,
            parent.passwordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Email ou mot de passe incorrect"
            });
        }

        const accessToken = generateToken({
            id: parent.id,
            role: "parent"
        });

        return res.status(200).json({
            message: "Connexion reussie",
            parent: {
                id: parent.id,
                name: parent.name,
                email: parent.email,
                createdAt: parent.createdAt
            },
            accessToken
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// CONSULTATION DU PROFIL PARENT
// ==========================================

async function getProfile(req, res) {

    try {

        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        const parent =
            await parentModel.findParentById(
                Number(req.user.id)
            );

        if (!parent) {
            return res.status(404).json({
                message: "Compte parent introuvable"
            });
        }

        return res.status(200).json({
            parent
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// MODIFICATION DU PROFIL PARENT
// ==========================================

async function updateProfile(req, res) {

    try {

        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        const body = req.body;

        if (
            !body ||
            typeof body !== "object" ||
            Array.isArray(body) ||
            Object.keys(body).length !== 1 ||
            !isValidName(body.name)
        ) {
            return res.status(400).json({
                message: "Nom ou champs invalides"
            });
        }

        const parent =
            await parentModel.updateParent({
                parentId: Number(req.user.id),
                name: body.name.trim()
            });

        if (!parent) {
            return res.status(404).json({
                message: "Compte parent introuvable"
            });
        }

        return res.status(200).json({
            message: "Profil parent modifie avec succes",
            parent
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// CHANGEMENT DU MOT DE PASSE
// ==========================================

async function changePassword(req, res) {

    try {

        if (!validId(req.user?.id)) {
            return res.status(401).json({
                message: "Session parent invalide"
            });
        }

        const {
            currentPassword,
            newPassword
        } = req.body || {};

        if (
            !isValidPassword(currentPassword) ||
            !isValidPassword(newPassword)
        ) {
            return res.status(400).json({
                message: "Mot de passe invalide"
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: "Choisissez un mot de passe different"
            });
        }

        const parentId = Number(req.user.id);

        const parent =
            await parentModel.findParentCredentialsById(
                parentId
            );

        if (!parent) {
            return res.status(404).json({
                message: "Compte parent introuvable"
            });
        }

        // Verification de l'ancien mot de passe
        const validPassword = await verifyPassword(
            currentPassword,
            parent.passwordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Mot de passe actuel incorrect"
            });
        }

        // Hachage du nouveau mot de passe
        const passwordHash =
            await hashPassword(newPassword);

        // Enregistrement dans MySQL
        const updated =
            await parentModel.updateParentPassword({
                parentId,
                oldPasswordHash: parent.passwordHash,
                passwordHash
            });

        if (!updated) {
            return res.status(409).json({
                message: "Le compte a ete modifie. Reessayez."
            });
        }

        return res.status(200).json({
            message: "Mot de passe modifie avec succes"
        });

    } catch (error) {

        return handleError(res, error);
    }
}


// ==========================================
// EXPORTATION DES CONTROLEURS
// ==========================================

module.exports = {
    register,
    login,
    getProfile,
    updateProfile,
    changePassword
};