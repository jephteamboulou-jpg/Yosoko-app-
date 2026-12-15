# État de sécurité de YŌKOSO

## Résultat de l'inspection statique

- Le projet est un prototype React/Vite exécuté dans le navigateur.
- L'authentification des comptes existants est assurée par Supabase Auth via le client officiel `@supabase/supabase-js`.
- L'accès à l'interface est conditionné par une session Supabase. Les inscriptions publiques ne sont pas proposées dans l'interface.
- Les profils, publications, réactions, favoris, commentaires, réponses, votes et Portails sont connectés à Supabase lorsque la migration `supabase/migrations/20261215000000_social_xp.sql` a été appliquée.
- Les médias de publication sont déposés dans le bucket `post-media`; les œuvres, brouillons et conversations restent des données de démonstration locales.
- Les fonctions SQL transactionnelles accordent les XP et enregistrent les sources dans `portal_xp_events`. L'unicité de la source empêche de regagner la récompense après annulation d'une réaction, d'un vote ou d'une participation.
- Les politiques RLS et fonctions SQL sont versionnées dans le dépôt, mais doivent encore être appliquées et testées sur le projet Supabase de déploiement.
- `.env.local` est exclu de Git. `.env.example` ne doit contenir que des valeurs de remplacement.

## Conséquence importante

L'authentification ne rend pas automatiquement les données locales persistantes. La messagerie, les œuvres et les brouillons restent une démonstration et peuvent être perdus au rechargement. Le stockage média défini ici est public en lecture et ne convient pas à des médias privés.

## Règles de sécurité

1. Ne jamais placer une clé `service_role` ou `sb_secret_...` dans le navigateur ou dans une variable `VITE_*`.
2. La clé Supabase Publishable peut être utilisée côté navigateur, à condition que les politiques RLS protègent toutes les tables et que les autorisations soient vérifiées côté serveur.
3. Ne jamais envoyer `.env.local` sur GitHub. Garder uniquement des exemples sans secrets dans `.env.example`.
4. Appliquer la migration et tester les politiques RLS avec plusieurs comptes avant la mise en production.
5. Le bucket média impose une taille maximale de 50 Mo et une liste MIME autorisée; ajouter analyse antivirus et modération avant l'ouverture publique.
6. Ajouter limitation de débit, signalement, blocage, modération et journaux d'audit avant l'ouverture publique.
7. Tester les règles d'accès avec des comptes distincts avant d'inviter des membres.

Ce document décrit les garanties prévues par le code et la migration. Les tests de politique sur un projet Supabase réel n'ont pas été exécutés dans cet environnement; il ne constitue pas un audit de pénétration ni une certification de sécurité.
