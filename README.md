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
    │   └── mockData.ts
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


## Limite actuelle des médias et des données

Les publications, commentaires, réponses, réactions, favoris, votes de sondage, Portails, membres, événements, participations et XP sont lus et écrits dans Supabase après l'application de la migration fournie. Les médias téléversés utilisent le bucket `post-media`; les éléments de travail, brouillons et conversations restent des données de démonstration locales.

Les images de démonstration référencées dans les données ne sont pas incluses dans ce dépôt. Les avatars, couvertures et bannières utilisent donc leur rendu de remplacement local lorsqu’un fichier est introuvable. Les réponses affichées dans la messagerie après l’envoi sont également simulées et ne sont pas transmises à un autre compte.

## Connexion Supabase (première intégration)

L'application utilise maintenant Supabase Auth pour protéger l'accès à l'interface. L'écran de connexion accepte uniquement les comptes déjà créés dans Supabase : aucun formulaire d'inscription publique n'est proposé.

1. Utilise Node.js 22 LTS (la version exacte est indiquée dans `.nvmrc`) et installe les dépendances avec `npm ci`, qui respecte le fichier `package-lock.json` déjà versionné.
2. Copie `.env.example` vers `.env.local`.
3. Renseigne `VITE_SUPABASE_PUBLISHABLE_KEY` avec la clé **Publishable** du projet Supabase (Settings → API Keys). L'URL du projet est déjà renseignée.
4. Applique `supabase/migrations/20261215000000_social_xp.sql` au projet (par exemple avec Supabase CLI : `supabase db push`).
5. Redémarre Vite après avoir ajouté les variables.

Ne place jamais une clé `service_role` ou une clé `sb_secret_...` dans le navigateur. Le fichier `.env.local` ne doit pas être envoyé sur GitHub.

Les gains XP sont attribués par des fonctions SQL transactionnelles et une clé unique par action/utilisateur/Portail. Les réactions (J’aime compris) partagent une seule récompense d'engagement par publication; retirer puis remettre une réaction ne réattribue pas ces XP. Un utilisateur reçoit au plus une récompense de commentaire et une de réponse par publication. Les publications, créations de Portail, participations aux événements et premiers votes aux sondages de Portails ont également des clés de récompense uniques dans `portal_xp_events`.

Le client navigateur n'utilise que la clé Publishable. Les mutations sensibles sont réalisées par des fonctions SQL `SECURITY DEFINER` qui vérifient `auth.uid()`; les tables sont protégées par RLS. Les profils, le flux et les Portails nécessitent la migration ci-dessus. La messagerie, les œuvres et les brouillons restent encore fictifs/locales; aucun stockage de conversations n'est inclus dans cette migration.
