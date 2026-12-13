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
const database = require("./config/db");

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

// Verification technique de la connexion MySQL (distincte du simple test HTTP).
app.get("/api/health", async (req, res) => {
    try {
        const connected = await database.testConnection();
        if (!connected) throw new Error("MYSQL_PING_FAILED");

        const schema = await database.testAuthSchema();
        if (!schema.ok) {
            console.error(
                "[health] Tables d'authentification manquantes :",
                schema.missing.join(", ")
            );

            return res.status(503).json({
                status: "degraded",
                services: {
                    api: "ok",
                    database: "ok",
                    authSchema: "incomplete"
                },
                missingTables: schema.missing
            });
        }

        return res.status(200).json({
            status: "ok",
            services: {
                api: "ok",
                database: "ok",
                authSchema: "ok"
            }
        });
    } catch (error) {
        // Ne jamais exposer l'hôte, l'utilisateur ou les identifiants MySQL.
        console.error(
            "[health] Vérification MySQL indisponible :",
            error.code || error.name
        );

        return res.status(503).json({
            status: "degraded",
            services: { api: "ok", database: "unavailable" }
        });
    }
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
