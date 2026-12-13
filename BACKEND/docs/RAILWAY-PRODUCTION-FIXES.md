# Correctifs de production Railway

## Proxy Express

Railway place un proxy devant le service. Le serveur fait confiance à un seul proxy uniquement lorsque les variables d'environnement Railway sont présentes. Cela permet à express-rate-limit d'interpréter correctement X-Forwarded-For sans activer trust proxy globalement.

## Routes d'authentification

Les chemins historiques /auth et /children restent disponibles pour le frontend actuel. Des alias /api/auth et /api/children sont également montés afin que les clients qui préfixent les routes par /api ne reçoivent plus 404.

## MySQL

Le backend accepte DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD, les variables natives Railway MYSQLHOST/MYSQLPORT/MYSQLDATABASE/MYSQLUSER/MYSQLPASSWORD, et MYSQL_URL ou DB_URL. Sur Railway, les variables MYSQL* du service MySQL lié sont prioritaires sur les anciennes valeurs DB_* locales. En local, DB_* reste prioritaire.

## Contrôles

- GET /api/test vérifie uniquement que le serveur HTTP répond.
- GET /api/health exécute SELECT 1 et vérifie les tables parents, children et child_stats.
- Le contrôle ne révèle aucun secret ni identifiant de connexion.
- HTTP 503 indique que la base ou le schéma d'authentification nécessite une vérification.

Aucune migration ni modification destructive de la base n'est exécutée automatiquement.
