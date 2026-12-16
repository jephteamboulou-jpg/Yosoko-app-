import React from 'react';
import {
  Check,
  Edit3,
  EyeOff,
  Layers,
  Plus,
  X,
} from 'lucide-react';
import { FeedPost, Portal, UserProfile, WorkItem } from '../types';
import { PostCard } from './PostCard';
import { AvatarBadge, SafeArtwork, ToriiDivider, ToriiIcon } from './ToriiMotif';

export function ProfileView({
  profile,
  posts,
  works,
  portals,
  spoilerShield,
  showMotifs,
  revealedSpoilers,
  onRevealSpoiler,
  onUpdateProfile,
  onIncrementWork,
  onToggleSpoilerShield,
  onToggleMotifs,
  onSelectWork,
  onOpenPortal,
  onToggleLike,
  onToggleReaction,
  onToggleBookmark,
  onOpenComments,
  onVotePoll,
  onShare,
}: {
  profile: UserProfile;
  posts: FeedPost[];
  works: WorkItem[];
  portals: Portal[];
  spoilerShield: boolean;
  showMotifs: boolean;
  revealedSpoilers: Record<string, boolean>;
  onRevealSpoiler: (postId: string) => void;
  onUpdateProfile: (next: Partial<UserProfile>) => Promise<UserProfile>;
  onIncrementWork: (workId: string) => void;
  onToggleSpoilerShield: () => void;
  onToggleMotifs: () => void;
  onSelectWork: (work: WorkItem) => void;
  onOpenPortal: (portalId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleReaction: (postId: string, reactionId: string, label: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onShare: () => void;
}) {
  const [subTab, setSubTab] = React.useState<'list' | 'portals' | 'posts' | 'saved'>('list');
  const [editing, setEditing] = React.useState(false);
  const [draftName, setDraftName] = React.useState(profile.name);
  const [draftBio, setDraftBio] = React.useState(profile.bio);
  const [draftFav, setDraftFav] = React.useState(profile.favoriteWork);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSaveError, setProfileSaveError] = React.useState('');

  const watchlist = works.filter((w) => w.inWatchlist);
  const myPortals = portals.filter((p) => p.joined);
  const myPosts = posts.filter((p) => p.authorHandle === profile.handle);
  const savedPosts = posts.filter((p) => p.bookmarked);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaveError('');
    try {
      await onUpdateProfile({
        name: draftName.trim() || profile.name,
        bio: draftBio.trim(),
        favoriteWork: draftFav.trim(),
      });
      setEditing(false);
    } catch (error) {
      setProfileSaveError(
        error instanceof Error ? error.message : 'La mise à jour du profil a échoué.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Shrine Banner + Identity */}
      <section className="rounded-3xl bg-[#110D1B] border border-white/[0.08] overflow-hidden">
        <div className="relative h-36 sm:h-44">
          <SafeArtwork
            src={profile.banner}
            alt="Bannière du sanctuaire"
            title="Sanctuaire YŌKOSO"
            palette="violet"
            aspectClass="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110D1B] via-[#110D1B]/35 to-transparent" />
        </div>

        <div className="px-4 sm:px-6 pb-5 -mt-10 relative">
          <div className="flex items-end justify-between gap-3 mb-3">
            <div className="p-1 rounded-full bg-[#110D1B]">
              <AvatarBadge src={profile.avatar} name={profile.name} size="xl" />
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftName(profile.name);
                setDraftBio(profile.bio);
                setDraftFav(profile.favoriteWork);
                setProfileSaveError('');
                setEditing(true);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1A1429] hover:bg-[#231B36] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-violet-300" />
              Modifier
            </button>
          </div>

          <h1 className="font-display text-xl font-bold text-white">{profile.name}</h1>
          <p className="text-xs text-[#8E85A8] mt-0.5">
            {profile.handle} · Coup de cœur :{' '}
            <span className="text-pink-300">{profile.favoriteWork}</span>
          </p>
          <p className="text-sm text-[#DFD8F0] mt-3 leading-relaxed">{profile.bio}</p>

          {/* 3-Column Metrics */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-white/[0.06] text-center">
            <div>
              <p className="font-display text-lg font-bold text-white tabular-nums">
                {profile.following}
              </p>
              <p className="text-xs text-[#8E85A8]">Abonnements</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-white tabular-nums">
                {profile.followers}
              </p>
              <p className="text-xs text-[#8E85A8]">Abonnés</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-violet-300 tabular-nums">
                {myPortals.length}
              </p>
              <p className="text-xs text-[#8E85A8]">Portails</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#110D1B] border border-white/[0.07]">
        {[
          { id: 'list' as const, label: 'Ma Liste', count: watchlist.length },
          { id: 'portals' as const, label: 'Portails', count: myPortals.length },
          { id: 'posts' as const, label: 'Posts', count: myPosts.length },
          { id: 'saved' as const, label: 'Favoris', count: savedPosts.length },
        ].map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors flex items-center justify-center gap-1 ${
                active
                  ? 'bg-violet-600/30 text-white border border-violet-400/40'
                  : 'text-[#9B92B0] hover:text-white border border-transparent'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-Tab: Ma Liste */}
      {subTab === 'list' ? (
        <section className="space-y-3">
          <p role="status" className="rounded-xl border border-amber-300/20 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-100">
            Œuvres et progression de démonstration : les changements ne sont pas sauvegardés.
          </p>
          {watchlist.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center text-sm text-[#9B92B0]">
              Ajoutez des anime, mangas ou webtoons depuis 発見 (Découvrir).
            </div>
          ) : (
            watchlist.map((work) => {
              const pct = Math.min(
                100,
                Math.round((work.currentUnits / Math.max(1, work.totalUnits)) * 100)
              );
              const isDone = work.currentUnits >= work.totalUnits;

              return (
                <div
                  key={work.id}
                  className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-3.5 flex items-center gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectWork(work)}
                    className="w-14 shrink-0 rounded-xl overflow-hidden border border-white/10"
                  >
                    <SafeArtwork
                      src={work.coverImage}
                      alt={work.title}
                      title={work.title}
                      palette={work.coverPalette}
                      aspectClass="aspect-[3/4] w-full"
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{work.title}</p>
                    <p className="text-xs text-[#8E85A8] mt-0.5 tabular-nums">
                      {work.format} · {work.currentUnits}/{work.totalUnits} {work.unitName}
                    </p>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400 transition-all duration-300"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isDone}
                    onClick={() => onIncrementWork(work.id)}
                    aria-label={`Avancer d'un ${work.unitName} pour ${work.title}`}
                    className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors shrink-0 ${
                      isDone
                        ? 'bg-sky-500/15 text-sky-200 border border-sky-400/30'
                        : 'bg-violet-500/20 hover:bg-violet-500/35 text-violet-100 border border-violet-400/35'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Terminé
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        1 {work.unitName}
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </section>
      ) : null}

      {/* Sub-Tab: Mes Portails */}
      {subTab === 'portals' ? (
        <section className="space-y-3">
          {myPortals.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center text-sm text-[#9B92B0]">
              Rejoignez ou créez un Portail dans 発見 (Découvrir).
            </div>
          ) : (
            myPortals.map((portal) => {
              const myMember = portal.members.find((m) => m.handle === profile.handle);
              const canManage =
                myMember?.role === 'Créateur' ||
                myMember?.role === 'Administrateur' ||
                myMember?.role === 'Modérateur';

              return (
                <div
                  key={portal.id}
                  className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 shrink-0">
                      <SafeArtwork
                        src={portal.avatar}
                        alt={portal.name}
                        title={portal.workTitle}
                        palette={portal.accent}
                        aspectClass="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{portal.name}</p>
                      <p className="text-xs text-[#8E85A8] truncate mt-0.5">
                        <span className="text-pink-300">{myMember?.role || 'Membre'}</span> · Niv.{' '}
                        {portal.level} · {portal.workTitle}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenPortal(portal.id)}
                    className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/35 text-xs font-semibold text-violet-100 whitespace-nowrap"
                  >
                    {canManage ? 'Gérer' : 'Ouvrir'}
                  </button>
                </div>
              );
            })
          )}
        </section>
      ) : null}

      {/* Sub-Tab: Publications */}
      {subTab === 'posts' ? (
        <section className="space-y-4">
          {myPosts.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center">
              <ToriiIcon className="w-6 h-6 text-violet-300/60 mx-auto mb-2" />
              <p className="text-sm text-[#9B92B0]">
                Vos publications créées dans l’onglet 創作 apparaîtront ici.
              </p>
            </div>
          ) : (
            myPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                spoilerShield={spoilerShield}
                isSpoilerRevealed={Boolean(revealedSpoilers[post.id])}
                onRevealSpoiler={() => onRevealSpoiler(post.id)}
                onToggleLike={onToggleLike}
                onToggleReaction={onToggleReaction}
                onToggleBookmark={onToggleBookmark}
                onOpenComments={onOpenComments}
                onVotePoll={onVotePoll}
                onOpenPortal={onOpenPortal}
                onShare={onShare}
              />
            ))
          )}
        </section>
      ) : null}

      {/* Sub-Tab: Favoris */}
      {subTab === 'saved' ? (
        <section className="space-y-4">
          {savedPosts.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center text-sm text-[#9B92B0]">
              Enregistrez des publications depuis ホーム pour les retrouver ici.
            </div>
          ) : (
            savedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                spoilerShield={spoilerShield}
                isSpoilerRevealed={Boolean(revealedSpoilers[post.id])}
                onRevealSpoiler={() => onRevealSpoiler(post.id)}
                onToggleLike={onToggleLike}
                onToggleReaction={onToggleReaction}
                onToggleBookmark={onToggleBookmark}
                onOpenComments={onOpenComments}
                onVotePoll={onVotePoll}
                onOpenPortal={onOpenPortal}
                onShare={onShare}
              />
            ))
          )}
        </section>
      ) : null}

      <ToriiDivider />

      {/* App Preferences */}
      <section className="rounded-2xl bg-[#110D1B] border border-white/[0.07] divide-y divide-white/[0.06]">
        <button
          type="button"
          onClick={onToggleSpoilerShield}
          className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <EyeOff className="w-4 h-4 text-pink-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">Bouclier anti-spoilers</p>
              <p className="text-xs text-[#8E85A8] truncate">
                Flouter automatiquement les avis marqués spoiler
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              spoilerShield ? 'bg-violet-500' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                spoilerShield ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMotifs}
          className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Layers className="w-4 h-4 text-violet-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-white">Motifs japonais Seigaiha</p>
              <p className="text-xs text-[#8E85A8] truncate">
                Trame géométrique discrète en arrière-plan
              </p>
            </div>
          </div>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
              showMotifs ? 'bg-violet-500' : 'bg-white/15'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                showMotifs ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </section>

      {/* Edit Profile Modal */}
      {editing ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEditing(false)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#110D1B] border border-white/10 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Modifier le profil
              </h2>
              <button
                type="button"
                disabled={savingProfile}
                onClick={() => setEditing(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B92B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {profileSaveError ? (
              <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-100">
                Échec de l’enregistrement : {profileSaveError}
              </p>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="edit-name" className="block text-xs text-[#A9A0C2]">
                Nom affiché
              </label>
              <input
                id="edit-name"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-fav" className="block text-xs text-[#A9A0C2]">
                Coup de cœur actuel
              </label>
              <input
                id="edit-fav"
                type="text"
                value={draftFav}
                onChange={(e) => setDraftFav(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-bio" className="block text-xs text-[#A9A0C2]">
                Bio
              </label>
              <textarea
                id="edit-bio"
                rows={3}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 text-sm font-semibold text-white"
            >
              {savingProfile ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
