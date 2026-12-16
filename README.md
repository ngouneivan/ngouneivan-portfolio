# Portfolio – Ivan Tonfack

Bienvenue sur mon portfolio professionnel.  
Je suis **Administrateur Systèmes** en alternance à la **Société du Canal de Provence (SCP)**.

Ce site présente mes compétences, mes projets, mes expériences, ainsi que mes scripts PowerShell documentés.

---

## Technologies utilisées
- HTML5 / CSS3 (interface responsive, thèmes clair et sombre, mise en page imprimable)
- JavaScript natif (filtres dynamiques, interactions accessibles)
- PowerShell (scripts automatisés)
- GitHub Pages (hébergement)
- Supabase (base de données, authentification admin et fonction serveur)
- JSON (données locales de secours pour les projets/scripts)

## Fonctionnalités
- Recherche textuelle et filtre par catégorie sur la page des projets.
- Études de cas détaillées : contexte, contribution, architecture, résultats et dépôts liés quand ils sont disponibles.
- Indicateurs et projets mis en avant calculés depuis les fichiers de données du portfolio.
- Métadonnées de partage et données structurées sur l’accueil et les fiches projets.
- Espace admin authentifié pour les projets, scripts, articles et messages de contact.
- Tableau admin de fréquentation avec vues agrégées par page et par jour, sans identifiant individuel.
- Blog alimenté par les articles publiés depuis l’espace admin.
- Carrousel « Actualités IT » : résumés automatiques en français depuis des flux RSS officiels, avec source et date.
- Page « Actualités IT » avec recherche, filtres par catégorie et liens vers les sources; les contenus expirent après 30 jours.
- Formulaire de contact pouvant enregistrer les messages dans l’espace privé Supabase; en attendant sa configuration, il ouvre un email prérempli.
- Bascule thème clair/sombre mémorisée dans le navigateur.
- CV imprimable depuis `cv.html` : utiliser « Imprimer / enregistrer en PDF » puis choisir l’enregistrement au format PDF.

## Configuration du backend dynamique

Le site reste hébergé sur GitHub Pages et utilise Supabase pour les projets, scripts, articles, authentification admin et images. Sans configuration Supabase, les pages projets/scripts gardent leurs fichiers JSON locaux. L’espace admin ne permet pas l’inscription publique des visiteurs.

1. Dans le SQL Editor Supabase, exécuter `supabase/sql-editor/01_setup_portfolio.sql`. Le script est réexécutable et ne supprime pas les données.
2. Créer le compte Auth, désactiver **Allow new users to sign up**, puis adapter et exécuter `supabase/sql-editor/02_grant_admin.sql`.
3. Vérifier dans `assets/js/portfolio-config.js` l’URL Supabase et la clé publique **publishable/anon**. Ne jamais utiliser la clé `service_role` dans le navigateur.
4. Les projets et scripts existants ont été importés dans `portfolio_content`; ne relancer l’import initial que sur une base vide.
5. Pour activer les résumés automatiques, déployer `supabase/functions/sync-it-news`, ajouter les secrets Supabase et GitHub Actions décrits dans [`supabase/sql-editor/README.md`](./supabase/sql-editor/README.md), puis lancer le workflow une première fois. Il se répète ensuite chaque jour; les nouvelles expirent après 30 jours.
6. Pour les statistiques de fréquentation, réexécuter le script SQL de configuration et déployer `supabase/functions/record-page-view`. Les données restent agrégées par page et par jour, puis sont purgées au prochain comptage après 365 jours; elles ne permettent pas d’identifier des personnes uniques.
7. Pour activer l’enregistrement direct des messages, configurer `SITE_ORIGIN` et `RATE_LIMIT_SALT` dans les secrets Supabase Edge Functions, déployer `send-contact`, puis passer `contactFunctionEnabled` à `true` dans `assets/js/portfolio-config.js`. Les messages seront lisibles dans l’espace admin; aucune notification email n’est envoyée.

L’espace admin est réservé au propriétaire : aucune inscription publique ni compte visiteur n’est nécessaire. Les messages de contact sont privés et restent dans l’espace admin jusqu’à leur suppression. Les clés serveur Supabase et Gemini doivent rester dans les gestionnaires de secrets appropriés (Supabase Edge Functions ou GitHub Actions); elles ne doivent jamais être commitées ni transmises dans une conversation.

Le pied de page rappelle les droits d’auteur sur les textes et réalisations originaux. Comme tout contenu servi publiquement, le code et les médias du site peuvent techniquement être copiés; cette mention dissuasive n’est pas un mécanisme empêchant la copie.

