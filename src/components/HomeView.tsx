import React from 'react';
import { IMAGES } from '../data/mockData';
import { FeedPost, MediaFormat, TabId } from '../types';
import { PostCard } from './PostCard';
import { ToriiDivider, ToriiIcon } from './ToriiMotif';

const FORMAT_FILTERS: Array<'Tout' | MediaFormat> = [
  'Tout',
  'Anime',
  'Manga',
  'Webtoon',
  'Light Novel',
];

export function HomeView({
  posts,
  spoilerShield,
  revealedSpoilers,
  onRevealSpoiler,
  onToggleLike,
  onToggleReaction,
  onToggleBookmark,
  onOpenComments,
  onVotePoll,
  onOpenPortal,
  onNavigate,
  onToast,
}: {
  posts: FeedPost[];
  spoilerShield: boolean;
  revealedSpoilers: Record<string, boolean>;
  onRevealSpoiler: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleReaction: (postId: string, reactionId: string, label: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenPortal: (portalId: string) => void;
  onNavigate: (tab: TabId) => void;
  onToast: (message: string) => void;
}) {
  const [filter, setFilter] = React.useState<'Tout' | MediaFormat>('Tout');

  const filteredPosts = React.useMemo(() => {
    if (filter === 'Tout') return posts;
    return posts.filter((p) => p.format === filter);
  }, [posts, filter]);

  return (
    <div className="space-y-5">
      {/* Focal Anchor: Twilight Torii Spotlight Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-[#110D1B]">
        <div className="relative h-44 sm:h-52">
          <img
            src={IMAGES.shrineBanner}
            alt="Sanctuaire japonais au crépuscule"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08060E] via-[#08060E]/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-jp text-pink-200/90 mb-1 flex items-center gap-1.5">
                <ToriiIcon className="w-3.5 h-3.5 text-pink-300" />
                <span>今夜のハイライト · Sélection du soir</span>
              </p>
              <h1 className="font-display text-lg sm:text-xl font-bold text-white leading-snug text-balance">
                Saison d’hiver : vos coups de cœur anime &amp; webtoons
              </h1>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 text-xs font-semibold text-white whitespace-nowrap shadow-[0_4px_18px_rgba(168,85,247,0.35)] transition-transform active:scale-[0.98]"
            >
              Explorer
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Format Segmented Filter */}
      <div
        role="tablist"
        aria-label="Filtrer par format"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {FORMAT_FILTERS.map((item) => {
          const active = filter === item;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(item)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                active
                  ? 'bg-violet-500/25 text-white border border-violet-400/45 shadow-[0_0_14px_rgba(139,92,246,0.2)]'
                  : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white hover:border-white/15'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      {/* Feed List */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-8 text-center">
            <ToriiIcon className="w-8 h-8 text-violet-400/60 mx-auto mb-3" />
            <p className="font-display text-base font-semibold text-white mb-1">
              Aucune publication dans {filter}
            </p>
            <p className="text-sm text-[#9B92B0] mb-4">
              Soyez le premier à partager un avis ou un extrait dans cette catégorie.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors"
            >
              Créer une publication
            </button>
          </div>
        ) : (
          filteredPosts.map((post, index) => (
            <React.Fragment key={post.id}>
              <PostCard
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
                onShare={() => onToast('Lien copié dans le presse-papiers')}
              />
              {index === 1 ? <ToriiDivider label="門" /> : null}
            </React.Fragment>
          ))
        )}
      </div>
    </div>
  );
}
