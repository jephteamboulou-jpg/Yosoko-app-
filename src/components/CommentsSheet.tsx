import React from 'react';
import { CornerDownRight, Heart, Send, Sparkles, X } from 'lucide-react';
import { CommentItem, FeedPost } from '../types';
import { AvatarBadge } from './ToriiMotif';

export function countTotalComments(comments: CommentItem[]): number {
  return comments.reduce((total, c) => total + 1 + c.replies.length, 0);
}

export function CommentsSheet({
  post,
  onClose,
  onAddComment,
  onAddReply,
  onToggleCommentLike,
  onToggleReplyLike,
}: {
  post: FeedPost | null;
  onClose: () => void;
  onAddComment: (postId: string, text: string) => Promise<void>;
  onAddReply: (postId: string, commentId: string, text: string) => Promise<void>;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onToggleReplyLike: (postId: string, commentId: string, replyId: string) => void;
}) {
  const [draft, setDraft] = React.useState('');
  const [replyTarget, setReplyTarget] = React.useState<{
    commentId: string;
    author: string;
    handle: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setDraft('');
    setReplyTarget(null);
    setSubmitError('');
    setSubmitting(false);
  }, [post?.id]);

  if (!post) return null;

  const totalComments = countTotalComments(post.comments);

  const handleStartReply = (comment: CommentItem) => {
    setReplyTarget({
      commentId: comment.id,
      author: comment.author,
      handle: comment.handle,
    });
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      if (replyTarget) {
        await onAddReply(post.id, replyTarget.commentId, trimmed);
        setReplyTarget(null);
      } else {
        await onAddComment(post.id, trimmed);
      }
      setDraft('');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Le message n’a pas pu être envoyé.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Commentaires sur la publication de ${post.authorName}`}
        className="w-full sm:max-w-lg max-h-[85vh] rounded-t-3xl sm:rounded-3xl bg-[#110D1B] border border-white/10 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-white truncate">
              Commentaires · {post.authorName}
            </h2>
            <p className="text-xs text-[#8E85A8] tabular-nums">
              {totalComments} message{totalComments > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les commentaires"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B92B0] hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {post.comments.length === 0 ? (
            <div className="py-10 text-center">
              <Sparkles className="w-6 h-6 text-violet-300/60 mx-auto mb-2" />
              <p className="text-sm text-[#9B92B0]">
                Aucun commentaire pour l’instant. Lancez la discussion !
              </p>
            </div>
          ) : (
            post.comments.map((comment) => (
              <div key={comment.id} className="space-y-3">
                {/* Parent Comment */}
                <div className="flex items-start gap-3">
                  <AvatarBadge
                    src={comment.avatar}
                    name={comment.author}
                    size="sm"
                    crestColor="blue"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[#8E85A8] truncate">
                      <span className="font-semibold text-white mr-1.5">{comment.author}</span>
                      <span>{comment.handle}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{comment.timeAgo}</span>
                    </p>
                    <p className="text-sm text-[#E9E4F5] mt-1 leading-relaxed">{comment.text}</p>

                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleCommentLike(post.id, comment.id)}
                        className={`min-h-[36px] px-2 rounded-lg text-xs inline-flex items-center gap-1 transition-colors ${
                          comment.liked
                            ? 'text-pink-400 bg-pink-500/10'
                            : 'text-[#8E85A8] hover:text-pink-300'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${comment.liked ? 'fill-pink-400' : ''}`} />
                        <span className="tabular-nums">{comment.likes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartReply(comment)}
                        className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-violet-300 hover:text-white hover:bg-white/[0.05] inline-flex items-center gap-1 transition-colors"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        Répondre
                      </button>
                    </div>
                  </div>
                </div>

                {/* Nested Replies */}
                {comment.replies.length > 0 ? (
                  <div className="ml-8 pl-3 border-l border-violet-400/20 space-y-3">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="flex items-start gap-2.5">
                        <AvatarBadge
                          src={reply.avatar}
                          name={reply.author}
                          size="sm"
                          crestColor="rose"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#8E85A8] truncate">
                            <span className="font-semibold text-white mr-1.5">{reply.author}</span>
                            <span>{reply.timeAgo}</span>
                          </p>
                          <p className="text-sm text-[#E2DCF2] mt-0.5 leading-relaxed">
                            {reply.text}
                          </p>
                          <button
                            type="button"
                            onClick={() => onToggleReplyLike(post.id, comment.id, reply.id)}
                            className={`mt-1 min-h-[32px] px-2 rounded-lg text-xs inline-flex items-center gap-1 transition-colors ${
                              reply.liked
                                ? 'text-pink-400 bg-pink-500/10'
                                : 'text-[#8E85A8] hover:text-pink-300'
                            }`}
                          >
                            <Heart className={`w-3 h-3 ${reply.liked ? 'fill-pink-400' : ''}`} />
                            <span className="tabular-nums">{reply.likes}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        {/* Sticky Composer */}
        <div className="border-t border-white/[0.07] bg-[#0B0814] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {replyTarget ? (
            <div className="px-4 py-2 bg-violet-500/12 border-b border-violet-400/20 flex items-center justify-between gap-2 text-xs">
              <span className="text-violet-200 truncate">
                Répondre à <strong className="text-white">{replyTarget.author}</strong> (
                {replyTarget.handle})
              </span>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-[#9B92B0] hover:text-white whitespace-nowrap shrink-0"
              >
                Annuler
              </button>
            </div>
          ) : null}

          {submitError ? <p role="alert" className="px-4 pt-3 text-xs text-rose-200">{submitError}</p> : null}
          <form onSubmit={handleSubmit} className="p-3 flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                replyTarget
                  ? `Répondre à ${replyTarget.author}...`
                  : 'Écrire un commentaire...'
              }
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white placeholder:text-[#7E7498] focus:outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              disabled={!draft.trim() || submitting}
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:from-violet-500 hover:to-pink-400 disabled:opacity-40 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-opacity"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Envoi…' : 'Envoyer'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
