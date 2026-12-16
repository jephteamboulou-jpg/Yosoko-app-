import React from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { IMAGES } from '../data/mockData';
import { FeedPost, MediaFormat, Portal, PortalRole, WorkItem } from '../types';
import { PortalDetailView } from './PortalDetailView';
import { SafeArtwork, ToriiDivider, ToriiIcon } from './ToriiMotif';

const FORMAT_TABS: Array<'Tout' | MediaFormat> = [
  'Tout',
  'Anime',
  'Manga',
  'Webtoon',
  'Light Novel',
];

const BANNER_PRESETS: Array<{ id: string; label: string; src: string; accent: 'violet' | 'blue' | 'rose' }> = [
  { id: 'shrine', label: 'Sanctuaire', src: IMAGES.shrineBanner, accent: 'violet' },
  { id: 'eclipse', label: 'Éclipse', src: IMAGES.coverEclipse, accent: 'violet' },
  { id: 'shibuya', label: 'Shibuya', src: IMAGES.coverNeonAlley, accent: 'blue' },
  { id: 'lanterns', label: 'Lanternes', src: IMAGES.feedCyberShrine, accent: 'rose' },
];

export function DiscoverView({
  works,
  portals,
  posts,
  currentUserHandle,
  selectedWork,
  activePortalId,
  spoilerShield,
  revealedSpoilers,
  onRevealSpoiler,
  onSelectWork,
  onSelectPortal,
  onToggleWatchlist,
  onToggleJoinPortal,
  onCreatePortal,
  onCreatePortalPost,
  onToggleLike,
  onToggleReaction,
  onToggleBookmark,
  onOpenComments,
  onVotePostPoll,
  onToggleAttendEvent,
  onVotePortalPoll,
  onUpdatePortalInfo,
  onAddRule,
  onRemoveRule,
  onChangeMemberRole,
  onRemoveMember,
  onCreateEvent,
  onCreatePoll,
  onShare,
}: {
  works: WorkItem[];
  portals: Portal[];
  posts: FeedPost[];
  currentUserHandle: string;
  selectedWork: WorkItem | null;
  activePortalId: string | null;
  spoilerShield: boolean;
  revealedSpoilers: Record<string, boolean>;
  onRevealSpoiler: (postId: string) => void;
  onSelectWork: (work: WorkItem | null) => void;
  onSelectPortal: (portalId: string | null) => void;
  onToggleWatchlist: (workId: string) => void;
  onToggleJoinPortal: (portalId: string) => void;
  onCreatePortal: (payload: {
    name: string;
    workTitle: string;
    format: MediaFormat;
    description: string;
    banner: string;
    accent: 'violet' | 'blue' | 'rose';
    firstRule: string;
  }) => void;
  onCreatePortalPost: (portalId: string, text: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleReaction: (postId: string, reactionId: string, label: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onVotePostPoll: (postId: string, optionId: string) => void;
  onToggleAttendEvent: (portalId: string, eventId: string) => void;
  onVotePortalPoll: (portalId: string, pollId: string, optionId: string) => void;
  onUpdatePortalInfo: (portalId: string, name: string, description: string) => void;
  onAddRule: (portalId: string, rule: string) => void;
  onRemoveRule: (portalId: string, index: number) => void;
  onChangeMemberRole: (portalId: string, memberId: string, role: PortalRole) => void;
  onRemoveMember: (portalId: string, memberId: string) => void;
  onCreateEvent: (portalId: string, title: string, dateLabel: string, description: string) => void;
  onCreatePoll: (portalId: string, question: string, optionA: string, optionB: string) => void;
  onShare: () => void;
}) {
  const [query, setQuery] = React.useState('');
  const [formatFilter, setFormatFilter] = React.useState<'Tout' | MediaFormat>('Tout');
  const [portalScope, setPortalScope] = React.useState<'all' | 'mine'>('all');
  const [creatingPortal, setCreatingPortal] = React.useState(false);

  // Create Portal Form
  const [newPortalName, setNewPortalName] = React.useState('');
  const [newPortalWork, setNewPortalWork] = React.useState('');
  const [newPortalFormat, setNewPortalFormat] = React.useState<MediaFormat>('Anime');
  const [newPortalDesc, setNewPortalDesc] = React.useState('');
  const [newPortalRule, setNewPortalRule] = React.useState(
    'Indiquer le numéro d’épisode ou de chapitre avant tout spoiler.'
  );
  const [newPortalBannerId, setNewPortalBannerId] = React.useState('shrine');

  const activePortal = portals.find((p) => p.id === activePortalId) || null;

  const filteredWorks = React.useMemo(() => {
    return works.filter((w) => {
      const matchesFormat = formatFilter === 'Tout' || w.format === formatFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        w.title.toLowerCase().includes(q) ||
        w.creator.toLowerCase().includes(q) ||
        w.genres.toLowerCase().includes(q);
      return matchesFormat && matchesQuery;
    });
  }, [works, formatFilter, query]);

  const filteredPortals = React.useMemo(() => {
    return portals.filter((p) => {
      const matchesScope = portalScope === 'all' || p.joined;
      const matchesFormat = formatFilter === 'Tout' || p.format === formatFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.workTitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesScope && matchesFormat && matchesQuery;
    });
  }, [portals, portalScope, formatFilter, query]);

  const handleCreatePortalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPortalName.trim() || !newPortalWork.trim()) return;
    const preset = BANNER_PRESETS.find((b) => b.id === newPortalBannerId) || BANNER_PRESETS[0];

    onCreatePortal({
      name: newPortalName.trim(),
      workTitle: newPortalWork.trim(),
      format: newPortalFormat,
      description:
        newPortalDesc.trim() ||
        `Communauté indépendante dédiée à ${newPortalWork.trim()} (${newPortalFormat}).`,
      banner: preset.src,
      accent: preset.accent,
      firstRule:
        newPortalRule.trim() || 'Respecter les membres et signaler les spoilers.',
    });

    setNewPortalName('');
    setNewPortalWork('');
    setNewPortalDesc('');
    setCreatingPortal(false);
  };

  if (activePortal) {
    const portalPosts = posts.filter((p) => p.portalId === activePortal.id);
    return (
      <PortalDetailView
        portal={activePortal}
        posts={portalPosts}
        currentUserHandle={currentUserHandle}
        spoilerShield={spoilerShield}
        revealedSpoilers={revealedSpoilers}
        onRevealSpoiler={onRevealSpoiler}
        onBack={() => onSelectPortal(null)}
        onToggleJoin={onToggleJoinPortal}
        onCreatePortalPost={onCreatePortalPost}
        onToggleLike={onToggleLike}
        onToggleReaction={onToggleReaction}
        onToggleBookmark={onToggleBookmark}
        onOpenComments={onOpenComments}
        onVotePostPoll={onVotePostPoll}
        onToggleAttendEvent={onToggleAttendEvent}
        onVotePortalPoll={onVotePortalPoll}
        onUpdatePortalInfo={onUpdatePortalInfo}
        onAddRule={onAddRule}
        onRemoveRule={onRemoveRule}
        onChangeMemberRole={onChangeMemberRole}
        onRemoveMember={onRemoveMember}
        onCreateEvent={onCreateEvent}
        onCreatePoll={onCreatePoll}
        onShare={onShare}
      />
    );
  }

  return (
    <div className="space-y-6">
      <p role="status" className="rounded-xl border border-amber-300/20 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-100">
        Le catalogue d’œuvres et la progression sont des données de démonstration locales, non synchronisées.
      </p>
      {/* Search & Filter Header */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
            Découvrir{' '}
            <span className="font-jp text-violet-300/80 text-base font-medium ml-1">発見</span>
          </h1>
          <span className="text-xs text-[#8E85A8] tabular-nums">
            {filteredWorks.length} œuvres · {filteredPortals.length} Portails
          </span>
        </div>

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#8E85A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher œuvre, Portail, studio..."
            className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl bg-[#110D1B] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394] focus:outline-none focus:border-violet-400"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#9B92B0] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label="Filtrer par univers"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {FORMAT_TABS.map((tab) => {
            const active = formatFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFormatFilter(tab)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-500/20 text-sky-100 border border-sky-400/45'
                    : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </section>

      {/* Portails des Œuvres (Découvrir, Rejoindre, Gérer) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <ToriiIcon className="w-4 h-4 text-violet-300" />
              <span>Portails des œuvres</span>
            </h2>
            <p className="text-xs text-[#8E85A8] mt-0.5">
              Communautés indépendantes dédiées chacune à une série précise
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCreatingPortal(true)}
            className="min-h-[44px] px-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Créer un Portail</span>
          </button>
        </div>

        {/* Scope switcher: All vs My Portals */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPortalScope('all')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              portalScope === 'all'
                ? 'bg-violet-500/25 text-white border border-violet-400/45'
                : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white'
            }`}
          >
            Découvrir ({portals.length})
          </button>
          <button
            type="button"
            onClick={() => setPortalScope('mine')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
              portalScope === 'mine'
                ? 'bg-violet-500/25 text-white border border-violet-400/45'
                : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white'
            }`}
          >
            Mes Portails ({portals.filter((p) => p.joined).length})
          </button>
        </div>

        {filteredPortals.length === 0 ? (
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center text-sm text-[#9B92B0]">
            Aucun Portail trouvé pour ces critères.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredPortals.map((portal) => {
              const myMember = portal.members.find((m) => m.handle === currentUserHandle);
              const canManage =
                myMember?.role === 'Créateur' ||
                myMember?.role === 'Administrateur' ||
                myMember?.role === 'Modérateur';
              const xpPct = Math.min(
                100,
                Math.round((portal.xp / Math.max(1, portal.nextLevelXp)) * 100)
              );

              return (
                <div
                  key={portal.id}
                  className="rounded-2xl bg-[#110D1B] border border-white/[0.08] overflow-hidden flex flex-col justify-between hover:border-violet-400/35 transition-colors"
                >
                  <div>
                    {/* Mini Banner */}
                    <button
                      type="button"
                      onClick={() => onSelectPortal(portal.id)}
                      className="relative h-24 w-full block text-left"
                    >
                      <SafeArtwork
                        src={portal.banner}
                        alt={portal.name}
                        title={portal.name}
                        palette={portal.accent}
                        aspectClass="h-full w-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#110D1B] via-[#110D1B]/45 to-transparent" />
                      <span className="absolute top-2.5 right-3 text-[11px] font-mono text-violet-100/90 tabular-nums">
                        Niv. {portal.level}
                      </span>
                    </button>

                    <div className="px-4 -mt-7 relative">
                      <div className="flex items-end justify-between gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => onSelectPortal(portal.id)}
                          className="w-12 h-12 rounded-xl overflow-hidden border-2 border-[#110D1B] bg-[#181326] shrink-0"
                        >
                          <SafeArtwork
                            src={portal.avatar}
                            alt={portal.name}
                            title={portal.workTitle}
                            palette={portal.accent}
                            aspectClass="w-full h-full"
                          />
                        </button>
                        {myMember ? (
                          <span className="text-[11px] font-medium text-pink-300/90">
                            {myMember.role}
                          </span>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectPortal(portal.id)}
                        className="text-left block w-full group"
                      >
                        <h3 className="font-display text-sm font-bold text-white group-hover:text-violet-200 transition-colors truncate">
                          {portal.name}
                        </h3>
                        <p className="text-xs text-[#8E85A8] truncate mt-0.5">
                          {portal.workTitle} · {portal.format} ·{' '}
                          <span className="tabular-nums">{portal.members.length} membres</span>
                        </p>
                      </button>

                      <p className="text-xs text-[#B7AED0] mt-2 line-clamp-2 leading-relaxed">
                        {portal.description}
                      </p>

                      {/* Level bar */}
                      <div className="mt-3 h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          style={{ width: `${xpPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPortal(portal.id)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-white transition-colors"
                    >
                      {canManage ? 'Ouvrir · Gérer' : 'Ouvrir le Portail'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleJoinPortal(portal.id)}
                      className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors ${
                        portal.joined
                          ? 'bg-violet-500/20 text-violet-100 border border-violet-400/40'
                          : 'bg-violet-600 hover:bg-violet-500 text-white'
                      }`}
                    >
                      {portal.joined ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Membre
                        </>
                      ) : (
                        'Rejoindre'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ToriiDivider />

      {/* Horizontal Carousel of 3:4 Vertical Covers */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">
            Œuvres à la une
          </h2>
          <span className="text-xs text-violet-300/75 font-jp">今週のおすすめ</span>
        </div>

        {filteredWorks.length === 0 ? (
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-6 text-center">
            <p className="text-sm text-[#9B92B0]">
              Aucune œuvre ne correspond à « {query} ».
            </p>
          </div>
        ) : (
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-1 px-1">
            {filteredWorks.map((work) => (
              <button
                key={work.id}
                type="button"
                onClick={() => onSelectWork(work)}
                className="group snap-start shrink-0 w-40 sm:w-44 text-left rounded-2xl bg-[#110D1B] border border-white/[0.08] hover:border-violet-400/40 overflow-hidden transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <div className="relative">
                  <SafeArtwork
                    src={work.coverImage}
                    alt={work.title}
                    title={work.title}
                    subtitle={work.japaneseTitle}
                    palette={work.coverPalette}
                    aspectClass="aspect-[3/4] w-full"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#08060E] via-[#08060E]/60 to-transparent" />
                  <span className="absolute bottom-2.5 left-3 text-[11px] font-mono text-pink-200 flex items-center gap-1 tabular-nums">
                    <Star className="w-3 h-3 fill-pink-400 text-pink-400" />
                    {work.rating}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-white truncate group-hover:text-violet-200 transition-colors">
                    {work.title}
                  </p>
                  <p className="text-xs text-[#8E85A8] truncate mt-0.5">
                    {work.format} · {work.progressLabel}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Weekly Ranking List */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-white">
          Classement de la semaine
        </h2>
        <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] divide-y divide-white/[0.06]">
          {works.map((work, idx) => (
            <button
              key={work.id}
              type="button"
              onClick={() => onSelectWork(work)}
              className="w-full min-h-[64px] px-4 py-3 flex items-center gap-3.5 text-left hover:bg-white/[0.03] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
            >
              <span className="font-mono text-sm font-semibold text-violet-300/85 w-6 tabular-nums shrink-0">
                0{idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{work.title}</p>
                <p className="text-xs text-[#8E85A8] truncate mt-0.5">
                  {work.format} · {work.genres} · {work.rating} ★
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#7C7394] shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* Create Portal Modal */}
      {creatingPortal ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCreatingPortal(false)}
        >
          <form
            onSubmit={handleCreatePortalSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#110D1B] border border-white/10 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-300" />
                <h2 className="font-display text-base font-semibold text-white">
                  Créer un nouveau Portail
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCreatingPortal(false)}
                aria-label="Fermer"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B92B0] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-portal-name" className="block text-xs text-[#A9A0C2]">
                Nom du Portail
              </label>
              <input
                id="new-portal-name"
                type="text"
                required
                value={newPortalName}
                onChange={(e) => setNewPortalName(e.target.value)}
                placeholder="Ex. : Quai d’Astral Shinkansen 09"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="new-portal-work" className="block text-xs text-[#A9A0C2]">
                  Œuvre dédiée
                </label>
                <input
                  id="new-portal-work"
                  type="text"
                  required
                  value={newPortalWork}
                  onChange={(e) => setNewPortalWork(e.target.value)}
                  placeholder="Ex. : Astral Shinkansen 09"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-portal-format" className="block text-xs text-[#A9A0C2]">
                  Format
                </label>
                <select
                  id="new-portal-format"
                  value={newPortalFormat}
                  onChange={(e) => setNewPortalFormat(e.target.value as MediaFormat)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
                >
                  {(['Anime', 'Manga', 'Webtoon', 'Light Novel'] as MediaFormat[]).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-portal-desc" className="block text-xs text-[#A9A0C2]">
                Description
              </label>
              <textarea
                id="new-portal-desc"
                rows={2}
                value={newPortalDesc}
                onChange={(e) => setNewPortalDesc(e.target.value)}
                placeholder="Présentation de votre communauté et sujets d’échange..."
                className="w-full p-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-portal-rule" className="block text-xs text-[#A9A0C2]">
                Première règle du Portail
              </label>
              <input
                id="new-portal-rule"
                type="text"
                value={newPortalRule}
                onChange={(e) => setNewPortalRule(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#A9A0C2]">Bannière visuelle</span>
              <div className="grid grid-cols-4 gap-2">
                {BANNER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setNewPortalBannerId(preset.id)}
                    className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                      newPortalBannerId === preset.id
                        ? 'bg-violet-500/25 border-violet-400 text-white'
                        : 'bg-[#181326] border-white/[0.07] text-[#9B92B0]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 text-sm font-semibold text-white"
            >
              Fonder le Portail (Rôle : Créateur)
            </button>
          </form>
        </div>
      ) : null}

      {/* Work Detail Sheet / Modal */}
      {selectedWork ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => onSelectWork(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-3xl bg-[#110D1B] border border-white/10 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-3 sm:hidden" />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-24 shrink-0 rounded-2xl overflow-hidden border border-white/10">
                    <SafeArtwork
                      src={selectedWork.coverImage}
                      alt={selectedWork.title}
                      title={selectedWork.title}
                      subtitle={selectedWork.japaneseTitle}
                      palette={selectedWork.coverPalette}
                      aspectClass="aspect-[3/4] w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-jp text-violet-300/85">
                      {selectedWork.japaneseTitle}
                    </p>
                    <h2 className="font-display text-lg font-bold text-white leading-snug mt-0.5">
                      {selectedWork.title}
                    </h2>
                    <p className="text-xs text-[#9E95B5] mt-1">
                      {selectedWork.creator} · {selectedWork.format}
                    </p>
                    <p className="text-xs text-pink-300 mt-1.5 font-mono tabular-nums">
                      {selectedWork.rating} ★ · {selectedWork.progressLabel}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectWork(null)}
                  aria-label="Fermer la fiche"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B92B0] hover:text-white hover:bg-white/[0.06] shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs text-[#8E85A8]">{selectedWork.genres}</p>
                <p className="text-sm text-[#E9E4F5] leading-relaxed">{selectedWork.synopsis}</p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(selectedWork.id)}
                  className={`flex-1 min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    selectedWork.inWatchlist
                      ? 'bg-violet-500/20 text-violet-100 border border-violet-400/45'
                      : 'bg-gradient-to-r from-violet-600 to-pink-500 text-white'
                  }`}
                >
                  {selectedWork.inWatchlist ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      Dans ma liste
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-4 h-4" />
                      Ajouter à ma liste
                    </>
                  )}
                </button>

                {portals.find((p) => p.workTitle === selectedWork.title) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const matched = portals.find((p) => p.workTitle === selectedWork.title);
                      if (matched) {
                        onSelectWork(null);
                        onSelectPortal(matched.id);
                      }
                    }}
                    className="min-h-[48px] px-4 rounded-xl bg-[#181326] hover:bg-white/[0.08] border border-white/[0.1] text-sm font-semibold text-violet-200 inline-flex items-center justify-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    Ouvrir le Portail
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
