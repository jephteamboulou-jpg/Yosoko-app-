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
    ├── assets/
    │   └── images/
    │       ├── anime_shrine_banner_1797146871673.jpg
    │       ├── avatar_creator_ren_1797146873089.jpg
    │       ├── avatar_creator_sora_1797146872831.jpg
    │       ├── cover_manga_neon_alley_1797146872424.jpg
    │       ├── cover_webtoon_eclipse_1797146871498.jpg
    │       └── feed_cyber_shrine_art_1797146871933.jpg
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

Cette version reste un prototype front-end avec des données de démonstration en mémoire.
Les images et vidéos sélectionnées sont prévisualisées dans le navigateur et les nouvelles publications sont visibles dans la session courante. Elles ne sont pas encore téléversées vers un stockage serveur et ne sont pas partagées entre utilisateurs ; un rechargement de la page réinitialise les données de démonstration.

Avant une ouverture publique, connecter une authentification et une base de données ainsi qu'un stockage média privé/public avec règles d'accès, limites de taille, contrôle de type MIME et modération.

## Connexion Supabase (première intégration)

L'application utilise maintenant Supabase Auth pour protéger l'accès à l'interface. L'écran de connexion accepte uniquement les comptes déjà créés dans Supabase : aucun formulaire d'inscription publique n'est proposé.

1. Utilise Node.js 22 LTS (la version exacte est indiquée dans `.nvmrc`) et installe les dépendances avec `npm ci`, qui respecte le fichier `package-lock.json` déjà versionné.
2. Copie `.env.example` vers `.env.local`.
3. Renseigne `VITE_SUPABASE_PUBLISHABLE_KEY` avec la clé **Publishable** du projet Supabase (Settings → API Keys). L'URL du projet est déjà renseignée.
4. Redémarre Vite après avoir ajouté les variables.

Ne place jamais une clé `service_role` ou une clé `sb_secret_...` dans le navigateur. Le fichier `.env.local` ne doit pas être envoyé sur GitHub.

**État de cette étape :** l'authentification et la persistance de session sont branchées. Le contenu social et les conversations affichés dans l'interface restent encore des données de démonstration ; leur branchement aux tables Supabase est l'étape suivante.
