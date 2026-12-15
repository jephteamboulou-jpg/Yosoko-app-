import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Plus,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { FeedPost, Portal, PortalRole } from '../types';
import { PostCard } from './PostCard';
import { AvatarBadge, SafeArtwork, ToriiIcon } from './ToriiMotif';

const ROLE_STYLES: Record<PortalRole, string> = {
  Créateur: 'text-pink-300',
  Administrateur: 'text-violet-300',
  Modérateur: 'text-sky-300',
  Membre: 'text-[#8E85A8]',
};

const ASSIGNABLE_ROLES: PortalRole[] = ['Administrateur', 'Modérateur', 'Membre'];

export function PortalDetailView({
  portal,
  posts,
  currentUserHandle,
  spoilerShield,
  revealedSpoilers,
  onRevealSpoiler,
  onBack,
  onToggleJoin,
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
  portal: Portal;
  posts: FeedPost[];
  currentUserHandle: string;
  spoilerShield: boolean;
  revealedSpoilers: Record<string, boolean>;
  onRevealSpoiler: (postId: string) => void;
  onBack: () => void;
  onToggleJoin: (portalId: string) => void;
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
  const [section, setSection] = React.useState<'feed' | 'events' | 'members' | 'rules' | 'manage'>(
    'feed'
  );
  const [quickPost, setQuickPost] = React.useState('');

  // Management states
  const [editName, setEditName] = React.useState(portal.name);
  const [editDesc, setEditDesc] = React.useState(portal.description);
  const [newRule, setNewRule] = React.useState('');
  const [newEventTitle, setNewEventTitle] = React.useState('');
  const [newEventDate, setNewEventDate] = React.useState('Samedi · 21h00');
  const [newEventDesc, setNewEventDesc] = React.useState('');
  const [newPollQuestion, setNewPollQuestion] = React.useState('');
  const [newPollOptA, setNewPollOptA] = React.useState('');
  const [newPollOptB, setNewPollOptB] = React.useState('');

  React.useEffect(() => {
    setEditName(portal.name);
    setEditDesc(portal.description);
  }, [portal.id, portal.name, portal.description]);

  const currentMember = portal.members.find((m) => m.handle === currentUserHandle);
  const canManage =
    currentMember?.role === 'Créateur' ||
    currentMember?.role === 'Administrateur' ||
    currentMember?.role === 'Modérateur';
  const canManageAllRoles = currentMember?.role === 'Créateur';
  const assignableRoles: PortalRole[] = canManageAllRoles
    ? ASSIGNABLE_ROLES
    : ['Membre'];

  const xpPct = Math.min(100, Math.round((portal.xp / Math.max(1, portal.nextLevelXp)) * 100));

  const handleQuickPostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPost.trim()) return;
    onCreatePortalPost(portal.id, quickPost.trim());
    setQuickPost('');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editDesc.trim()) return;
    onUpdatePortalInfo(portal.id, editName.trim(), editDesc.trim());
  };

  const handleAddRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.trim()) return;
    onAddRule(portal.id, newRule.trim());
    setNewRule('');
  };

  const handleCreateEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    onCreateEvent(
      portal.id,
      newEventTitle.trim(),
      newEventDate.trim() || 'À définir',
      newEventDesc.trim() || 'Rencontre communautaire du Portail.'
    );
    setNewEventTitle('');
    setNewEventDesc('');
  };

  const handleCreatePollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPollQuestion.trim() || !newPollOptA.trim() || !newPollOptB.trim()) return;
    onCreatePoll(portal.id, newPollQuestion.trim(), newPollOptA.trim(), newPollOptB.trim());
    setNewPollQuestion('');
    setNewPollOptA('');
    setNewPollOptB('');
  };

  return (
    <div className="space-y-5">
      {/* Top Return Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-medium text-violet-200 hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Tous les Portails</span>
        </button>

        <span className="text-xs font-jp text-violet-300/80 truncate">{portal.japaneseTitle}</span>
      </div>

      {/* Dedicated Portail Home Header */}
      <section className="rounded-3xl bg-[#110D1B] border border-white/[0.08] overflow-hidden">
        <div className="relative h-36 sm:h-44">
          <SafeArtwork
            src={portal.banner}
            alt={portal.name}
            title={portal.name}
            palette={portal.accent}
            aspectClass="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#110D1B] via-[#110D1B]/45 to-transparent" />
        </div>

        <div className="px-4 sm:px-6 pb-5 -mt-10 relative space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#110D1B] bg-[#181326] shadow-xl shrink-0">
              <SafeArtwork
                src={portal.avatar}
                alt={portal.name}
                title={portal.workTitle}
                subtitle={portal.japaneseTitle}
                palette={portal.accent}
                aspectClass="w-full h-full"
              />
            </div>

            <button
              type="button"
              onClick={() => onToggleJoin(portal.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                portal.joined
                  ? 'bg-violet-500/20 text-violet-100 border border-violet-400/45'
                  : 'bg-gradient-to-r from-violet-600 to-pink-500 text-white'
              }`}
            >
              {portal.joined ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Membre
                </>
              ) : (
                'Rejoindre le Portail'
              )}
            </button>
          </div>

          <div>
            <h1 className="font-display text-xl font-bold text-white leading-snug">
              {portal.name}
            </h1>
            <p className="text-xs text-[#8E85A8] mt-1">
              Œuvre : <span className="text-sky-300/90">{portal.workTitle}</span> ·{' '}
              <span className="text-violet-300/90">{portal.format}</span> ·{' '}
              <span className="tabular-nums">{portal.members.length} membres</span>
              {currentMember ? (
                <>
                  {' '}
                  · Rôle :{' '}
                  <span className={`font-semibold ${ROLE_STYLES[currentMember.role]}`}>
                    {currentMember.role}
                  </span>
                </>
              ) : null}
            </p>
            <p className="text-sm text-[#E2DCF2] mt-2.5 leading-relaxed">{portal.description}</p>
          </div>

          {/* Progression Level Bar */}
          <div className="pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-violet-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                Niveau {portal.level} · {portal.levelTitle}
              </span>
              <span className="font-mono text-[#9B92B0] tabular-nums">
                {portal.xp} / {portal.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
              <div
                style={{ width: `${xpPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400 transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Portail Sub-Navigation */}
      <div
        role="tablist"
        aria-label="Sections du Portail"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {[
          { id: 'feed' as const, label: `Fil (${posts.length})` },
          {
            id: 'events' as const,
            label: `Événements & Sondages (${portal.events.length + portal.polls.length})`,
          },
          { id: 'members' as const, label: `Membres (${portal.members.length})` },
          { id: 'rules' as const, label: `Règles (${portal.rules.length})` },
          ...(canManage ? [{ id: 'manage' as const, label: 'Gérer' }] : []),
        ].map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-violet-500/25 text-white border border-violet-400/45'
                  : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Section: Fil du Portail */}
      {section === 'feed' ? (
        <div className="space-y-4">
          <form
            onSubmit={handleQuickPostSubmit}
            className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-3.5 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={quickPost}
              onChange={(e) => setQuickPost(e.target.value)}
              placeholder={`Publier dans ${portal.workTitle}...`}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.07] text-sm text-white placeholder:text-[#7C7394] focus:outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              disabled={!quickPost.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 disabled:opacity-40 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Publier</span>
            </button>
          </form>

          {posts.length === 0 ? (
            <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-8 text-center">
              <ToriiIcon className="w-8 h-8 text-violet-400/50 mx-auto mb-2" />
              <p className="text-sm text-[#9B92B0]">
                Aucune publication pour l’instant dans ce Portail. Lancez le premier sujet !
              </p>
            </div>
          ) : (
            posts.map((post) => (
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
                onVotePoll={onVotePostPoll}
                onShare={onShare}
              />
            ))
          )}
        </div>
      ) : null}

      {/* Section: Événements & Sondages */}
      {section === 'events' ? (
        <div className="space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white">
              Événements du Portail
            </h2>
            {portal.events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-sky-300/90 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {ev.dateLabel} · {ev.locationLabel}
                      </span>
                    </p>
                    <h3 className="font-display text-base font-semibold text-white mt-1">
                      {ev.title}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#9B92B0] tabular-nums shrink-0">
                    {ev.participants} inscrits
                  </span>
                </div>

                <p className="text-sm text-[#D8D0EA] leading-relaxed">{ev.description}</p>

                <button
                  type="button"
                  onClick={() => onToggleAttendEvent(portal.id, ev.id)}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    ev.attending
                      ? 'bg-sky-500/20 text-sky-100 border border-sky-400/45'
                      : 'bg-violet-600 hover:bg-violet-500 text-white'
                  }`}
                >
                  {ev.attending ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Participant inscrit
                    </>
                  ) : (
                    'Participer à l’événement'
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-white">
              Sondages de la communauté
            </h2>
            {portal.polls.map((poll) => {
              const total = poll.options.reduce((s, o) => s + o.votes, 0);
              return (
                <div
                  key={poll.id}
                  className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-4 space-y-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{poll.question}</h3>
                    <span className="text-[11px] text-[#8E85A8] shrink-0">{poll.endsIn}</span>
                  </div>

                  {poll.options.map((opt) => {
                    const hasVoted = Boolean(poll.votedOptionId);
                    const isChoice = poll.votedOptionId === opt.id;
                    const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onVotePortalPoll(portal.id, poll.id, opt.id)}
                        className={`relative w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left overflow-hidden flex items-center justify-between gap-3 transition-colors ${
                          isChoice
                            ? 'border-pink-400/55 bg-pink-500/15 text-white'
                            : 'border-white/[0.08] bg-[#181326] text-[#DCD5EC] hover:border-violet-400/35'
                        }`}
                      >
                        {hasVoted ? (
                          <span
                            aria-hidden="true"
                            style={{ width: `${pct}%` }}
                            className={`absolute inset-y-0 left-0 ${
                              isChoice ? 'bg-pink-500/30' : 'bg-white/[0.06]'
                            }`}
                          />
                        ) : null}
                        <span className="relative z-10 text-xs sm:text-sm font-medium truncate">
                          {opt.label}
                        </span>
                        {hasVoted ? (
                          <span className="relative z-10 text-xs font-mono tabular-nums text-pink-200 shrink-0">
                            {pct}%
                          </span>
                        ) : null}
                      </button>
                    );
                  })}

                  <p className="text-[11px] text-[#8E85A8] tabular-nums">{total} votes</p>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Section: Membres & Rôles */}
      {section === 'members' ? (
        <section className="rounded-2xl bg-[#110D1B] border border-white/[0.07] divide-y divide-white/[0.06]">
          {portal.members.map((member) => (
            <div key={member.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarBadge
                  src={member.avatar}
                  name={member.name}
                  crestColor={member.crestColor}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{member.name}</p>
                  <p className="text-xs text-[#8E85A8] truncate">
                    {member.handle} · {member.joinedAgo}
                  </p>
                </div>
              </div>
              <span className={`text-xs font-semibold whitespace-nowrap ${ROLE_STYLES[member.role]}`}>
                {member.role}
              </span>
            </div>
          ))}
        </section>
      ) : null}

      {/* Section: Règles du Portail */}
      {section === 'rules' ? (
        <section className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 text-violet-200">
            <Shield className="w-4 h-4 text-violet-300" />
            <h2 className="font-display text-base font-semibold text-white">
              Charte du Portail
            </h2>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {portal.rules.map((rule, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <span className="font-mono text-xs text-pink-300/90 tabular-nums pt-0.5 shrink-0">
                  0{idx + 1}.
                </span>
                <p className="text-sm text-[#E2DCF2] leading-relaxed">{rule}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Section: Gérer le Portail (Créateur / Admin / Modérateur) */}
      {section === 'manage' && canManage ? (
        <div className="space-y-5">
          {/* Edit Info */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-violet-300" />
              <h2 className="font-display text-sm font-semibold text-white">
                Identité du Portail
              </h2>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="portal-edit-name" className="block text-xs text-[#9B92B0]">
                Nom du Portail
              </label>
              <input
                id="portal-edit-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="portal-edit-desc" className="block text-xs text-[#9B92B0]">
                Description
              </label>
              <textarea
                id="portal-edit-desc"
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              Enregistrer les modifications
            </button>
          </form>

          {/* Manage Roles */}
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-300" />
              <h2 className="font-display text-sm font-semibold text-white">
                Gestion des rôles &amp; membres
              </h2>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {portal.members.map((member) => (
                <div
                  key={member.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{member.name}</p>
                    <p className="text-xs text-[#8E85A8]">{member.handle}</p>
                  </div>

                  {member.role === 'Créateur' ? (
                    <span className="text-xs font-semibold text-pink-300">Créateur (Fondateur)</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      {canManageAllRoles || member.role === 'Membre' ? (
                        <select
                          aria-label={`Rôle de ${member.name}`}
                          value={member.role}
                          onChange={(e) =>
                            onChangeMemberRole(portal.id, member.id, e.target.value as PortalRole)
                          }
                          className="min-h-[40px] px-2.5 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className={`text-xs font-semibold ${ROLE_STYLES[member.role]}`}>
                          {member.role}
                        </span>
                      )}
                      {member.handle !== currentUserHandle &&
                      (canManageAllRoles || member.role === 'Membre') ? (
                        <button
                          type="button"
                          onClick={() => onRemoveMember(portal.id, member.id)}
                          aria-label={`Retirer ${member.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#181326] hover:bg-pink-500/20 text-[#9B92B0] hover:text-pink-300 border border-white/[0.06]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Manage Rules */}
          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white">Gérer les règles</h2>
            <div className="space-y-2">
              {portal.rules.map((rule, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#181326]"
                >
                  <p className="text-xs text-[#E2DCF2] leading-relaxed">
                    <span className="font-mono text-pink-300 mr-1.5">0{idx + 1}.</span>
                    {rule}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRemoveRule(portal.id, idx)}
                    aria-label="Supprimer cette règle"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8E85A8] hover:text-pink-300 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddRuleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="Ajouter une nouvelle règle..."
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white focus:outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                disabled={!newRule.trim()}
                className="min-h-[44px] px-4 rounded-xl bg-violet-600 disabled:opacity-40 text-xs font-semibold text-white inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter
              </button>
            </form>
          </div>

          {/* Add Event & Add Poll */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <form
              onSubmit={handleCreateEventSubmit}
              className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-2.5"
            >
              <h3 className="font-display text-sm font-semibold text-white">
                Créer un événement
              </h3>
              <input
                type="text"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Titre de l’événement"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <input
                type="text"
                value={newEventDate}
                onChange={(e) => setNewEventDate(e.target.value)}
                placeholder="Date et heure"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <input
                type="text"
                value={newEventDesc}
                onChange={(e) => setNewEventDesc(e.target.value)}
                placeholder="Courte description"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                disabled={!newEventTitle.trim()}
                className="w-full min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-xs font-semibold text-white"
              >
                Publier l’événement
              </button>
            </form>

            <form
              onSubmit={handleCreatePollSubmit}
              className="rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-2.5"
            >
              <h3 className="font-display text-sm font-semibold text-white">Créer un sondage</h3>
              <input
                type="text"
                value={newPollQuestion}
                onChange={(e) => setNewPollQuestion(e.target.value)}
                placeholder="Question du sondage"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <input
                type="text"
                value={newPollOptA}
                onChange={(e) => setNewPollOptA(e.target.value)}
                placeholder="Option 1"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <input
                type="text"
                value={newPollOptB}
                onChange={(e) => setNewPollOptB(e.target.value)}
                placeholder="Option 2"
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-white focus:outline-none focus:border-violet-400"
              />
              <button
                type="submit"
                disabled={!newPollQuestion.trim() || !newPollOptA.trim() || !newPollOptB.trim()}
                className="w-full min-h-[40px] rounded-xl bg-pink-600 hover:bg-pink-500 disabled:opacity-40 text-xs font-semibold text-white"
              >
                Lancer le sondage
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
