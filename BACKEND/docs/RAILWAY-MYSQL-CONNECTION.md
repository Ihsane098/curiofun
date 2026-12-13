# Connexion backend–MySQL sur Railway

## Variables reconnues

Le backend accepte les deux conventions suivantes :

| Usage | Variables personnalisées | Variables natives Railway |
|---|---|---|
| Hôte | `DB_HOST` | `MYSQLHOST` |
| Port | `DB_PORT` | `MYSQLPORT` |
| Base | `DB_NAME` | `MYSQLDATABASE` |
| Utilisateur | `DB_USER` | `MYSQLUSER` |
| Mot de passe | `DB_PASSWORD` | `MYSQLPASSWORD` |

Sur Railway, les variables natives `MYSQL*` et `MYSQL_URL` de la base liée sont prioritaires, même si d'anciennes variables locales `DB_*` subsistent. En développement local, les variables personnalisées `DB_*` restent prioritaires. Le backend accepte aussi `DB_URL` comme solution de repli.

Sur Railway, le service backend et le service MySQL doivent appartenir au même projet et au même environnement si l'on utilise les variables privées natives. Il faut vérifier que les références de variables du service backend pointent bien vers le service MySQL attendu.

Aucun identifiant ne doit être copié dans GitHub, dans le code ou dans une capture d'écran.

## Vérifier le backend et MySQL séparément

- `GET /api/test` vérifie seulement que le serveur HTTP Express répond.
- `GET /api/health` exécute une requête MySQL `SELECT 1` et répond :
  - HTTP 200 avec `database: "ok"` si la connexion MySQL fonctionne ;
  - HTTP 503 avec `database: "unavailable"` si elle échoue.

Le contrôle de santé ne vérifie pas l'ensemble des tables ni des migrations. Si `/api/health` répond 200 mais qu'une authentification échoue encore, examiner les logs Railway autour de la requête et vérifier le schéma, le profil enfant et ses statistiques.

## Si la connexion échoue

1. Vérifier les noms des variables, sans afficher leurs valeurs secrètes.
2. Vérifier les références `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER` et `MYSQLPASSWORD` vers le service MySQL.
3. Vérifier que les changements de variables ont été déployés sur le service backend.
4. Consulter les logs du backend et rechercher le code d'erreur MySQL. Ne jamais publier le mot de passe, le PIN ou les tokens.
5. Ne pas réinitialiser le mot de passe MySQL, supprimer une base ou appliquer une migration pour résoudre une simple erreur de connexion sans diagnostic et sauvegarde.

## Références officielles

- Railway MySQL : https://docs.railway.com/databases/mysql
- Variables Railway : https://docs.railway.com/variables
