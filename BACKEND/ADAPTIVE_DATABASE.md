# CurioFun — contrat SQL adaptatif 004–005

Base de départ : `origin/feature/auth-completion`, migrations 001–003. MySQL 8.0.16+ pour le schéma SQL / InnoDB. MySQL 8.0.19+ recommandé au minimum pour le backend intégré. Aucune suppression des tables ou lignes métier ; sauvegarde et arrêt des écritures nécessaires (DDL avec commits implicites). Les migrations sont réexécutables après interruption, sans réinitialiser les progrès. Ne pas les appliquer sur une autre branche ou directement en production. Les scripts SQL ne sont pas des modèles/API Node.js.

## Schéma relationnel

```mermaid
erDiagram
 parents ||--o{ children : owns
 children ||--o| child_stats : has
 children ||--o| level_test_results : takes
 worlds ||--o{ activities : catalog
 worlds ||--o{ world_objectives : defines
 children ||--o{ child_world_progress : advances
 worlds ||--o{ child_world_progress : tracks
 children ||--o{ child_objective_progress : learns
 world_objectives ||--o{ child_objective_progress : tracks
 children ||--o{ generated_contents : owns
 worlds ||--o{ generated_contents : contains
 generated_contents ||--o{ generated_questions : contains
 world_objectives ||--o{ generated_questions : evaluates
 generated_contents o|--o{ generated_contents : parent
 children ||--o{ question_attempts : answers
 generated_questions ||--o{ question_attempts : receives
 children ||--o{ progress : legacy
 children ||--o{ attempts : legacy
 activities ||--o{ progress : legacy
 activities ||--o{ attempts : legacy
 children ||--o{ child_rewards : earns
 rewards ||--o{ child_rewards : rewards
 children ||--o{ daily_presence : attends
```

## Contrat des champs
Les six nouvelles tables et leurs types définitifs sont définis dans `005_adaptive_learning.sql`. IDs enfant = INT UNSIGNED, monde/objectif = VARCHAR(64), contenus/questions/tentatives = INT UNSIGNED auto-incrémenté. Les clés de tentative et IDs de choix sont VARCHAR(64) ASCII, sensibles à la casse. Les trois champs supplémentaires de generated_questions (`child_id`, `world_id`, `english_level`) sont obligatoires et permettent aux FK composites de refuser une question liée à un contenu ou objectif hors périmètre. Une tentative ne peut référencer une question d’un autre enfant. Le parent d’un contenu doit appartenir au même enfant, monde et niveau ; le backend vérifie qu’il s’agit d’un cours et empêche les cycles. `difficulty` = easy/medium/hard ; `sort_order` commence à 1. `options` = [{"id":"a","text":"Apple"},...]. `content` = objet JSON sans corrections ni transcriptions ; `source` = ai/fallback. Le backend valide les identifiants de choix, la présence d’une seule bonne réponse et les objets JSON avant insertion.

Champs ajoutés : `children.pet` ENUM('Pip','Sparky') NULL (aucun choix inventé) ; `children.profile_completed` BOOLEAN NOT NULL DEFAULT FALSE ; `level_test_results.skill_results` JSON NULL (historique non détaillé = NULL). Format proposé : {"Vocabulary":{"correct":4,"total":5},"Grammar":{"correct":3,"total":5},"Reading":{"correct":2,"total":5}}. Un résultat initial reste unique par enfant. `child_stats.english_level` reste VARCHAR(40) pour compatibilité ; nouveaux contenus/objectifs utilisent Starter/Explorer/Adventurer. Les autres statistiques ne changent pas.

## Catalogue et décisions à valider
Les quatre IDs demandés sont actifs et ordonnés 1–4. Les anciens mondes et les six anciennes activités de démonstration sont désactivés, conservés dans l'historique. Les nouvelles activités sont quatre références par monde : suffixes `-vocabulary`, `-grammar`, `-reading`, `-speaking` ; nombre de questions variable (NULL). Elles ne sont pas des séances générées. Le seed et la migration 005 proposent 72 objectifs (4 mondes × 3 niveaux × 6 objectifs), dont 5 obligatoires + Speaking facultatif par combinaison. Ce catalogue est provisoire : valider les intitulés, catégories, difficulté et objectifs avec l’équipe avant déploiement. Ne pas changer un objectif déjà utilisé pour évaluer des enfants : créer un nouvel ID et désactiver l’ancien si nécessaire. Les objectifs existants ne sont pas écrasés lors d’une réexécution. Le service `mastery.service.js`, utilisé par `submission.model.js`, calcule la maîtrise à partir d'au moins 4 bonnes réponses parmi les 5 dernières questions distinctes et admissibles. Les premières tentatives sont prises en compte sans compter les répétitions. Speaking est exclu de cette évaluation écrite. Les exercices et histoires restent actuellement formatifs (`assessmentEligible=false`), en attendant la validation de la politique d'évaluation par l'équipe backend.

## Contrat backend (à implémenter par Doha)
1. Initialiser les quatre lignes de `child_world_progress` pour chaque NOUVEL enfant dans la transaction de création du profil (ou initialisation idempotente avant lecture). La migration initialise seulement les enfants déjà présents, monde 1 unlocked, autres locked, sans écraser l'état. Pas de trigger. `worlds.active` = catalogue disponible, pas accès individuel.
2. Le backend choisit les objectifs actifs du niveau courant ; profil dynamique basé sur child_objective_progress et question_attempts. Conserver le résultat initial. Les règles de changement de niveau, traitement des objectifs antérieurs et maintien des mondes déjà débloqués doivent être validées collectivement. Si aucun objectif obligatoire actif, ne pas débloquer automatiquement. Calculer la fraction exacte (5*maîtrisés >= 4*total), ne pas comparer le pourcentage arrondi. Débloquer uniquement le monde suivant. Aucun calcul pédagogique dans SQL.
3. Lors d’une soumission : authentifier, vérifier le propriétaire du contenu et le statut du monde ; verrouiller la ligne enfant (`SELECT ... FOR UPDATE`) avec la même convention que les modèles existants ; valider la réponse et chercher la clé `(child_id,question_id,attempt_key)` ; une répétition identique renvoie le résultat existant, une répétition avec réponse différente = conflit. Une clé peut couvrir plusieurs questions d'une soumission. Insérer les tentatives, actualiser les compteurs et la maîtrise, calculer les objectifs obligatoires, mettre à jour le monde et le suivant, `child_stats`/version, récompenses si besoin. Un seul COMMIT, ROLLBACK à toute erreur. Aucun appel Groq pendant la transaction. Ne pas compter deux fois les mêmes événements.
4. `activities`, `progress`, `attempts` restent pour l’ancien catalogue et les éventuelles activités fixes. Pour les questions adaptatives, `question_attempts` = source de vérité ; `child_objective_progress` et `child_world_progress` = agrégats. Ne pas écrire une seconde tentative dans `attempts` pour la même réponse ni doubler XP. Les anciens résultats de placement restent dans `level_test_results` ; `skill_results` n'est pas une nouvelle tentative.
5. API : ne jamais renvoyer correct_option_id/explanation avant soumission ; projection explicite (pas SELECT * dans les DTO publics). Le frontend ne fournit jamais is_correct ni un score de confiance. Ne pas stocker de transcription vocale/audio, y compris dans les JSON. Limiter les données envoyées à Groq et utiliser des comptes fictifs pour les tests. Les FK ne remplacent pas les vérifications JWT/autorisation.
6. L’utilisateur MySQL applicatif existant (SELECT, INSERT, UPDATE sur curiofun.*) suffit aux nouvelles tables, sans droits DDL ni DELETE. Le compte de test reste limité à curiofun_test.*.

## Installation
Ancienne base : sauvegarder ; appliquer 003 si absente, puis 004, 005, 006 et seed.sql. Ne pas relancer schema.sql comme substitut à une migration. Nouvelle base : schema.sql puis 001 à 006 puis seed.sql ; `prepare-test-sql.js` génère le même ordre pour curiofun_test. Exécuter le script via mysql CLI (DELIMITER de la migration 002 supporté), arrêter à la première erreur, sans --force. Les tests existants changent la référence forest devenue inactive vers prairie-soleil-vocabulary ; le nouveau fichier `tests/adaptive.test.js` teste les contraintes avec rollback. Les tests Node.js nécessitent un vrai MySQL ; non exécutés dans l’environnement de préparation.

## Catalogue pédagogique V2 (006) — proposition à valider

- Appliquer 006 après 005. Le seed contient également le catalogue V2 pour les installations directes schema + seed ; le rejeu ne crée pas de doublons.
- Les 72 identifiants historiques sont conservés mais désactivés ; les 72 nouveaux objectifs portent le suffixe -rev2 (60 obligatoires, 12 facultatifs).
- Les quatre thèmes sont animaux/nature, couleurs/météo, expressions orales/émotions et vocabulaire/révision.
- Le backend doit filtrer active=1, le monde et le niveau ; les résultats associés aux anciens identifiants restent historiques et ne doivent pas être reportés automatiquement aux nouveaux objectifs.
- Le recalcul de la maîtrise, le traitement des contenus déjà générés, la politique relative aux mondes précédemment débloqués et les fallbacks IA doivent être coordonnés avec Doha avant une migration partagée.
- Les tests adaptatifs ciblent désormais le catalogue V2 ; installer 006 sur la base de test avant de les lancer.
