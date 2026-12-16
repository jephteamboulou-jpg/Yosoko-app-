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
import { supabase } from './lib/supabase';
import {
  createOrGetConversation,
  loadConversations,
  markConversationRead,
  searchMessageContacts,
  sendPrivateMessage,
} from './lib/messaging';
import {
  deleteDraft,
  loadDrafts,
  loadUserWorks,
  saveDraft,
  saveWorkProgress,
} from './lib/userData';
import {
  addPortalRule,
  createComment,
  createPortal,
  createPortalEvent,
  createPortalPoll,
  createPortalPost,
  createPost,
  ensureProfile,
  loadSocialData,
  removePortalMember,
  setPostFavorite,
  toggleCommentReaction,
  toggleEventParticipation,
  togglePortalMembership,
  togglePostReaction,
  updatePortal,
  updatePortalMemberRole,
  updateProfile,
  votePortalPoll,
  votePostPoll,
  deletePortalRule,
  PostPageCursor,
} from './lib/social';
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

const EMPTY_PROFILE: UserProfile = {
  name: 'Membre YŌKOSO',
  handle: '@membre',
  bio: '',
  favoriteWork: '',
  avatar: '',
  banner: '',
  following: 0,
  followers: 0,
};

export default function App() {
  const [activeTab, setActiveTab] = React.useState<TabId>('home');
  const [profile, setProfile] = React.useState<UserProfile>(EMPTY_PROFILE);
  const [userId, setUserId] = React.useState<string | null>(null);
  const [posts, setPosts] = React.useState<FeedPost[]>([]);
  const [postCursor, setPostCursor] = React.useState<PostPageCursor | null>(null);
  const [loadingMorePosts, setLoadingMorePosts] = React.useState(false);
  const [works, setWorks] = React.useState<WorkItem[]>([]);
  const [portals, setPortals] = React.useState<Portal[]>([]);
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [drafts, setDrafts] = React.useState<DraftItem[]>([]);
  const [selectedWork, setSelectedWork] = React.useState<WorkItem | null>(null);
  const [activePortalId, setActivePortalId] = React.useState<string | null>(null);
  const [activeCommentPostId, setActiveCommentPostId] = React.useState<string | null>(null);
  const [revealedSpoilers, setRevealedSpoilers] = React.useState<Record<string, boolean>>({});
  const [spoilerShield, setSpoilerShield] = React.useState(true);
  const [showMotifs, setShowMotifs] = React.useState(true);
  const [toast, setToast] = React.useState<string | null>(null);
  const [socialLoading, setSocialLoading] = React.useState(true);
  const [userDataLoading, setUserDataLoading] = React.useState(true);
  const [socialError, setSocialError] = React.useState<string | null>(null);
  const [userDataError, setUserDataError] = React.useState<string | null>(null);

  const toastTimerRef = React.useRef<number | null>(null);
  const actionLocks = React.useRef(new Set<string>());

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

  const refreshSocialData = React.useCallback(async () => {
    if (!userId) return;
    const data = await loadSocialData(userId);
    setPosts(data.posts);
    setPortals(data.portals);
    setPostCursor(data.nextPostCursor);
  }, [userId]);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) {
        setSocialLoading(false);
        setUserDataLoading(false);
        setSocialError('Connexion Supabase indisponible : les fonctions sociales sont désactivées.');
        return;
      }
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error('Session utilisateur introuvable.');
        const nextProfile = await ensureProfile(data.user.id, data.user.email, data.user.user_metadata);
        if (!active) return;
        setUserId(data.user.id);
        setProfile(nextProfile);
        const [socialResult, worksResult, draftsResult, conversationsResult] =
          await Promise.allSettled([
            loadSocialData(data.user.id),
            loadUserWorks(data.user.id),
            loadDrafts(data.user.id),
            loadConversations(data.user.id),
          ]);
        if (!active) return;
        if (socialResult.status === 'fulfilled') {
          setPosts(socialResult.value.posts);
          setPortals(socialResult.value.portals);
          setPostCursor(socialResult.value.nextPostCursor);
          setSocialError(null);
        } else {
          const message = socialResult.reason instanceof Error
            ? socialResult.reason.message
            : 'Erreur de chargement des données sociales.';
          setSocialError(`Chargement Supabase impossible : ${message}`);
        }

        const featureErrors: string[] = [];
        if (worksResult.status === 'fulfilled') setWorks(worksResult.value);
        else featureErrors.push(`Catalogue : ${worksResult.reason instanceof Error ? worksResult.reason.message : 'erreur inconnue'}`);
        if (draftsResult.status === 'fulfilled') setDrafts(draftsResult.value);
        else featureErrors.push(`Brouillons : ${draftsResult.reason instanceof Error ? draftsResult.reason.message : 'erreur inconnue'}`);
        if (conversationsResult.status === 'fulfilled') setConversations(conversationsResult.value);
        else featureErrors.push(`Messagerie : ${conversationsResult.reason instanceof Error ? conversationsResult.reason.message : 'erreur inconnue'}`);
        setUserDataError(featureErrors.length ? featureErrors.join(' · ') : null);
      } catch (error) {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'Erreur de chargement des données sociales.';
        setSocialError(`Chargement Supabase impossible : ${message}`);
      } finally {
        if (active) {
          setSocialLoading(false);
          setUserDataLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    const db = supabase;
    if (!db || !userId) return;
    const channel = db
      .channel(`private-messages-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          void loadConversations(userId)
            .then(setConversations)
            .catch((error: unknown) => {
              const message = error instanceof Error ? error.message : 'Erreur inconnue.';
              setUserDataError(`Actualisation de la messagerie impossible : ${message}`);
            });
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setUserDataError('La connexion Realtime à la messagerie a échoué.');
        }
      });
    return () => {
      void db.removeChannel(channel);
    };
  }, [userId]);

  const performSocialAction = async (lockKey: string, action: () => Promise<void>): Promise<boolean> => {
    if (!userId || actionLocks.current.has(lockKey)) return false;
    actionLocks.current.add(lockKey);
    try {
      await action();
      await refreshSocialData();
      setSocialError(null);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      setSocialError(`Action non enregistrée : ${message}`);
      triggerToast('Impossible d’enregistrer cette action.');
      return false;
    } finally {
      actionLocks.current.delete(lockKey);
    }
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab !== 'discover') {
      setActivePortalId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadMorePosts = async () => {
    if (!userId || !postCursor || loadingMorePosts) return;
    setLoadingMorePosts(true);
    try {
      const nextPage = await loadSocialData(userId, postCursor, portals);
      setPosts((current) => {
        const existingIds = new Set(current.map((post) => post.id));
        return [...current, ...nextPage.posts.filter((post) => !existingIds.has(post.id))];
      });
      setPostCursor(nextPage.nextPostCursor);
      setSocialError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      setSocialError(`Chargement des publications impossible : ${message}`);
    } finally {
      setLoadingMorePosts(false);
    }
  };

  const handleOpenPortal = (portalId: string) => {
    setActivePortalId(portalId);
    setActiveTab('discover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLike = (postId: string) => {
    void performSocialAction(`post:${postId}`, () =>
      togglePostReaction(postId, 'like', 'J’aime')
    );
  };

  const handleToggleReaction = (postId: string, reactionId: string, label: string) => {
    void performSocialAction(`post:${postId}`, () => togglePostReaction(postId, reactionId, label));
  };

  const handleToggleBookmark = (postId: string) => {
    const target = posts.find((post) => post.id === postId);
    if (!target || !userId) return;
    void performSocialAction(`favorite:${postId}`, () =>
      setPostFavorite(postId, !target.bookmarked, userId)
    );
  };

  const handleAddComment = async (postId: string, text: string): Promise<void> => {
    const saved = await performSocialAction(`comments:${postId}`, () => createComment(postId, null, text));
    if (!saved) throw new Error('Le commentaire n’a pas pu être enregistré.');
  };

  const handleAddReply = async (postId: string, commentId: string, text: string): Promise<void> => {
    const saved = await performSocialAction(`comments:${postId}`, () => createComment(postId, commentId, text));
    if (!saved) throw new Error('La réponse n’a pas pu être enregistrée.');
  };

  const handleToggleCommentLike = (postId: string, commentId: string) => {
    void performSocialAction(`comment-reaction:${commentId}`, () => toggleCommentReaction(commentId));
  };

  const handleToggleReplyLike = (postId: string, commentId: string, replyId: string) => {
    void performSocialAction(`comment-reaction:${replyId}`, () => toggleCommentReaction(replyId));
  };

  const handleVotePoll = (postId: string, optionId: string) => {
    const poll = posts.find((post) => post.id === postId)?.poll;
    if (!poll) return;
    void performSocialAction(`post-poll:${postId}`, () => votePostPoll(postId, optionId));
  };

  const handlePublishPost = async (payload: {
    kind: PostKind;
    format: MediaFormat;
    workTitle: string;
    content: string;
    portalId?: string;
    rating?: number;
    hasSpoiler: boolean;
    mediaFile?: File;
    image?: string;
    video?: string;
    quoteExcerpt?: string;
  }): Promise<void> => {
    const saved = await performSocialAction('create-post', async () => {
      await createPost(userId!, payload);
      triggerToast(payload.portalId
        ? `Publié dans ${portals.find((portal) => portal.id === payload.portalId)?.name ?? 'le Portail'}`
        : 'Publication ajoutée à ホーム');
    });
    if (!saved) throw new Error('La publication n’a pas pu être enregistrée.');
  };

  const handleCreatePortalPost = (portalId: string, text: string) => {
    const portal = portals.find((p) => p.id === portalId);
    if (!portal) return;
    void performSocialAction('create-post', async () => {
      await createPortalPost(portalId, text, portal.format, portal.workTitle);
      triggerToast('Publication ajoutée au Portail');
    });
  };

  const handleToggleJoinPortal = (portalId: string) => {
    const targetPortal = portals.find((portal) => portal.id === portalId);
    const currentMember = targetPortal?.members.find((member) => member.handle === profile.handle);
    if (targetPortal?.joined && currentMember?.role === 'Créateur') {
      triggerToast('Le créateur ne peut pas quitter son Portail.');
      return;
    }

    if (!targetPortal) return;
    void performSocialAction(`membership:${portalId}`, async () => {
      await togglePortalMembership(portalId);
      triggerToast(targetPortal.joined
        ? `Vous avez quitté ${targetPortal.name}`
        : `Vous avez rejoint ${targetPortal.name}`);
    });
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
    void performSocialAction('create-portal', async () => {
      const id = await createPortal(payload);
      setActivePortalId(id);
      triggerToast(`Portail « ${payload.name} » créé !`);
    });
  };

  const handleToggleAttendEvent = (portalId: string, eventId: string) => {
    void performSocialAction(`event:${eventId}`, () => toggleEventParticipation(eventId));
  };

  const handleVotePortalPoll = (portalId: string, pollId: string, optionId: string) => {
    void performSocialAction(`portal-poll:${pollId}`, () => votePortalPoll(pollId, optionId));
  };

  const handleUpdatePortalInfo = (portalId: string, name: string, description: string) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await updatePortal(portalId, name, description);
      triggerToast('Identité du Portail mise à jour');
    });
  };

  const handleAddRule = (portalId: string, rule: string) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await addPortalRule(portalId, rule);
      triggerToast('Règle ajoutée');
    });
  };

  const handleRemoveRule = (portalId: string, index: number) => {
    const rule = portals.find((portal) => portal.id === portalId)?.rules[index];
    if (!rule) return;
    void performSocialAction(`portal:${portalId}`, () => deletePortalRule(portalId, rule));
  };

  const handleChangeMemberRole = (portalId: string, memberId: string, role: PortalRole) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await updatePortalMemberRole(portalId, memberId, role);
      triggerToast(`Rôle mis à jour : ${role}`);
    });
  };

  const handleRemoveMember = (portalId: string, memberId: string) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await removePortalMember(portalId, memberId);
      triggerToast('Membre retiré du Portail');
    });
  };

  const handleCreateEvent = (
    portalId: string,
    title: string,
    dateLabel: string,
    description: string
  ) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await createPortalEvent(portalId, title, dateLabel, description);
      triggerToast('Événement publié dans le Portail');
    });
  };

  const handleCreatePoll = (
    portalId: string,
    question: string,
    optionA: string,
    optionB: string
  ) => {
    void performSocialAction(`portal:${portalId}`, async () => {
      await createPortalPoll(portalId, question, optionA, optionB);
      triggerToast('Sondage lancé dans le Portail');
    });
  };

  const handleSaveDraft = async (
    draft: Omit<DraftItem, 'id' | 'savedAt'>,
    draftId?: string
  ) => {
    if (!userId) throw new Error('Session utilisateur introuvable.');
    await saveDraft(userId, draft, draftId);
    setDrafts(await loadDrafts(userId));
    setUserDataError(null);
  };

  const handleDeleteDraft = async (id: string) => {
    if (!userId) throw new Error('Session utilisateur introuvable.');
    await deleteDraft(userId, id);
    setDrafts(await loadDrafts(userId));
    setUserDataError(null);
  };

  const handleUpdateProfile = async (next: Partial<UserProfile>): Promise<UserProfile> => {
    if (!userId) throw new Error('Session utilisateur introuvable.');
    const updatedProfile = await updateProfile(userId, next);
    setProfile(updatedProfile);
    setSocialError(null);
    triggerToast('Profil mis à jour');
    return updatedProfile;
  };

  const handleToggleWatchlist = async (workId: string) => {
    if (!userId) return;
    const work = works.find((item) => item.id === workId);
    if (!work) return;
    try {
      await saveWorkProgress(userId, workId, work.currentUnits, !work.inWatchlist);
      const updated = { ...work, inWatchlist: !work.inWatchlist };
      setWorks((current) => current.map((item) => item.id === workId ? updated : item));
      setSelectedWork((current) => current?.id === workId ? updated : current);
      setUserDataError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      setUserDataError(`Mise à jour de Ma Liste impossible : ${message}`);
    }
  };

  const handleIncrementWork = async (workId: string) => {
    if (!userId) return;
    const work = works.find((item) => item.id === workId);
    if (!work) return;
    const nextUnits = Math.min(work.totalUnits, work.currentUnits + 1);
    try {
      await saveWorkProgress(userId, workId, nextUnits, work.inWatchlist);
      const updated = { ...work, currentUnits: nextUnits };
      setWorks((current) => current.map((item) => item.id === workId ? updated : item));
      setSelectedWork((current) => current?.id === workId ? updated : current);
      setUserDataError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      setUserDataError(`Mise à jour de la progression impossible : ${message}`);
    }
  };

  const handleMarkRead = async (conversationId: string) => {
    if (!userId) return;
    try {
      await markConversationRead(userId, conversationId);
      setConversations(await loadConversations(userId));
      setUserDataError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.';
      setUserDataError(`Mise à jour des messages non lus impossible : ${message}`);
    }
  };

  const handleSendMessage = async (conversationId: string, text: string) => {
    if (!userId) throw new Error('Session utilisateur introuvable.');
    await sendPrivateMessage(userId, conversationId, text);
    setConversations(await loadConversations(userId));
    setUserDataError(null);
  };

  const handleSearchContacts = async (query: string) => {
    if (!userId) return [];
    return searchMessageContacts(userId, query);
  };

  const handleCreateConversation = async (contactId: string) => {
    if (!userId) throw new Error('Session utilisateur introuvable.');
    const conversationId = await createOrGetConversation(userId, contactId);
    setConversations(await loadConversations(userId));
    setUserDataError(null);
    return conversationId;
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
            {socialLoading ? (
              <p role="status" className="mb-4 rounded-xl border border-violet-300/15 bg-violet-400/[0.06] px-3 py-2 text-xs text-violet-100">
                Chargement des publications et Portails Supabase…
              </p>
            ) : null}
            {socialError ? (
              <p role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-100">
                {socialError} Vérifie que toutes les migrations du dossier <code>supabase/migrations</code> ont été appliquées.
              </p>
            ) : null}
            {userDataLoading ? (
              <p role="status" className="mb-4 rounded-xl border border-violet-300/15 bg-violet-400/[0.06] px-3 py-2 text-xs text-violet-100">
                Chargement du catalogue, de la bibliothèque, des brouillons et des conversations…
              </p>
            ) : null}
            {userDataError ? (
              <p role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-100">
                {userDataError}
              </p>
            ) : null}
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
                    onSearchContacts={handleSearchContacts}
                    onCreateConversation={handleCreateConversation}
                    loading={userDataLoading}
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
                    onUpdateProfile={handleUpdateProfile}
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
                {postCursor && ['home', 'discover', 'profile'].includes(activeTab) ? (
                  <button
                    type="button"
                    onClick={() => void handleLoadMorePosts()}
                    disabled={loadingMorePosts}
                    className="w-full min-h-[48px] mt-5 rounded-xl border border-violet-400/25 bg-violet-500/10 text-sm font-semibold text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
                  >
                    {loadingMorePosts ? 'Chargement…' : 'Charger plus de publications'}
                  </button>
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
