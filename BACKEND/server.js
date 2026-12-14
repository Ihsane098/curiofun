const express = require("express");
const cors = require("cors");
const { corsOptions } = require("./config/security");
const { securityHeaders } = require("./middleware/security.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");
const { apiLimiter } = require("./middleware/rate-limit.middleware");

// Chargement des variables d'environnement avant la configuration Railway.
require("dotenv").config();

// Importation des routes
const authRoutes = require("./routes/auth.routes");
const childrenRoutes = require("./routes/children.routes");
const levelTestRoutes = require("./routes/level-test.routes");
const learningRoutes = require("./routes/learning.routes");
const lumiRoutes = require("./routes/lumi.routes");
const worldRoutes = require("./routes/world.routes");
const gamesRoutes = require("./routes/games.routes");
const database = require("./config/db");

// Initialisation du serveur
const app = express();
const PORT = process.env.PORT || 3000;

// Railway termine TLS et transmet l'adresse client via X-Forwarded-For.
// Ne faire confiance qu'au proxy directement devant l'application.
const isRailway = Boolean(
    process.env.RAILWAY_ENVIRONMENT_NAME ||
    process.env.RAILWAY_PROJECT_ID
);
app.set("trust proxy", isRailway ? 1 : false);

// Configuration des middlewares
app.disable("x-powered-by");
app.use(securityHeaders);
app.use(cors(corsOptions()));
app.use(apiLimiter);
app.use(express.json({ limit: "20kb" }));

// Racine et vérification HTTP (sans exposer de configuration).
app.get("/", (req, res) => {
    res.status(200).json({
        name: "CurioFun API",
        status: "online",
        health: "/api/health"
    });
});

app.get("/api/test", (req, res) => {
    res.json({
        message: "Le backend de CurioFun fonctionne !"
    });
});

// Contrôle technique non authentifié : API, MySQL et tables nécessaires à
// la connexion parent/enfant. Aucun secret ni détail de connexion n'est exposé.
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
        console.error(
            "[health] Vérification MySQL indisponible :",
            error.code || error.name
        );
        return res.status(503).json({
            status: "degraded",
            services: {
                api: "ok",
                database: "unavailable"
            }
        });
    }
});

// Routes historiques utilisées par le frontend actuel.
app.use("/auth", authRoutes);
app.use("/children", childrenRoutes);

// Alias /api pour les clients et scripts qui appellent les routes versionnées.
app.use("/api/auth", authRoutes);
app.use("/api/children", childrenRoutes);

// Autres routes applicatives.
app.use("/api/level-test", levelTestRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/worlds", worldRoutes);
app.use("/api/games", gamesRoutes);
app.use("/api/lumi", lumiRoutes);

// Le chat libre n'est pas proposé aux enfants : utiliser la pratique guidée.
app.post("/api/chat", (req, res) =>
    res.status(410).json({ message: "Utiliser /api/lumi/practice" })
);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`Serveur CurioFun demarre sur le port ${PORT}`);
});
