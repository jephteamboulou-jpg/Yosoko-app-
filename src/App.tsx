import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CommentsSheet } from './components/CommentsSheet';
import { CreateView } from './components/CreateView';
import { DiscoverView } from './components/DiscoverView';
import { HomeView } from './components/HomeView';
import { MessagesView } from './components/MessagesView';
import {
  DesktopRightPanel,
  DesktopSidebar,
  MobileBottomNav,
  MobileTopBar,
} from './components/Navigation';
import { ProfileView } from './components/ProfileView';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_DRAFTS,
  INITIAL_PORTALS,
  INITIAL_POSTS,
  INITIAL_PROFILE,
  INITIAL_WORKS,
} from './data/mockData';
import {
  Conversation,
  DraftItem,
  FeedPost,
  MediaFormat,
  Portal,
  PortalRole,
  PostKind,
  TabId,
  UserProfile,
  WorkItem,
} from './types';

const SIMULATED_REPLIES = [
  'Bien reçu ! Tu me diras ce que tu penses du prochain chapitre.',
  'Excellente remarque, j’ai hâte d’en discuter ce soir dans le salon !',
  'Complètement d’accord avec toi, la direction artistique est sublime.',
];

function applyPortalXp(portal: Portal, delta: number): Portal {
  let nextXp = portal.xp + delta;
  let nextLevel = portal.level;
  let nextThreshold = portal.nextLevelXp;
  while (nextXp >= nextThreshold) {
    nextXp -= nextThreshold;
    nextLevel += 1;
    nextThreshold = Math.round(nextThreshold * 1.25);
  }
  return {
    ...portal,
    xp: nextXp,
    level: nextLevel,
    nextLevelXp: nextThreshold,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = React.useState<TabId>('home');
  const [profile, setProfile] = React.useState<UserProfile>(INITIAL_PROFILE);
  const [posts, setPosts] = React.useState<FeedPost[]>(INITIAL_POSTS);
  const [works, setWorks] = React.useState<WorkItem[]>(INITIAL_WORKS);
  const [portals, setPortals] = React.useState<Portal[]>(INITIAL_PORTALS);
  const [conversations, setConversations] =
    React.useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [drafts, setDrafts] = React.useState<DraftItem[]>(INITIAL_DRAFTS);
  const [selectedWork, setSelectedWork] = React.useState<WorkItem | null>(null);
  const [activePortalId, setActivePortalId] = React.useState<string | null>(null);
  const [activeCommentPostId, setActiveCommentPostId] = React.useState<string | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = React.useState<Record<string, boolean>>({});
  const [spoilerShield, setSpoilerShield] = React.useState(true);
  const [showMotifs, setShowMotifs] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);

  const toastTimerRef = React.useRef<number | null>(null);

  const triggerToast = React.useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const unreadCount = React.useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unread, 0),
    [conversations]
  );

  const activeCommentPost = React.useMemo(
    () => posts.find((p) => p.id === activeCommentPostId) || null,
    [posts, activeCommentPostId]
  );

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== 'discover') {
      setActivePortalId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPortal = (portalId: string) => {
    setActivePortalId(portalId);
    setActiveTab('discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const grantPortalXp = (portalId: string | undefined, amount: number) => {
    if (!portalId) return;
    setPortals((prev) =>
      prev.map((p) => (p.id === portalId ? applyPortalXp(p, amount) : p))
    );
  };

  const handleToggleLike = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.liked;
        return {
          ...post,
          liked: nextLiked,
          likes: post.likes + (nextLiked ? 1 : -1),
        };
      })
    );
    if (target && !target.liked && target.portalId) {
      grantPortalXp(target.portalId, 10);
    }
  };

  const handleToggleReaction = (postId: string, reactionId: string, label: string) => {
    const target = posts.find((p) => p.id === postId);
    const existingReaction = target?.reactions.find((reaction) => reaction.id === reactionId);
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const exists = post.reactions.find((r) => r.id === reactionId);
        if (exists) {
          const nextReacted = !exists.reacted;
          return {
            ...post,
            reactions: post.reactions.map((r) =>
              r.id === reactionId
                ? { ...r, reacted: nextReacted, count: Math.max(0, r.count + (nextReacted ? 1 : -1)) }
                : r
            ),
          };
        }
        return {
          ...post,
          reactions: [...post.reactions, { id: reactionId, label, count: 1, reacted: true }],
        };
      })
    );
    if (target?.portalId && !existingReaction?.reacted) {
      grantPortalXp(target.portalId, 8);
    }
  };

  const handleToggleBookmark = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextBookmarked = !post.bookmarked;
        triggerToast(nextBookmarked ? 'Ajouté aux favoris' : 'Retiré des favoris');
        return { ...post, bookmarked: nextBookmarked };
      })
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: [
            ...post.comments,
            {
              id: `c-${Date.now()}`,
              author: profile.name,
              handle: profile.handle,
              avatar: profile.avatar,
              text,
              timeAgo: 'À l’instant',
              likes: 0,
              liked: false,
              replies: [],
            },
          ],
        };
      })
    );
    grantPortalXp(target?.portalId, 15);
    triggerToast('Commentaire publié');
  };

  const handleAddReply = (postId: string, commentId: string, text: string) => {
    const target = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: post.comments.map((comment) => {
            if (comment.id !== commentId) return comment;
            return {
              ...comment,
              replies: [
                ...comment.replies,
                {
                  id: `rep-${Date.now()}`,
                  author: profile.name,
                  handle: profile.handle,
                  avatar: profile.avatar,
                  text,
                  timeAgo: 'À l’instant',
                  likes: 0,
                  liked: false,
                },
              ],
            };
          }),
        };
      })
    );
    grantPortalXp(target?.portalId, 12);
    triggerToast('Réponse publiée');
  };

  const handleToggleCommentLike = (postId: string, commentId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: post.comments.map((c) => {
            if (c.id !== commentId) return c;
            const next = !c.liked;
            return { ...c, liked: next, likes: c.likes + (next ? 1 : -1) };
          }),
        };
      })
    );
  };

  const handleToggleReplyLike = (postId: string, commentId: string, replyId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: post.comments.map((c) => {
            if (c.id !== commentId) return c;
            return {
              ...c,
              replies: c.replies.map((r) => {
                if (r.id !== replyId) return r;
                const next = !r.liked;
                return { ...r, liked: next, likes: r.likes + (next ? 1 : -1) };
              }),
            };
          }),
        };
      })
    );
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId || !post.poll) return post;
        const previousChoice = post.poll.votedOptionId;
        if (previousChoice === optionId) return post;

        return {
          ...post,
          poll: {
            ...post.poll,
            votedOptionId: optionId,
            options: post.poll.options.map((opt) => {
              if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
              if (opt.id === previousChoice) return { ...opt, votes: Math.max(0, opt.votes - 1) };
              return opt;
            }),
          },
        };
      })
    );
  };

  const handlePublishPost = (payload: {
    kind: PostKind;
    format: MediaFormat;
    workTitle: string;
    content: string;
    portalId?: string;
    rating?: number;
    hasSpoiler: boolean;
    image?: string;
    video?: string;
    quoteExcerpt?: string;
  }) => {
    const matchedPortal = payload.portalId
      ? portals.find((p) => p.id === payload.portalId)
      : undefined;

    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      portalId: matchedPortal?.id,
      portalName: matchedPortal?.name,
      authorName: profile.name,
      authorHandle: profile.handle,
      authorAvatar: profile.avatar,
      authorCrestColor: 'violet',
      timeAgo: 'À l’instant',
      format: payload.format,
      kind: payload.kind,
      workTitle: payload.workTitle,
      rating: payload.rating,
      hasSpoiler: payload.hasSpoiler,
      content: payload.content,
      image: payload.image,
      video: payload.video,
      quoteHighlight: payload.quoteExcerpt
        ? { excerpt: payload.quoteExcerpt, palette: 'rose' }
        : undefined,
      likes: 1,
      liked: true,
      bookmarked: false,
      reactions: [{ id: 'r-sugoi', label: '最高', count: 1, reacted: true }],
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    if (matchedPortal) {
      grantPortalXp(matchedPortal.id, 35);
      triggerToast(`Publié dans ${matchedPortal.name}`);
    } else {
      triggerToast('Publication ajoutée à ホーム');
    }
  };

  const handleCreatePortalPost = (portalId: string, text: string) => {
    const portal = portals.find((p) => p.id === portalId);
    if (!portal) return;
    const newPost: FeedPost = {
      id: `post-${Date.now()}`,
      portalId: portal.id,
      portalName: portal.name,
      authorName: profile.name,
      authorHandle: profile.handle,
      authorAvatar: profile.avatar,
      authorCrestColor: 'violet',
      timeAgo: 'À l’instant',
      format: portal.format,
      kind: 'Publication',
      workTitle: portal.workTitle,
      content: text,
      likes: 1,
      liked: true,
      bookmarked: false,
      reactions: [{ id: 'r-sugoi', label: '最高', count: 1, reacted: true }],
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    grantPortalXp(portalId, 30);
    triggerToast('Publication ajoutée au Portail (+30 XP)');
  };

  const handleToggleJoinPortal = (portalId: string) => {
    const targetPortal = portals.find((portal) => portal.id === portalId);
    const currentMember = targetPortal?.members.find((member) => member.handle === profile.handle);
    if (targetPortal?.joined && currentMember?.role === 'Créateur') {
      triggerToast('Le créateur ne peut pas quitter son Portail.');
      return;
    }

    setPortals((prev) =>
      prev.map((portal) => {
        if (portal.id !== portalId) return portal;
        const nextJoined = !portal.joined;
        const alreadyMember = portal.members.some((m) => m.handle === profile.handle);

        const nextMembers = nextJoined
          ? alreadyMember
            ? portal.members
            : [
                ...portal.members,
                {
                  id: `pm-${Date.now()}`,
                  name: profile.name,
                  handle: profile.handle,
                  avatar: profile.avatar,
                  crestColor: 'violet' as const,
                  role: 'Membre' as const,
                  joinedAgo: 'À l’instant',
                },
              ]
          : portal.members.filter((m) => m.handle !== profile.handle);

        triggerToast(
          nextJoined ? `Vous avez rejoint ${portal.name}` : `Vous avez quitté ${portal.name}`
        );

        return {
          ...portal,
          joined: nextJoined,
          members: nextMembers,
        };
      })
    );
  };

  const handleCreatePortal = (payload: {
    name: string;
    workTitle: string;
    format: MediaFormat;
    description: string;
    banner: string;
    accent: 'violet' | 'blue' | 'rose';
    firstRule: string;
  }) => {
    const id = `portal-${Date.now()}`;
    const newPortal: Portal = {
      id,
      name: payload.name,
      japaneseTitle: `${payload.workTitle} · 門`,
      workTitle: payload.workTitle,
      format: payload.format,
      description: payload.description,
      avatar: payload.banner,
      banner: payload.banner,
      accent: payload.accent,
      level: 1,
      xp: 120,
      nextLevelXp: 500,
      levelTitle: 'Nouveau Sanctuaire',
      joined: true,
      members: [
        {
          id: `pm-${Date.now()}`,
          name: profile.name,
          handle: profile.handle,
          avatar: profile.avatar,
          crestColor: 'violet',
          role: 'Créateur',
          joinedAgo: 'Fondatrice',
        },
      ],
      rules: [payload.firstRule],
      events: [],
      polls: [],
    };
    setPortals((prev) => [newPortal, ...prev]);
    setActivePortalId(id);
    triggerToast(`Portail « ${payload.name} » créé !`);
  };

  const handleToggleAttendEvent = (portalId: string, eventId: string) => {
    const event = portals
      .find((portal) => portal.id === portalId)
      ?.events.find((item) => item.id === eventId);
    const awardXp = Boolean(event && !event.attending && !event.xpAwarded);

    setPortals((prev) =>
      prev.map((portal) => {
        if (portal.id !== portalId) return portal;
        const updated = {
          ...portal,
          events: portal.events.map((ev) => {
            if (ev.id !== eventId) return ev;
            const next = !ev.attending;
            return {
              ...ev,
              attending: next,
              participants: Math.max(0, ev.participants + (next ? 1 : -1)),
              xpAwarded: ev.xpAwarded || awardXp,
            };
          }),
        };
        return awardXp ? applyPortalXp(updated, 20) : updated;
      })
    );
    triggerToast(awardXp ? 'Participation mise à jour (+20 XP)' : 'Participation mise à jour');
  };

  const handleVotePortalPoll = (portalId: string, pollId: string, optionId: string) => {
    const poll = portals
      .find((portal) => portal.id === portalId)
      ?.polls.find((item) => item.id === pollId);
    const awardXp = Boolean(
      poll && !poll.votedOptionId && poll.options.some((option) => option.id === optionId)
    );

    setPortals((prev) =>
      prev.map((portal) => {
        if (portal.id !== portalId) return portal;
        const updated = {
          ...portal,
          polls: portal.polls.map((poll) => {
            if (poll.id !== pollId) return poll;
            const prevChoice = poll.votedOptionId;
            if (prevChoice === optionId) return poll;
            return {
              ...poll,
              votedOptionId: optionId,
              options: poll.options.map((o) => {
                if (o.id === optionId) return { ...o, votes: o.votes + 1 };
                if (o.id === prevChoice) return { ...o, votes: Math.max(0, o.votes - 1) };
                return o;
              }),
            };
          }),
        };
        return awardXp ? applyPortalXp(updated, 15) : updated;
      })
    );
  };

  const handleUpdatePortalInfo = (portalId: string, name: string, description: string) => {
    setPortals((prev) =>
      prev.map((p) => (p.id === portalId ? { ...p, name, description } : p))
    );
    triggerToast('Identité du Portail mise à jour');
  };

  const handleAddRule = (portalId: string, rule: string) => {
    setPortals((prev) =>
      prev.map((p) => (p.id === portalId ? { ...p, rules: [...p.rules, rule] } : p))
    );
    triggerToast('Règle ajoutée');
  };

  const handleRemoveRule = (portalId: string, index: number) => {
    setPortals((prev) =>
      prev.map((p) =>
        p.id === portalId ? { ...p, rules: p.rules.filter((_, idx) => idx !== index) } : p
      )
    );
  };

  const handleChangeMemberRole = (portalId: string, memberId: string, role: PortalRole) => {
    setPortals((prev) =>
      prev.map((p) =>
        p.id === portalId
          ? {
              ...p,
              members: p.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
            }
          : p
      )
    );
    triggerToast(`Rôle mis à jour : ${role}`);
  };

  const handleRemoveMember = (portalId: string, memberId: string) => {
    setPortals((prev) =>
      prev.map((p) =>
        p.id === portalId
          ? { ...p, members: p.members.filter((m) => m.id !== memberId) }
          : p
      )
    );
    triggerToast('Membre retiré du Portail');
  };

  const handleCreateEvent = (
    portalId: string,
    title: string,
    dateLabel: string,
    description: string
  ) => {
    setPortals((prev) =>
      prev.map((p) =>
        p.id === portalId
          ? applyPortalXp(
              {
                ...p,
                events: [
                  {
                    id: `ev-${Date.now()}`,
                    title,
                    dateLabel,
                    locationLabel: 'Événement du Portail',
                    description,
                    participants: 1,
                    attending: true,
                  },
                  ...p.events,
                ],
              },
              25
            )
          : p
      )
    );
    triggerToast('Événement publié dans le Portail');
  };

  const handleCreatePoll = (
    portalId: string,
    question: string,
    optionA: string,
    optionB: string
  ) => {
    setPortals((prev) =>
      prev.map((p) =>
        p.id === portalId
          ? applyPortalXp(
              {
                ...p,
                polls: [
                  {
                    id: `pp-${Date.now()}`,
                    question,
                    endsIn: 'Reste 7 jours',
                    options: [
                      { id: `opt-a-${Date.now()}`, label: optionA, votes: 0 },
                      { id: `opt-b-${Date.now()}`, label: optionB, votes: 0 },
                    ],
                  },
                  ...p.polls,
                ],
              },
              20
            )
          : p
      )
    );
    triggerToast('Sondage lancé dans le Portail');
  };

  const handleSaveDraft = (draft: Omit<DraftItem, 'id' | 'savedAt'>) => {
    setDrafts((prev) => [
      {
        ...draft,
        id: `draft-${Date.now()}`,
        savedAt: 'À l’instant',
      },
      ...prev,
    ]);
  };

  const handleDeleteDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleToggleWatchlist = (workId: string) => {
    setWorks((prev) =>
      prev.map((w) => {
        if (w.id !== workId) return w;
        const next = !w.inWatchlist;
        triggerToast(next ? `${w.title} ajouté à Ma Liste` : `${w.title} retiré de Ma Liste`);
        const updated = { ...w, inWatchlist: next };
        if (selectedWork?.id === workId) {
          setSelectedWork(updated);
        }
        return updated;
      })
    );
  };

  const handleIncrementWork = (workId: string) => {
    setWorks((prev) =>
      prev.map((w) => {
        if (w.id !== workId) return w;
        const nextUnits = Math.min(w.totalUnits, w.currentUnits + 1);
        return { ...w, currentUnits: nextUnits };
      })
    );
  };

  const handleMarkRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unread: 0 } : c))
    );
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          unread: 0,
          lastTime: timeLabel,
          messages: [
            ...conv.messages,
            {
              id: `msg-${Date.now()}`,
              sender: 'me',
              text,
              time: timeLabel,
            },
          ],
        };
      })
    );

    window.setTimeout(() => {
      const reply = SIMULATED_REPLIES[Math.floor(Math.random() * SIMULATED_REPLIES.length)];
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            messages: [
              ...conv.messages,
              {
                id: `reply-${Date.now()}`,
                sender: 'other',
                senderName: conv.isGroup ? 'Kaito_Reads' : undefined,
                text: reply,
                time: timeLabel,
              },
            ],
          };
        })
      );
    }, 650);
  };

  const handleShare = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'YŌKOSO', url: window.location.href });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        throw new Error('Partage et presse-papiers indisponibles.');
      }
      await navigator.clipboard.writeText(window.location.href);
      triggerToast('Lien copié dans le presse-papiers');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      triggerToast('Impossible de partager le lien depuis ce navigateur.');
    }
  };

  const handleOpenWorkFromAnywhere = (work: WorkItem) => {
    setSelectedWork(work);
    setActivePortalId(null);
    setActiveTab('discover');
  };

  return (
    <div
      className={`min-h-screen bg-[#08060E] text-[#F5F2FA] relative ${
        showMotifs ? 'bg-seigaiha' : ''
      }`}
    >
      {/* Subtle Ambient Deep Violet & Rose Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-violet-700/12 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-pink-600/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 w-96 h-72 rounded-full bg-sky-600/8 blur-[120px]" />
      </div>

      {/* App Shell: Responsive Android Mobile -> Desktop Multi-Column */}
      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row max-w-7xl mx-auto">
        <DesktopSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          unreadCount={unreadCount}
          userAvatar={profile.avatar}
          userName={profile.name}
          userHandle={profile.handle}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <MobileTopBar
            activeTab={activeTab}
            onNavigate={handleSelectTab}
            userAvatar={profile.avatar}
            userName={profile.name}
          />

          <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-4 pb-24 lg:py-7 lg:px-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'home' ? (
                  <HomeView
                    posts={posts}
                    spoilerShield={spoilerShield}
                    revealedSpoilers={revealedSpoilers}
                    onRevealSpoiler={(postId) =>
                      setRevealedSpoilers((prev) => ({ ...prev, [postId]: true }))
                    }
                    onToggleLike={handleToggleLike}
                    onToggleReaction={handleToggleReaction}
                    onToggleBookmark={handleToggleBookmark}
                    onOpenComments={(postId) => setActiveCommentPostId(postId)}
                    onVotePoll={handleVotePoll}
                    onOpenPortal={handleOpenPortal}
                    onNavigate={handleSelectTab}
                    onShare={handleShare}
                  />
                ) : null}

                {activeTab === 'discover' ? (
                  <DiscoverView
                    works={works}
                    portals={portals}
                    posts={posts}
                    currentUserHandle={profile.handle}
                    selectedWork={selectedWork}
                    activePortalId={activePortalId}
                    spoilerShield={spoilerShield}
                    revealedSpoilers={revealedSpoilers}
                    onRevealSpoiler={(postId) =>
                      setRevealedSpoilers((prev) => ({ ...prev, [postId]: true }))
                    }
                    onSelectWork={setSelectedWork}
                    onSelectPortal={setActivePortalId}
                    onToggleWatchlist={handleToggleWatchlist}
                    onToggleJoinPortal={handleToggleJoinPortal}
                    onCreatePortal={handleCreatePortal}
                    onCreatePortalPost={handleCreatePortalPost}
                    onToggleLike={handleToggleLike}
                    onToggleReaction={handleToggleReaction}
                    onToggleBookmark={handleToggleBookmark}
                    onOpenComments={(postId) => setActiveCommentPostId(postId)}
                    onVotePostPoll={handleVotePoll}
                    onToggleAttendEvent={handleToggleAttendEvent}
                    onVotePortalPoll={handleVotePortalPoll}
                    onUpdatePortalInfo={handleUpdatePortalInfo}
                    onAddRule={handleAddRule}
                    onRemoveRule={handleRemoveRule}
                    onChangeMemberRole={handleChangeMemberRole}
                    onRemoveMember={handleRemoveMember}
                    onCreateEvent={handleCreateEvent}
                    onCreatePoll={handleCreatePoll}
                    onShare={handleShare}
                  />
                ) : null}

                {activeTab === 'create' ? (
                  <CreateView
                    drafts={drafts}
                    portals={portals}
                    onPublish={handlePublishPost}
                    onSaveDraft={handleSaveDraft}
                    onDeleteDraft={handleDeleteDraft}
                    onToast={triggerToast}
                  />
                ) : null}

                {activeTab === 'messages' ? (
                  <MessagesView
                    conversations={conversations}
                    onSendMessage={handleSendMessage}
                    onMarkRead={handleMarkRead}
                  />
                ) : null}

                {activeTab === 'profile' ? (
                  <ProfileView
                    profile={profile}
                    posts={posts}
                    works={works}
                    portals={portals}
                    spoilerShield={spoilerShield}
                    showMotifs={showMotifs}
                    revealedSpoilers={revealedSpoilers}
                    onRevealSpoiler={(postId) =>
                      setRevealedSpoilers((prev) => ({ ...prev, [postId]: true }))
                    }
                    onUpdateProfile={(next) => {
                      setProfile((prev) => ({ ...prev, ...next }));
                      triggerToast('Profil mis à jour');
                    }}
                    onIncrementWork={handleIncrementWork}
                    onToggleSpoilerShield={() => setSpoilerShield((s) => !s)}
                    onToggleMotifs={() => setShowMotifs((m) => !m)}
                    onSelectWork={handleOpenWorkFromAnywhere}
                    onOpenPortal={handleOpenPortal}
                    onToggleLike={handleToggleLike}
                    onToggleReaction={handleToggleReaction}
                    onToggleBookmark={handleToggleBookmark}
                    onOpenComments={(postId) => setActiveCommentPostId(postId)}
                    onVotePoll={handleVotePoll}
                    onShare={handleShare}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <DesktopRightPanel
          works={works}
          onOpenDiscover={() => handleSelectTab('discover')}
          onSelectWork={handleOpenWorkFromAnywhere}
        />
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unreadCount={unreadCount}
      />

      {/* Global Interactive Comments & Replies Drawer */}
      <CommentsSheet
        post={activeCommentPost}
        onClose={() => setActiveCommentPostId(null)}
        onAddComment={handleAddComment}
        onAddReply={handleAddReply}
        onToggleCommentLike={handleToggleCommentLike}
        onToggleReplyLike={handleToggleReplyLike}
      />

      {/* Non-intrusive Feedback Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            role="status"
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#1C162E]/95 border border-violet-400/40 text-xs font-medium text-white shadow-[0_8px_30px_rgba(0,0,0,0.6)] whitespace-nowrap"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
