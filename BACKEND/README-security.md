# Securite du prototype CurioFun
## Configuration
Garder BACKEND/.env local. JWT_SECRET aleatoire, au moins 32 octets.
Generer localement : node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
Changer le secret invalide tous les anciens JWT.
CORS_ALLOWED_ORIGINS : origines exactes separees par virgules, sans chemin
ni slash final. Ex. http://localhost:5503 ou https://bourazzanada-prog.github.io
si c'est toujours l'origine du frontend. En production seules les origines
HTTPS sont autorisees; sans liste, les origines web sont refusees.
Postman sans Origin reste soumis aux JWT. CORS n'est pas une authentification.
Ne pas exposer MySQL sur Internet. Configurer TLS et proxy de confiance
precisement au deploiement; aucun proxy de confiance active par defaut.
## Protections
JWT HS256 avec issuer/audience, iat/exp et identifiants stricts.
Cache-Control no-store, nosniff, X-Frame-Options, CSP API, Referrer-Policy,
HSTS uniquement si HTTPS reconnu. JSON limite a 20 Ko, erreurs JSON generiques.
Quotas locaux au processus : global 240/min/IP, lectures protegees 120/min
par role+ID, soumissions et mutations pedagogiques 30/min, creation/modification
profil 30/h par parent, reset PIN 5/h, session enfant 30/min.
Les limites IA et login restent en place; les quotas ne sont pas distribues.
Le chat historique reste non monte; POST /api/chat renvoie 410.
Rapport de placement filtre et borne; erreur IA => 502 et nouvelle tentative
possible, pas de niveau invente. La validation ne garantit pas l'exactitude.
## Tests
npm test : liste explicite des tests unitaires, sans MySQL ni Groq reel.
npm run test:db : integration uniquement avec DB_NAME=curiofun_test et
DB_USER=curiofun_test_app, mot de passe de test local. Pas de base principale.
Verifier Node, MySQL, Postman et npm audit avant livraison.
## Limites
Pas de modification du traitement oral. La confidentialite orale reste
a valider par son responsable. Les anciens JWT restent valides jusqu'a
expiration apres changement de mot de passe/PIN (revocation individuelle
a discuter avec la responsable SQL). Les quotas/caches sont en memoire.
Les historiques SQL complets restent a optimiser pour de gros volumes.
Aucune migration, aucun test d'intrusion ni audit de dependances effectue
dans ce lot. Verifier le contenu enfant et les acces avant usage reel.
