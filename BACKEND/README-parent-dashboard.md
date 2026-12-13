# Tableau de bord parent
GET /api/learning/children/:id/dashboard avec JWT parent. L'ancienne route
/children/:id/progress (prefixe /api/learning) reste inchangee.
400 identifiant invalide, 401 session invalide, 403 role incorrect (middleware),
404 enfant absent ou appartenant a un autre parent, 409 catalogue incoherent.
Aucune ecriture SQL, aucun appel Groq, aucune modification de gamification.
Les lectures sont regroupees sous le verrou enfant, sans initialiser les mondes.
Avant placement : niveau et progression null, mondes verrouilles.
Apres placement : 24 objectifs rev2 actifs (20 obligatoires), 4 mondes.
Si les lignes de progression n'ont pas ete creees, le premier monde est affiche
ouvert virtuellement, sans mutation; le moteur enfant les initialise.
## Reponse
child : profil public (id, nickname, schoolYear, avatar, pet, helperLanguage,
profileCompleted).
placement : has_taken_test, level, cefr, result (score, maxScore, skillResults,
createdAt si disponible).
summary : progression en % des objectifs obligatoires maitrises, nombres de
mondes et objectifs, totalAnswers, correctAnswers, successRate (admissibles
distincts cumules pour le niveau courant), lastActivityAt (derniere tentative
adaptative, formative ou evaluative, tous niveaux). null en absence de score.
worlds : statut, maitrise, objectifs avec compteurs, canComplete.
skills : compteurs et taux de reussite ponderes par les preuves, et non
moyenne des pourcentages de maitrise; non evalue => successRate null.
strengths : objectifs ecrits maitrises avec au moins cinq preuves.
improvements : objectifs ecrits non maitrises avec erreur admissible observee.
dailyResults : sept jours calendaires selon la date/fuseau de session MySQL,
premieres tentatives admissibles distinctes par objectif (ID/enonce normalise),
sans recompter les anciens doublons ni les contenus formatifs. Jours sans preuve
=> successRate null, totalAnswers 0. Les tentatives sont relues en entier pour
la deduplication; optimisation necessaire pour un historique volumineux.
stats et rewards : lecture des compteurs actuels et des recompenses existantes;
leur attribution depend de l'integration gamification. Speaking n'est pas
evalue par QCM. Les resultats ne constituent pas une certification linguistique.
Les donnees de placement et les taux de reussite ne sont pas un score de maitrise.
Tests unitaires : node --test tests/parent-dashboard.service.test.js.
Tests HTTP JWT/ownership et SQL reels a effectuer avec donnees de test.
