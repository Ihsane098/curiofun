
const { verifyToken } = require("../services/token.service");
const {validateTokenClaims}=require("../config/security");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  // Verifier la presence du token
  if (typeof authHeader !== "string" || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authHeader) || authHeader.length > 4096) {
    return res.status(401).json({
      message: "Authentification requise"
    });
  }

  // Recuperer le token
  const token = authHeader.split(" ")[1];

  try {
    // Verifier le token
    const decoded = verifyToken(token);

    // Verifier les informations de l'utilisateur
    if (!validateTokenClaims(decoded)) {
      return res.status(401).json({
        message: "Identite invalide"
      });
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role
    };

    // Continuer vers le controleur
    next();

  } catch (error) {
    return res.status(401).json({
      message: "Token invalide ou expire"
    });
  }
}

module.exports = authenticate;
