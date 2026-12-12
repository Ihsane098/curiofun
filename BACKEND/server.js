const express = require("express");
const cors = require("cors");
const {corsOptions}=require("./config/security");
const {securityHeaders}=require("./middleware/security.middleware");
const {notFound,errorHandler}=require("./middleware/error.middleware");
const {apiLimiter}=require("./middleware/rate-limit.middleware");

// Chargement des variables d'environnement
require("dotenv").config();

// Importation des routes
const authRoutes = require("./routes/auth.routes");
const childrenRoutes = require("./routes/children.routes");
const levelTestRoutes = require("./routes/level-test.routes");
const learningRoutes = require("./routes/learning.routes");
const lumiRoutes = require("./routes/lumi.routes");
const worldRoutes = require("./routes/world.routes");

// Initialisation du serveur
const app = express();
const PORT = process.env.PORT || 3000;

// Configuration des middlewares
app.disable("x-powered-by");
app.use(securityHeaders);
app.use(cors(corsOptions()));
app.use(apiLimiter);
app.use(express.json({ limit: "20kb" }));

// Route de verification du serveur
app.get("/api/test", (req, res) => {
    res.json({
        message: "Le backend de CurioFun fonctionne !"
    });
});

// Routes d'authentification des parents
app.use("/auth", authRoutes);

// Routes de gestion des profils enfants
app.use("/children", childrenRoutes);

// Routes du test de niveau intelligent
app.use("/api/level-test", levelTestRoutes);

// Catalogue et consultation de la progression
app.use("/api/learning", learningRoutes);
app.use("/api/worlds", worldRoutes);

// Histoires et pratique orale guidee (pas de chat libre).
app.use("/api/lumi", lumiRoutes);
app.post("/api/chat", (req,res) => res.status(410).json({message:"Utiliser /api/lumi/practice"}));

// Les anciennes routes de chat restent non montees.
app.use(notFound);
app.use(errorHandler);

// Demarrage du serveur
app.listen(PORT, () => {
    console.log(
        `Serveur CurioFun demarre sur http://localhost:${PORT}`
    );
});
