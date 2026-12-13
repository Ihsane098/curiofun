const pool = require("../config/db");

const {
    id,
    str,
    fail,
    bcryptHash
} = require("./helpers");

// Normalisation de l'adresse email
function normalizeEmail(email) {

    email = str(email, "email", 254).toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        fail("VALIDATION", "Email invalide");
    }

    return email;
}

// Recherche du parent par email
async function findParentByEmail(email) {

    const [rows] = await pool.execute(
        `SELECT id, name, email,
                password_hash AS passwordHash,
                created_at AS createdAt
         FROM parents
         WHERE email = ?`,
        [normalizeEmail(email)]
    );

    return rows[0] || null;
}

// Recherche du profil public
async function findParentById(parentId) {

    const [rows] = await pool.execute(
        `SELECT id, name, email,
                created_at AS createdAt
         FROM parents
         WHERE id = ?`,
        [id(parentId, "parentId")]
    );

    return rows[0] || null;
}

// Recherche interne avec mot de passe hache
async function findParentCredentialsById(parentId) {

    const [rows] = await pool.execute(
        `SELECT id, password_hash AS passwordHash
         FROM parents
         WHERE id = ?`,
        [id(parentId, "parentId")]
    );

    return rows[0] || null;
}

// Creation d'un compte parent
async function createParent({
    name,
    email,
    passwordHash
}) {

    name = str(name, "name", 80);
    email = normalizeEmail(email);
    passwordHash = str(
        passwordHash,
        "passwordHash",
        255
    );

    try {

        const [result] = await pool.execute(
            `INSERT INTO parents
             (name, email, password_hash)
             VALUES (?, ?, ?)`,
            [name, email, passwordHash]
        );

        return findParentById(result.insertId);

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            fail("DUPLICATE", "Email deja utilise");
        }

        throw error;
    }
}

// Modification du nom du parent
async function updateParent({ parentId, name }) {

    parentId = id(parentId, "parentId");
    name = str(name, "name", 80);

    await pool.execute(
        `UPDATE parents
         SET name = ?
         WHERE id = ?`,
        [name, parentId]
    );

    return findParentById(parentId);
}

// Modification du mot de passe
async function updateParentPassword({
    parentId,
    oldPasswordHash,
    passwordHash
}) {

    parentId = id(parentId, "parentId");

    passwordHash = bcryptHash(
        passwordHash,
        "passwordHash"
    );

    const [result] = await pool.execute(
        `UPDATE parents
         SET password_hash = ?
         WHERE id = ?
         AND BINARY password_hash = ?`,
        [passwordHash, parentId, oldPasswordHash]
    );

    return result.affectedRows === 1;
}

module.exports = {
    findParentByEmail,
    findParentById,
    findParentCredentialsById,
    createParent,
    updateParent,
    updateParentPassword
};