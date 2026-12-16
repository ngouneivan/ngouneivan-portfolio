# Configuration via Supabase SQL Editor

Ces scripts configurent le schéma de données et les règles d’accès du portfolio.
Ils ne créent pas le projet Supabase lui-même et ne remplacent pas le déploiement
de la fonction d’envoi de courriels.

## 1. Créer le schéma

1. Ouvre le projet Supabase concerné et vérifie que c’est bien le bon projet.
2. Va dans **SQL Editor**, crée une nouvelle requête.
3. Copie tout le contenu de `01_setup_portfolio.sql`, puis exécute-le.
4. Vérifie que le résultat liste les six tables, dont `it_news` et `portfolio_page_views`, ainsi que le bucket `portfolio-media`.

Le script est réexécutable : il ne supprime ni ne vide de table ou de bucket. Il
crée les tables du portfolio, applique les politiques RLS, configure les
fonctions de base de données et prépare le bucket public destiné aux images.
Si les tables `portfolio_*` existent déjà avec une structure personnalisée,
vérifie-les avant de lancer le script : `CREATE TABLE IF NOT EXISTS` ne migre pas
automatiquement une structure différente.

Après l’ajout de la veille IT, réexécute `01_setup_portfolio.sql` pour créer la
table `it_news`. Le script est idempotent et conserve les données importées.
Après l’ajout de la page `actualites.html`, réexécute également ce script pour
autoriser son comptage dans les statistiques.

## 2. Créer ton accès administrateur

1. Dans **Authentication > Users**, crée/invite ton compte propriétaire.
2. Désactive **Allow new users to sign up** / **Autoriser les nouvelles inscriptions** dans les réglages Auth.
3. Ouvre `02_grant_admin.sql`, remplace `REMPLACER_PAR_TON_EMAIL` par
   l’adresse de ce compte, puis exécute le script dans le SQL Editor.
4. Le résultat final doit afficher ton adresse dans `portfolio_admins`.

N’insère pas directement de lignes dans `auth.users` : crée l’utilisateur avec
les outils Auth du tableau de bord.

Le SQL Editor ne peut pas désactiver les inscriptions Auth : cette option est
une configuration du service Supabase Auth, pas de PostgreSQL. Dans le tableau
de bord, ouvre **Authentication > Sign In / Providers** (ou **Authentication >
Settings**, selon la version), puis désactive **Allow new users to sign up**.
Cela empêche la création publique de comptes; ton compte admin existant reste
utilisable. Cela ne désactive pas la lecture publique du contenu publié du site.

## Ce que le SQL Editor ne peut pas faire

- La configuration `assets/js/portfolio-config.js` doit recevoir l’URL du projet
  et sa clé publishable/anon. Cette clé est destinée au navigateur; n’y mets
  jamais le mot de passe de base ou la clé `service_role`.
- Les URL de redirection Auth et les inscriptions publiques se configurent dans
  **Authentication**. Il n’existe pas de commande SQL Editor fiable pour régler
  le paramètre d’inscription du service Auth.
- Le SQL ne déploie pas `send-contact` et ne peut pas définir ses secrets.
  Configure `SITE_ORIGIN` et `RATE_LIMIT_SALT` (au moins 32 caractères
  aléatoires) dans les secrets Edge Functions Supabase. Supabase fournit au
  runtime la configuration de projet nécessaire à `SUPABASE_URL` et
  `SUPABASE_SERVICE_ROLE_KEY`. La fonction range les messages dans la boîte
  privée Supabase; elle n’envoie pas de notification email.

## Activer le carrousel Actualités IT

La table `it_news` est créée par `01_setup_portfolio.sql`. Le collecteur ne
parcourt pas arbitrairement le web : il lit les flux RSS officiels du CERT-FR,
de CISA et des avis de sécurité Ubuntu, garde les actualités de moins de 30
jours et demande au modèle `gemini-3.5-flash-lite` un résumé français court.
Seuls le titre, le résumé généré, la date et le lien source sont publiés; le
contenu complet des articles n’est pas recopié. L’import se lance chaque jour
par GitHub Actions et peut aussi être déclenché manuellement depuis l’onglet
**Actions**.

1. Réexécuter `01_setup_portfolio.sql` pour ajouter `it_news` au projet existant.
2. Depuis la racine du dépôt, après installation de Supabase CLI et connexion
   (`supabase login`), déployer la fonction avec le project ref :
   `supabase functions deploy sync-it-news --project-ref TON_PROJECT_REF`.
3. Dans les secrets Edge Functions Supabase, ajouter `GEMINI_API_KEY` et
   `IT_NEWS_SYNC_SECRET`. Le secret de synchronisation doit faire au moins 32
   caractères aléatoires; le même secret est utilisé dans GitHub Actions.
4. Dans GitHub, ouvre **Settings > Secrets and variables > Actions > New
   repository secret** et ajoute `SUPABASE_PROJECT_REF` et
   `IT_NEWS_SYNC_SECRET`.
5. Lance une fois le workflow **Synchroniser la veille Actualités IT** depuis
   **Actions**. Vérifie la réponse et les lignes créées dans `public.it_news`.

Le compte Google AI Studio doit autoriser l’API Gemini. Le modèle Flash-Lite est
choisi pour limiter le coût et sa documentation indique un niveau gratuit, mais
les quotas et tarifs peuvent évoluer; vérifie-les dans Google AI Studio. Seules
les métadonnées publiques des flux sont envoyées au modèle. Ne stocke pas la clé
Gemini dans le frontend ou dans un fichier versionné.

Ne mets aucune clé serveur dans un fichier frontend, dans un fichier versionné
ou dans une conversation. Les contenus importés restent dans Supabase; le script
SQL ne modifie pas les fichiers JSON du portfolio.

## Activer les statistiques de fréquentation

La table `portfolio_page_views` est créée par `01_setup_portfolio.sql`. Le compteur
ne conserve que le nom de la page, la date UTC et le total agrégé; il n’enregistre
ni identité, ni cookie, ni IP ou historique individuel. Les données de plus de
365 jours sont purgées au prochain comptage. Les statistiques sont visibles
uniquement dans l’espace admin et représentent des vues de pages, pas un nombre
garanti de personnes uniques.

1. Réexécuter `01_setup_portfolio.sql` pour ajouter la table et ses règles RLS.
2. Déployer la fonction depuis la racine du dépôt :
   `npx --yes supabase@latest functions deploy record-page-view --project-ref TON_PROJECT_REF`.
3. Après la publication du site, consulter **Administration du portfolio** pour
   voir les totaux des 30 derniers jours. La collecte respecte les signaux
   Do Not Track et ne s’exécute que sur le domaine GitHub Pages configuré.
