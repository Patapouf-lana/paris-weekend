# Paris à deux — Rayan & Lana

Carnet de voyage installable, pensé pour Safari sur iPhone. Le séjour proposé est du vendredi 8 au dimanche 10 janvier 2027 : deux nuits, avec une arrivée du vendredi laissée souple. Le programme, l’hôtel et le budget restent modifiables.

## Publication sur GitHub Pages

Le code source se trouve dans `app/` ; les dépendances `node_modules` ne sont pas ajoutées au dépôt. Une mise à jour envoyée sur `main` est automatiquement construite par GitHub Actions et publiée sur Pages. Dans **Settings → Pages**, la source de publication doit être **GitHub Actions**.

## Activer le carnet partagé entre les deux iPhone

Le stockage local garde une copie hors ligne. Pour synchroniser les modifications de Rayan et Lana, l’application utilise Supabase avec une connexion par lien e-mail et un code d’invitation privé.

1. Crée un projet gratuit dans [Supabase](https://supabase.com/dashboard).
2. Dans **SQL Editor**, colle le contenu de `app/supabase/schema.sql` et lance-le.
3. Dans les réglages API du projet, copie **Project URL** et la **Publishable key**.
4. Dans le dépôt GitHub, ouvre **Settings → Secrets and variables → Actions → Variables**. Ajoute les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` avec les valeurs du projet.
5. Dans Supabase, ouvre **Authentication → URL Configuration**. Mets `https://patapouf-lana.github.io/paris-weekend/` comme **Site URL** et ajoute cette adresse aux URL de redirection autorisées.
6. Dans le dépôt GitHub, ouvre **Settings → Pages** et sélectionne **GitHub Actions** comme source.
7. Après la publication automatique, dans **Plus → Réglages & sauvegarde**, connecte-toi par e-mail, crée le carnet, puis donne une seule fois le code d’invitation à Lana. Elle se connecte avec son e-mail et rejoint ce code.

La clé utilisée dans l’application est une clé publique prévue pour le navigateur. Les règles de sécurité dans `app/supabase/schema.sql` limitent l’accès aux deux personnes membres du carnet ; ne remplace jamais cette clé par une clé secrète Supabase.

## Ce que contient l’application

- Programme de trois jours, dates modifiables et étapes déplaçables ou supprimables.
- Carte OpenStreetMap interactive et itinéraires ouverts dans Google Maps.
- Entrées jeunes calculées avec les âges de Rayan et Lana ; justificatifs signalés dans les fiches.
- Budget modifiable, hôtel estimé autour de 60 € par nuit et dépenses réellement saisies.
- Thème sombre avec contrastes renforcés, images d’ambiance et mode hors ligne pour les données déjà chargées.

Les prix et conditions renvoient à leurs sources officielles et peuvent changer. Le tarif hôtelier de 60 € est une cible modifiable, pas une réservation ni une disponibilité garantie. Pour MEININGER, l’estimation ajoute la taxe affichée actuellement pour deux personnes ; le tarif exact de janvier est à vérifier avant de réserver.

## iPhone

Ouvre le site dans Safari, touche **Partager**, puis **Sur l’écran d’accueil**. Une fois le carnet partagé configuré, les deux appareils verront les changements avec le même compte de voyage.
