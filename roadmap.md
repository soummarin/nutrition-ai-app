# Finalisation NutriMind AI

## Fait et vérifié
- [x] Actions du site réparées (enregistrement, profil, eau, poids, recettes…).
- [x] Enregistrement des repas réparé (champs manquants ajoutés).
- [x] IA reconnectée sur Gemini 3.8 Flash : analyse photo et coach vérifiés dans le navigateur.
- [x] Recherche d'aliments réparée (nouvelle adresse Open Food Facts).
- [x] Langues et déconnexion corrigées (plus d'avertissement au chargement, données locales effacées à la déconnexion).
- [x] App téléphone : écran du jour + ajout manuel d'un repas, aux couleurs NutriMind (données sur l'appareil).
- [x] App téléphone reliée au compte du site : connexion / création de compte, repas et objectifs du jour synchronisés, analyse photo, coach, déconnexion, suppression de compte, page confidentialité (vérifié dans l'aperçu).

- [x] App téléphone : jours précédents, suppression d'un repas, réglage des objectifs (vérifié dans la version web de l'app).
- [x] Pages publiques de confidentialité et de suppression de compte.
- [x] Vérifié dans le navigateur, avec une base et une IA de test : onboarding, recettes, plans, eau, poids, exports PDF/CSV, suppression de compte.
- [x] Thème sombre par défaut ; le choix clair est conservé.
- [x] Règles d'accès du journal des corrections : migration écrite et testée sur une base de test.

## À faire
- [ ] Mettre `GEMINI_API_KEY` et `SUPABASE_SERVICE_ROLE_KEY` chez l'hébergeur, puis vérifier l'IA avec la vraie clé.
- [ ] Appliquer `supabase/migrations/20261226000000_feedback_policies.sql` à la base en ligne, puis publier le site.
- [ ] Essai sur un vrai téléphone : appareil photo, scan, clavier du coach.
- [ ] Mesurer l'analyse photo : ajouter de vraies photos dans `eval/meals/` et lancer `npm run eval`.
- [ ] Paiements réels : hors périmètre choisi ; le palier Free/Pro/Illimité reste modifiable librement dans Réglages.
