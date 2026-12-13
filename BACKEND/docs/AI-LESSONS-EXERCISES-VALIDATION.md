# CurioFun - Validation des cours et exercices IA

Date : 13 decembre 2026.

## 1. Fonctionnalites

- Generation de cours avec Groq.
- Generation de cinq QCM par exercice.
- Trois options distinctes par question.
- Validation structurelle des contenus.
- Priorisation des objectifs faibles.
- Compatibilite avec les objectifs V2.
- Compatibilite avec difficultyPlan.
- Quatre mondes pedagogiques.
- Trois niveaux : Starter, Explorer, Adventurer.
- Quatre langues : fr, ar, es, en.
- Nouvelle tentative automatique limitee.
- Correction ciblee des questions dupliquees.
- Conservation des questions non concernees.
- Fallback compatible lorsque disponible.

## 2. Integration backend

Les services sont compatibles avec les generateurs
de cours et exercices du backend adaptatif.

Contrats :

    generateLesson(context)
    generateExercises(context, lesson, difficultyPlan)

Les contenus sont enregistres dans MySQL par les
services de stockage existants.

Les corrections ne sont pas exposees avant soumission.

## 3. Base de donnees

- MySQL : 17 tables.
- Catalogue : 72 objectifs actifs V2.
- 60 objectifs obligatoires.
- 12 objectifs facultatifs.
- 72 anciens objectifs conserves mais inactifs.
- Migrations 001 a 006.
- Base partagee hebergee sur Railway.

Les tests SQL utilisent exclusivement curiofun_test
et le compte local dedie.

## 4. Resultats de validation

| Serie | Resultat |
|---|---:|
| Tests logiques et integration | 106/106 |
| Tests MySQL reels | 15/15 |
| Verifications de bout en bout | 15/15 |
| Scenarios mondes/niveaux/langues | 48/48 |
| Total cumule | 184/184 |

Les deux dernieres series ont ete executees avec
des scripts ponctuels. Elles ne font pas partie
des suites automatisees permanentes.

Les 48 scenarios utilisent des reponses IA simulees.

Le test de bout en bout utilise une vraie base MySQL
locale et simule uniquement les reponses de Groq.

Il confirme :

- generation et stockage du cours ;
- generation et stockage des cinq QCM ;
- recuperation des contenus ;
- isolation entre enfants ;
- protection des corrections ;
- correction de quatre bonnes reponses sur cinq ;
- score de 80 % ;
- idempotence des soumissions ;
- nettoyage des donnees fictives.

## 5. Politique d'evaluation

Configuration recommandee :

    AI_ASSESSMENT_ENABLED=false

Les contenus IA restent formatifs par defaut.
Le score peut etre affiche sans attribuer une
maitrise pedagogique injustifiee.

## 6. Limites connues

La validation structurelle ne garantit pas
la justesse pedagogique des contenus.

Les essais reels avec GPT-OSS 20B ont revele :

- des options dupliquees ;
- des enonces dupliques ;
- des incompatibilites de contexte ;
- des erreurs grammaticales ;
- des traductions imprecises ;
- des questions ambiguës.

Les mecanismes de retry et de correction ciblee
reduisent certains echecs sans les eliminer.

La derniere serie de trois essais reels Adventurer
a donne deux generations structurellement valides.

L'optimisation du modele IA est reportee.

Les tests presentes ici ne constituent pas une
validation complete du frontend ni des routes HTTP.

## 7. Securite

- Aucun secret API ou MySQL dans Git.
- Validation cote serveur.
- Isolation des contenus par enfant.
- Corrections conservees cote serveur avant soumission.
- Refus des contextes invalides.

L'installation npm a signale deux vulnerabilites
moderees, a examiner collectivement.

## 8. Integration finale

Base de travail testee : e25776d.

Le test exercise-integration.service.test.js a ete
adapte au mecanisme de retry, qui autorise deux
tentatives lorsque le contenu genere est invalide.

Aucun controle de difficulte n'a ete supprime.
