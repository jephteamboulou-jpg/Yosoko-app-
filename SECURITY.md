# État de sécurité de YŌKOSO

## Résultat de l'inspection statique

- Le projet est un prototype React/Vite exécuté dans le navigateur.
- L'authentification des comptes existants est assurée par Supabase Auth via le client officiel `@supabase/supabase-js`.
- L'accès à l'interface est conditionné par une session Supabase. Les inscriptions publiques ne sont pas proposées dans l'interface.
- Les profils, publications, Portails, commentaires et conversations affichés proviennent encore de données de démonstration et de l'état React.
- Aucun branchement complet des fonctionnalités sociales à la base de données ou au stockage média Supabase n'est présent dans cette version.
- `.env.local` est exclu de Git. `.env.example` ne doit contenir que des valeurs de remplacement.

## Conséquence importante

L'authentification ne rend pas automatiquement les données de démonstration privées ou persistantes. Ne pas utiliser cette version comme service social public avec de vraies conversations ou des médias privés. Les interactions sociales sont encore une démonstration locale et peuvent être perdues au rechargement.

## Règles de sécurité

1. Ne jamais placer une clé `service_role` ou `sb_secret_...` dans le navigateur ou dans une variable `VITE_*`.
2. La clé Supabase Publishable peut être utilisée côté navigateur, à condition que les politiques RLS protègent toutes les tables et que les autorisations soient vérifiées côté serveur.
3. Ne jamais envoyer `.env.local` sur GitHub. Garder uniquement des exemples sans secrets dans `.env.example`.
4. Configurer et tester les politiques RLS pour chaque table avant de connecter les fonctionnalités sociales.
5. Configurer le stockage média avec contrôle des formats, tailles, accès et suppression.
6. Ajouter limitation de débit, signalement, blocage, modération et journaux d'audit avant l'ouverture publique.
7. Tester les règles d'accès avec des comptes distincts avant d'inviter des membres.

Ce document décrit une inspection statique du code fourni. Il ne constitue pas un audit de pénétration ni une certification de sécurité.
