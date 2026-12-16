# YŌKOSO

Application sociale interactive dédiée aux passionnés d'anime, manga, webtoons et light novels.

## Direction artistique & Ergonomie

- Interface sombre noir obsidienne et violet profond (`#08060E`, `#110D1B`, `#181326`)
- Accents lumineux violets, bleus et roses
- Motifs japonais discrets : portes torii, trames géométriques *Seigaiha* et *Asanoha*
- Pensée pour les petits écrans Android (barre de navigation inférieure tactile, zones de clic >= 44px) et adaptative sur grand écran

## Les 5 onglets principaux

1. **ホーム · Accueil** : Flux social filtrable (`Anime`, `Manga`, `Webtoon`, `Light Novel`), sondages en direct, bouclier anti-spoilers, boutons *J'aime*, *Réagir*, *Commenter* (avec réponses imbriquées), *Sauvegarder* et *Partager*.
2. **発見 · Découvrir** : Recherche instantanée, **Portails des œuvres** indépendants (page dédiée avec bannière, avatar, niveau de progression XP, publications, événements, sondages, membres, règles, rôles et gestion), carrousel des œuvres et classement hebdomadaire.
3. **創作 · Créer** : page simplifiée avec quatre choix (`Publication`, `Vidéo`, `Littérature`, `Dessin`), publication vers le flux général ou un Portail, et gestion des brouillons. Les vidéos sont limitées à 60 secondes.
4. **交流 · Messagerie** : Échanges directs et salons de discussion séparés des Portails, avec réponses rapides japonaises.
5. **自分 · Profil** : Bannière du sanctuaire, suivi de progression (`Ma Liste`), gestion de ses Portails, publications, favoris et réglages (bouclier anti-spoilers, motifs *Seigaiha*).

## Prérequis

- Node.js 22.12 ou supérieur (recommandé : Node.js 22 LTS)
- npm >= 10

## Installation et lancement en local

```bash
# 1. Installer les dépendances
npm ci

# 2. Lancer le serveur de développement (port 3000)
npm run dev

# 3. Vérifier le typage TypeScript
npm run lint

# 4. Compiler pour la production
npm run build

# 5. Prévisualiser le build de production
npm run preview
```

## Structure du projet

```text
.
├── .env.example
├── .gitignore
├── .nvmrc
├── public/
├── index.html
├── metadata.json
├── package.json
├── package-lock.json
├── README.md
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── lib/
    │   └── supabase.ts
    ├── main.tsx
    ├── types.ts
    ├── data/
    │   └── appConfig.ts
    └── components/
        ├── AuthGate.tsx
        ├── CommentsSheet.tsx
        ├── CreateView.tsx
        ├── DiscoverView.tsx
        ├── HomeView.tsx
        ├── MessagesView.tsx
        ├── Navigation.tsx
        ├── PortalDetailView.tsx
        ├── PostCard.tsx
        ├── ProfileView.tsx
        └── ToriiMotif.tsx
```

## Export vers GitHub

```bash
git init
git add .
git commit -m "Initial commit - Prototype YŌKOSO"
git branch -M main
git remote add origin https://github.com/<votre-utilisateur>/yokoso.git
git push -u origin main
```


## État réel des données

Aucun contenu fictif n'est injecté dans le catalogue. `catalog_works` est alimentée séparément par un opérateur; tant qu'elle est vide, Découvrir et Ma Liste affichent leur état vide. Les pièces jointes ne sont pas conservées dans les brouillons.

La migration `20261216110000_user_collections.sql` ajoute le catalogue, la progression/liste personnelle et les brouillons. Elle n'a pas été appliquée au projet Supabase de production. La messagerie réutilise `conversations`, `messages` et `conversation_reads`, avec leurs politiques RLS et leur publication Realtime déjà présentes dans le projet Supabase examiné. Les conversations supportées par ce schéma sont directes.

Les préférences du bouclier anti-spoilers et des motifs restent locales. Les Portails et leurs événements, membres et sondages sont chargés sans pagination; les commentaires n'ont pas encore de pagination indépendante. Les compteurs d'abonnés/abonnements ne sont pas persistés par cette interface.

Ne pas connecter l'interface actuelle à un faux RPC ni présenter les fixtures de démonstration comme des conversations réelles.

## Connexion Supabase (première intégration)

L'application utilise maintenant Supabase Auth pour protéger l'accès à l'interface. L'écran de connexion accepte uniquement les comptes déjà créés dans Supabase : aucun formulaire d'inscription publique n'est proposé.

1. Utilise Node.js 22 LTS (la version exacte est indiquée dans `.nvmrc`) et installe les dépendances avec `npm ci`, qui respecte le fichier `package-lock.json` déjà versionné.
2. Copie `.env.example` vers `.env.local`.
3. Renseigne `VITE_SUPABASE_PUBLISHABLE_KEY` avec la clé **Publishable** du projet Supabase (Settings → API Keys). L'URL du projet est déjà renseignée.
4. Applique les migrations versionnées à un environnement de développement Supabase (par exemple `supabase db push`); teste-les d'abord en local avec `supabase test db`.
5. Redémarre Vite après avoir ajouté les variables.

Ne place jamais une clé `service_role` ou une clé `sb_secret_...` dans le navigateur. Le fichier `.env.local` ne doit pas être envoyé sur GitHub.

Les gains XP sont attribués par des fonctions SQL transactionnelles et une clé unique par action/utilisateur/Portail. Les réactions (J’aime compris) partagent une seule récompense d'engagement par publication; retirer puis remettre une réaction ne réattribue pas ces XP. Un utilisateur reçoit au plus une récompense de commentaire et une de réponse par publication. Les publications, créations de Portail, participations aux événements et premiers votes aux sondages de Portails ont également des clés de récompense uniques dans `portal_xp_events`.

Le client navigateur n'utilise que la clé Publishable. Les mutations sociales existantes restent soumises à leurs politiques RLS et fonctions serveur. Les migrations SQL de ce dépôt doivent être comparées au schéma effectif avant application : le projet Supabase actuellement configuré expose certains modèles plus récents que ceux décrits par les anciennes migrations du dépôt.
