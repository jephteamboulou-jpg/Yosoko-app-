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


## État réel des données

Après application des migrations, les profils (nom, identifiant, bio et œuvre favorite), publications, commentaires/réponses, réactions, favoris, votes de sondage, Portails, membres, événements, participations et XP sont lus ou écrits dans Supabase. Les posts sont chargés par pages de 20 avec un curseur stable; les interactions et profils associés sont limités aux posts affichés. Les œuvres, leur progression et la liste de suivi, les brouillons, ainsi que les conversations initiales proviennent de `src/data/mockData.ts` et restent en mémoire côté navigateur. Les messages saisis ne sont pas envoyés ni persistés. L'interface le signale; aucun message de réponse fictif n'est généré. Les préférences du bouclier anti-spoilers et des motifs sont également locales.

Les Portails et leurs événements, membres et sondages sont encore chargés sans pagination. Les commentaires sont limités aux publications actuellement chargées, mais ne disposent pas encore d'une pagination indépendante. Les compteurs d'abonnés/abonnements et certaines images de démonstration ne sont pas persistés non plus.

Les images de démonstration référencées dans les données ne sont pas incluses dans ce dépôt. Les avatars, couvertures et bannières utilisent donc leur rendu de remplacement local lorsqu’un fichier est introuvable.

### Plan technique pour une messagerie privée persistante

Aucune table ni politique Supabase de messagerie n'existe dans les migrations actuelles. L'implémentation devra être additive et couvrir les éléments suivants avant d'activer l'envoi réel :

1. Ajouter `conversations`, `conversation_participants` et `messages`, avec des clés étrangères, des contraintes d'intégrité et des index sur les participants et l'ordre chronologique des messages.
2. Activer RLS sur les trois tables. Restreindre chaque lecture de conversation/message aux participants; n'autoriser l'insertion d'un message qu'à `auth.uid()` en tant qu'expéditeur et participant. Empêcher les clients de modifier les identités ou participants existants; gérer les créations et invitations via des fonctions `SECURITY DEFINER` minimales, à `search_path` fixé, avec contrôles d'autorisation explicites.
3. Tenir un `last_read_at` par participant pour calculer les non-lus côté serveur. Exposer uniquement un résumé/count autorisé et mettre à jour le marqueur via une mutation vérifiant le participant.
4. Pour les pièces jointes, utiliser un bucket privé, des chemins non devinables liés à la conversation et à l'utilisateur, des limites de taille/type, des politiques Storage vérifiant l'appartenance, et des URL signées à durée courte. Ne jamais rendre les médias privés accessibles par URL publique.
5. Charger la liste et les messages par curseurs, puis éventuellement activer Realtime avec un filtrage serveur sur les conversations autorisées. Les notifications push nécessiteraient un service serveur distinct; commencer par les indicateurs non lus dans l'application.
6. Ajouter des tests pgTAP pour les non-participants, les expéditeurs falsifiés, les invitations non autorisées, les mises à jour de lecture, les accès Storage et les cas de suppression; vérifier la migration avec Supabase local avant toute activation.

Ne pas connecter l'interface actuelle à un faux RPC ni présenter les fixtures de démonstration comme des conversations réelles.

## Connexion Supabase (première intégration)

L'application utilise maintenant Supabase Auth pour protéger l'accès à l'interface. L'écran de connexion accepte uniquement les comptes déjà créés dans Supabase : aucun formulaire d'inscription publique n'est proposé.

1. Utilise Node.js 22 LTS (la version exacte est indiquée dans `.nvmrc`) et installe les dépendances avec `npm ci`, qui respecte le fichier `package-lock.json` déjà versionné.
2. Copie `.env.example` vers `.env.local`.
3. Renseigne `VITE_SUPABASE_PUBLISHABLE_KEY` avec la clé **Publishable** du projet Supabase (Settings → API Keys). L'URL du projet est déjà renseignée.
4. Applique toutes les migrations versionnées au projet (par exemple avec Supabase CLI : `supabase db push`); teste-les d'abord en local avec `supabase test db`.
5. Redémarre Vite après avoir ajouté les variables.

Ne place jamais une clé `service_role` ou une clé `sb_secret_...` dans le navigateur. Le fichier `.env.local` ne doit pas être envoyé sur GitHub.

Les gains XP sont attribués par des fonctions SQL transactionnelles et une clé unique par action/utilisateur/Portail. Les réactions (J’aime compris) partagent une seule récompense d'engagement par publication; retirer puis remettre une réaction ne réattribue pas ces XP. Un utilisateur reçoit au plus une récompense de commentaire et une de réponse par publication. Les publications, créations de Portail, participations aux événements et premiers votes aux sondages de Portails ont également des clés de récompense uniques dans `portal_xp_events`.

Le client navigateur n'utilise que la clé Publishable. Les mutations sensibles sont réalisées par des fonctions SQL `SECURITY DEFINER` qui vérifient `auth.uid()`; les tables sont protégées par RLS. Les profils, le flux et les Portails nécessitent la migration ci-dessus. La messagerie, les œuvres et les brouillons restent encore fictifs/locales; aucun stockage de conversations n'est inclus dans cette migration.
