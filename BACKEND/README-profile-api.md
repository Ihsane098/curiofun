# Profil enfant : contrat API (migration 004 requise)

JWT enfant Bearer obligatoire. L'identité provient exclusivement du JWT.
- GET /api/learning/preferences : état des choix, niveau, has_taken_test, profile_completed (booléens), nextStep.
- PATCH /api/learning/preferences : {"avatar":"avatar-1.webp","pet":"Pip"}.
  Les deux champs sont requis. Avatars : avatar-1.webp à avatar-7.webp. Animaux : Pip, Sparky.
  403 PLACEMENT_REQUIRED avant le placement ; 400 si champs invalides ; 404 enfant absent.
  Le serveur enregistre les deux choix et profile_completed ensemble. Un même appel est idempotent.
  Les modifications ultérieures via ce endpoint sont autorisées (à confirmer avec l'équipe).
- POST /children/login et POST /children/:id/session : ajout de pet, profile_completed, nextStep à child.

nextStep = placement si niveau absent/invalide, personalization si placement terminé mais profil incomplet, learning si les deux sont terminés.
Le frontend peut garder sa sélection avatar avant le test : l'ancien endpoint parent n'est pas supprimé.
Après le test, appeler PATCH avec l'avatar sélectionné et Pip si le compagnon reste fixe, puis suivre nextStep.
Pour une session restaurée, GET permet de lire l'état actuel. Ce contrat ne réalise pas la navigation lui-même.
L'accès historique aux mondes et services n'est pas encore bloqué pour profil incomplet afin d'éviter une rupture avant coordination frontend.
Aucune donnée de test, aucun secret, aucune nouvelle migration.
Tests unitaires : node --test tests/profile.service.test.js ; intégration HTTP/MySQL à réaliser sur la base de test.
