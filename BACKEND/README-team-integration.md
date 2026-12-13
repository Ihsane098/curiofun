# Intégration sélective du catalogue V2 et des services IA

Sources figées : base adaptative 3fc6c24e0320afabb8f121ea280f095c0ad24b66, Lessons/Exercises d725a656235298ee20fbbd39ad9d666138b9495d, Stories/Explanations 048d28e13edaf3142dbce9ef99ad75143f972f76.
Les fichiers de la migration 006 et les services, données de secours et tests
des deux équipes sont importés sans modification de leur logique.
Aucun serveur, contrôleur, routeur, package.json, .env, frontend ou chat de la PR 11
n'est importé. Les routes centrales et l'interdiction du chat libre sont conservées.
Le contrôleur adaptatif de la PR 11 renvoie le résultat brut du service et attend
options[].label, alors que notre stockage utilise options[].text : ne pas le monter.

Le catalogue V2 doit être installé en local puis vérifié (72 actifs, 72 anciens
inactifs, 60 obligatoires, 12 facultatifs). Les anciens objectifs et leurs clés
étrangères sont conservés. Faire une sauvegarde, arrêter les écritures et appliquer
006 sur la base de test puis sur la base locale de développement après accord.
Ne pas relancer schema.sql sur la base existante. Vérifier toute progression
historique avant activation du catalogue V2.
Les nouveaux services ne sont pas encore raccordés aux routes publiques.
La prochaine étape construit les adaptateurs du moteur central, la persistance
des instantanés de contexte, le plan de difficulté, la limitation des appels et
la projection publique sans corrigé. L'éligibilité pédagogique est false par défaut.
Pas de chat libre ni de mode démo sans JWT.

Vérification effectuée : 72/72 objectifs réels acceptés par validateObjective.
Les tests Node/MySQL complets et les tests Groq réels restent à effectuer.
Depuis BACKEND, exécuter les tests des services avec node --test et les tests DB
sur curiofun_test uniquement après installation de 006.
