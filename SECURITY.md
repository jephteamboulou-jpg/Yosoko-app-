# État de sécurité de YŌKOSO

## Résultat de l'inspection statique

- Le projet est un prototype React/Vite exécuté dans le navigateur.
- L'authentification des comptes existants est assurée par Supabase Auth via le client officiel `@supabase/supabase-js`.
- L'accès à l'interface est conditionné par une session Supabase. Les inscriptions publiques ne sont pas proposées dans l'interface.
- La messagerie privée utilise `conversations`, `messages` et `conversation_reads`. Sur le projet Supabase examiné, les politiques RLS limitent les lectures aux participants, contrôlent les expéditeurs et l'accès Realtime est activé pour ces tables.
- La migration `20261216110000_user_collections.sql` ajoute `catalog_works`, `user_work_progress` et `post_drafts`. Le catalogue est en lecture seule côté client; progression et brouillons sont limités à `auth.uid()`.
- Les pièces jointes de publication sont déposées dans le bucket `post-media`. Les pièces jointes ne sont pas incluses dans les brouillons.
- Les fonctions SQL transactionnelles accordent les XP et enregistrent les sources dans `portal_xp_events`. L'unicité de la source empêche de regagner la récompense après annulation d'une réaction, d'un vote ou d'une participation.
- La migration d'ajout du catalogue et des données personnelles n'a pas été appliquée au projet Supabase de production.
- Le schéma actuellement observé sur le projet Supabase diffère des anciennes migrations locales du dépôt (notamment `profiles`, `posts`, `portals` et les favoris). Ne pas appliquer ces migrations à la production avant réconciliation et tests sur un environnement de développement.
- `.env.local` est exclu de Git. `.env.example` ne doit contenir que des valeurs de remplacement.

## Conséquence importante

Le catalogue démarre vide et doit être alimenté par un opérateur; aucune œuvre fictive n'est insérée. Les préférences du bouclier anti-spoilers et des motifs restent locales. Le stockage média de publication est public en lecture et ne convient pas à des médias privés.

## Règles de sécurité

1. Ne jamais placer une clé `service_role` ou `sb_secret_...` dans le navigateur ou dans une variable `VITE_*`.
2. La clé Supabase Publishable peut être utilisée côté navigateur, à condition que les politiques RLS protègent toutes les tables et que les autorisations soient vérifiées côté serveur.
3. Ne jamais envoyer `.env.local` sur GitHub. Garder uniquement des exemples sans secrets dans `.env.example`.
4. Appliquer la nouvelle migration en développement et tester les politiques RLS avec plusieurs comptes avant toute publication.
5. Le bucket média impose une taille maximale de 50 Mo et une liste MIME autorisée; ajouter analyse antivirus et modération avant l'ouverture publique.
6. Ajouter limitation de débit, signalement, blocage, modération et journaux d'audit avant l'ouverture publique.
7. Tester les règles d'accès avec des comptes distincts avant d'inviter des membres.

Les tests SQL versionnés n'ont pas pu être exécutés ici : aucun Supabase CLI/serveur PostgreSQL local n'est disponible et aucune migration n'a été appliquée à la production. Ce document ne constitue pas un audit de pénétration ni une certification de sécurité.
