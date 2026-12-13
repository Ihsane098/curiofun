
require("dotenv").config();

const jwt = require("jsonwebtoken");

const {validateJwtSecret,validSubject,validateTokenClaims}=require("../config/security");
const JWT_SECRET=validateJwtSecret(process.env.JWT_SECRET);

// Generer un token
function generateToken(user) {
  if (!user || !validSubject(user.id) || !["parent", "child"].includes(user.role)) {
    throw new Error("Utilisateur invalide");
  }

  return jwt.sign(
    {
      role: user.role
    },
    JWT_SECRET,
    {
      subject: String(user.id),
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
      issuer: "curiofun",
      audience: "curiofun-api"
    }
  );
}

// Verifier un token
function verifyToken(token) {
  const decoded=jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "curiofun",
    audience: "curiofun-api"
  });
  if(!validateTokenClaims(decoded))throw Error("Identite invalide");
  return decoded;
}

module.exports = {
  generateToken,
  verifyToken
};
