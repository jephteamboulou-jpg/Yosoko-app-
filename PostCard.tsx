import React from 'react';
import {
  Bookmark,
  Eye,
  Heart,
  MessageSquare,
  Plus,
  Share2,
  Star,
} from 'lucide-react';
import { FeedPost } from '../types';
import { countTotalComments } from './CommentsSheet';
import { AvatarBadge, SafeArtwork, ToriiIcon } from './ToriiMotif';

const QUICK_REACTION_PRESETS = [
  { id: 'r-sugoi', label: '最高' },
  { id: 'r-emu', label: 'Ému' },
  { id: 'r-hype', label: 'Hypé' },
];

export function PostCard({
  post,
  spoilerShield,
  isSpoilerRevealed,
  onRevealSpoiler,
  onToggleLike,
  onToggleReaction,
  onToggleBookmark,
  onOpenComments,
  onVotePoll,
  onOpenPortal,
  onShare,
}: {
  post: FeedPost;
  spoilerShield: boolean;
  isSpoilerRevealed: boolean;
  onRevealSpoiler: () => void;
  onToggleLike: (postId: string) => void;
  onToggleReaction: (postId: string, reactionId: string, label: string) => void;
  onToggleBookmark: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onOpenPortal?: (portalId: string) => void;
  onShare: () => void;
}) {
  const [showReactionPicker, setShowReactionPicker] = React.useState(false);

  const isBlurred = Boolean(post.hasSpoiler && spoilerShield && !isSpoilerRevealed);
  const totalVotes = post.poll
    ? post.poll.options.reduce((sum, o) => sum + o.votes, 0)
    : 0;
  const totalComments = countTotalComments(post.comments);

  return (
    <article className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-4 sm:p-5 transition-colors hover:border-violet-400/20">
      {/* Author Header — Unboxed metadata */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarBadge
            src={post.authorAvatar}
            name={post.authorName}
            crestColor={post.authorCrestColor}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-semibold text-white truncate">
                {post.authorName}
              </span>
              <span className="text-xs text-[#8E85A8] truncate">{post.authorHandle}</span>
            </div>
            <p className="text-xs text-[#8E85A8] truncate">
              {post.timeAgo}
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="text-violet-300/90">{post.format}</span>
              {post.workTitle ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-sky-300/90">{post.workTitle}</span>
                </>
              ) : null}
            </p>
            {post.portalId && post.portalName && onOpenPortal ? (
              <button
                type="button"
                onClick={() => onOpenPortal(post.portalId!)}
                className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-pink-300/90 hover:text-pink-200 transition-colors"
              >
                <ToriiIcon className="w-3 h-3" />
                <span className="truncate">Portail · {post.portalName}</span>
              </button>
            ) : null}
          </div>
        </div>

        {post.rating ? (
          <div
            className="flex items-center gap-1 text-xs font-mono text-pink-300 shrink-0 tabular-nums"
            aria-label={`Note ${post.rating} sur 5`}
          >
            <Star className="w-3.5 h-3.5 fill-pink-400 text-pink-400" />
            <span>{post.rating}/5</span>
          </div>
        ) : (
          <span className="text-[11px] text-[#8E85A8] shrink-0 whitespace-nowrap">
            {post.kind}
          </span>
        )}
      </div>

      {/* Body + Spoiler Shield */}
      <div className="relative">
        <div className={isBlurred ? 'blur-md select-none pointer-events-none opacity-55' : ''}>
          <p className="text-[15px] text-[#EBE6F5] leading-relaxed whitespace-pre-line">
            {post.content}
          </p>

          {post.quoteHighlight ? (
            <blockquote className="mt-3.5 px-4 py-3.5 rounded-xl bg-gradient-to-br from-[#1C1430] to-[#140F22] border border-pink-400/20 bg-asanoha">
              <p className="text-sm italic text-pink-100 leading-relaxed">
                {post.quoteHighlight.excerpt}
              </p>
            </blockquote>
          ) : null}

          {post.image ? (
            <div className="mt-3.5 rounded-2xl overflow-hidden border border-white/[0.07]">
              <SafeArtwork
                src={post.image}
                alt={post.workTitle || 'Illustration'}
                title={post.workTitle || post.kind}
                aspectClass="aspect-[4/3] max-h-[340px] w-full"
              />
            </div>
          ) : null}

          {post.video ? (
            <div className="mt-3.5 rounded-2xl overflow-hidden border border-white/[0.07] bg-black">
              <video
                src={post.video}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-[420px] object-contain"
                aria-label={post.workTitle || 'Vidéo publiée'}
              />
            </div>
          ) : null}

          {post.poll ? (
            <div className="mt-3.5 space-y-2">
              <p className="text-xs font-medium text-violet-200/90">{post.poll.question}</p>
              {post.poll.options.map((opt) => {
                const hasVoted = Boolean(post.poll?.votedOptionId);
                const isChoice = post.poll?.votedOptionId === opt.id;
                const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVotePoll(post.id, opt.id)}
                    className={`relative w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left overflow-hidden transition-colors flex items-center justify-between gap-3 ${
                      isChoice
                        ? 'border-violet-400/60 bg-violet-500/15 text-white'
                        : 'border-white/[0.08] bg-[#171226] text-[#DCD5EC] hover:border-violet-400/35'
                    }`}
                  >
                    {hasVoted ? (
                      <span
                        aria-hidden="true"
                        style={{ width: `${pct}%` }}
                        className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                          isChoice ? 'bg-violet-500/30' : 'bg-white/[0.06]'
                        }`}
                      />
                    ) : null}
                    <span className="relative z-10 text-xs sm:text-sm font-medium truncate">
                      {opt.label}
                    </span>
                    {hasVoted ? (
                      <span className="relative z-10 text-xs font-mono tabular-nums text-violet-200 shrink-0">
                        {pct}%
                      </span>
                    ) : null}
                  </button>
                );
              })}
              <p className="text-[11px] text-[#8E85A8] tabular-nums">
                {totalVotes} votes · Sondage ouvert
              </p>
            </div>
          ) : null}
        </div>

        {isBlurred ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <div className="rounded-2xl bg-[#0D0A16]/95 border border-pink-400/30 px-4 py-3 shadow-xl max-w-xs">
              <p className="text-xs font-medium text-pink-200 mb-2">
                Alerte spoiler · {post.workTitle || post.format}
              </p>
              <button
                type="button"
                onClick={onRevealSpoiler}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 border border-pink-400/40 text-xs font-semibold text-pink-100 inline-flex items-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Afficher le contenu
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Interactive Reactions Strip */}
      <div className="mt-3.5 flex items-center flex-wrap gap-1.5">
        {post.reactions.map((reaction) => (
          <button
            key={reaction.id}
            type="button"
            onClick={() => onToggleReaction(post.id, reaction.id, reaction.label)}
            className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors border ${
              reaction.reacted
                ? 'bg-violet-500/20 border-violet-400/45 text-violet-100'
                : 'bg-[#171226] border-white/[0.06] text-[#9B92B0] hover:text-white hover:border-white/15'
            }`}
          >
            <span className="font-jp">{reaction.label}</span>
            <span className="font-mono text-[11px] tabular-nums">{reaction.count}</span>
          </button>
        ))}

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowReactionPicker((prev) => !prev)}
            aria-label="Ajouter une réaction"
            className="min-h-[34px] px-2 rounded-lg text-xs text-[#8E85A8] hover:text-white bg-[#171226] border border-white/[0.06] inline-flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Réagir</span>
          </button>

          {showReactionPicker ? (
            <div className="absolute left-0 bottom-10 z-20 flex items-center gap-1 p-1.5 rounded-xl bg-[#181326] border border-violet-400/30 shadow-xl">
              {QUICK_REACTION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onToggleReaction(post.id, preset.id, preset.label);
                    setShowReactionPicker(false);
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-jp text-violet-100 hover:bg-violet-500/25 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Action Bar */}
      <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-label={post.liked ? 'Retirer le j’aime' : 'Aimer cette publication'}
            className={`min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium transition-colors ${
              post.liked
                ? 'text-pink-400 bg-pink-500/10'
                : 'text-[#9B92B0] hover:text-pink-300 hover:bg-white/[0.04]'
            }`}
          >
            <Heart className={`w-4 h-4 ${post.liked ? 'fill-pink-400' : ''}`} />
            <span className="tabular-nums">{post.likes}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(post.id)}
            aria-label="Ouvrir les commentaires"
            className="min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-medium text-[#9B92B0] hover:text-sky-300 hover:bg-white/[0.04] transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{totalComments}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleBookmark(post.id)}
            aria-label={post.bookmarked ? 'Retirer des favoris' : 'Sauvegarder'}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              post.bookmarked
                ? 'text-violet-300 bg-violet-500/15'
                : 'text-[#9B92B0] hover:text-violet-200 hover:bg-white/[0.04]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${post.bookmarked ? 'fill-violet-300' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onShare}
            aria-label="Partager"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B92B0] hover:text-white hover:bg-white/[0.04] transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
