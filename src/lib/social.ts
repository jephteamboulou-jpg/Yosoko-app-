import { supabase } from './supabase';
import type {
  CommentItem,
  FeedPost,
  Portal,
  PortalEvent,
  PortalMember,
  PortalPoll,
  PortalRole,
  UserProfile,
} from '../types';

type Row = Record<string, unknown>;

function client() {
  if (!supabase) throw new Error('La connexion Supabase n’est pas configurée.');
  return supabase;
}

function rows<T extends Row>(data: unknown): T[] {
  return (data ?? []) as T[];
}

function timeAgo(value: unknown): string {
  const timestamp = new Date(String(value ?? '')).getTime();
  if (!Number.isFinite(timestamp)) return 'Récemment';
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'À l’instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  return `Il y a ${Math.floor(hours / 24)} j`;
}

const text = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback);
const number = (value: unknown, fallback = 0) => (typeof value === 'number' ? value : fallback);
const bool = (value: unknown) => value === true;

function portalRoleFromDatabase(value: unknown): PortalRole {
  switch (value) {
    case 'creator': return 'Créateur';
    case 'admin': return 'Administrateur';
    case 'moderator': return 'Modérateur';
    case 'member': return 'Membre';
    default: throw new Error(`Rôle de Portail Supabase invalide : ${String(value)}`);
  }
}

function portalRoleToDatabase(role: PortalRole): string {
  switch (role) {
    case 'Créateur': return 'creator';
    case 'Administrateur': return 'admin';
    case 'Modérateur': return 'moderator';
    case 'Membre': return 'member';
  }
}

export async function ensureProfile(
  userId: string,
  email: string | undefined,
  metadata: Record<string, unknown>
): Promise<UserProfile> {
  const db = client();
  const { data: existing, error: existingError } = await db
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  let profile = existing as Row | null;
  if (!profile) {
    const displayName =
      text(metadata.display_name) ||
      text(metadata.full_name) ||
      text(metadata.name) ||
      email?.split('@')[0] ||
      'Membre YŌKOSO';
    const requestedHandle = text(metadata.handle).replace(/^@/, '').trim();
    const handle = `@${requestedHandle || `membre-${userId.slice(0, 8)}`}`;
    const profileValues = {
      id: userId,
      handle,
      display_name: displayName,
      avatar_url: text(metadata.avatar_url) || null,
    };
    const { error: insertError } = await db
      .from('profiles')
      .upsert(profileValues, { onConflict: 'id', ignoreDuplicates: true });
    if (insertError?.code === '23505' && requestedHandle) {
      const { error: fallbackError } = await db.from('profiles').upsert(
        { ...profileValues, handle: `@membre-${userId.slice(0, 8)}` },
        { onConflict: 'id', ignoreDuplicates: true }
      );
      if (fallbackError) throw new Error(fallbackError.message);
    } else if (insertError) {
      throw new Error(insertError.message);
    }
    const { data, error } = await db.from('profiles').select('*').eq('id', userId).single();
    if (error) throw new Error(error.message);
    profile = data as Row;
  }
  return mapProfile(profile);
}

export async function updateProfile(
  userId: string,
  patch: Partial<UserProfile>
): Promise<UserProfile> {
  const db = client();
  const values: Row = {
    updated_at: new Date().toISOString(),
  };
  if (patch.name !== undefined) values.display_name = patch.name;
  if (patch.handle !== undefined) values.handle = patch.handle;
  if (patch.bio !== undefined) values.bio = patch.bio;
  if (patch.favoriteWork !== undefined) values.favorite_work = patch.favoriteWork;
  if (patch.avatar !== undefined) values.avatar_url = patch.avatar;

  const { data, error } = await db
    .from('profiles')
    .update(values)
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapProfile(data as Row);
}

function mapProfile(row: Row): UserProfile {
  return {
    name: text(row.display_name, 'Membre YŌKOSO'),
    handle: text(row.handle, '@membre'),
    bio: text(row.bio),
    favoriteWork: text(row.favorite_work, 'À découvrir'),
    avatar: text(row.avatar_url),
    banner: '',
    following: 0,
    followers: 0,
  };
}

export interface PostPageCursor {
  createdAt: string;
  id: string;
}

const SOCIAL_POST_PAGE_SIZE = 20;

export async function loadSocialData(
  userId: string,
  cursor?: PostPageCursor,
  knownPortals?: Portal[]
): Promise<{
  posts: FeedPost[];
  portals: Portal[];
  nextPostCursor: PostPageCursor | null;
}> {
  const db = client();
  let postQuery = db
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(SOCIAL_POST_PAGE_SIZE + 1);
  if (cursor) {
    postQuery = postQuery.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`
    );
  }
  const { data: postData, error: postError } = await postQuery;
  if (postError) throw new Error(postError.message);
  const fetchedPosts = rows(postData);
  const hasMorePosts = fetchedPosts.length > SOCIAL_POST_PAGE_SIZE;
  const posts = fetchedPosts.slice(0, SOCIAL_POST_PAGE_SIZE);
  const lastPost = posts[posts.length - 1];
  const nextPostCursor = hasMorePosts && lastPost
    ? { createdAt: text(lastPost.created_at), id: text(lastPost.id) }
    : null;

  let portalRows: Row[] = [];
  let members: Row[] = [];
  let rules: Row[] = [];
  let events: Row[] = [];
  let eventParticipations: Row[] = [];
  let portalPolls: Row[] = [];
  let portalOptions: Row[] = [];
  let portalVotes: Row[] = [];
  let cachedPortalViews = knownPortals;

  if (!knownPortals) {
    const [
      portalData, memberData, ruleData, eventData, eventParticipationData,
      portalPollData, portalOptionData, portalVoteData,
    ] = await Promise.all([
      db.from('portals').select('*').order('created_at', { ascending: false }),
      db.from('portal_members').select('*'),
      db.from('portal_rules').select('*').order('created_at'),
      db.from('portal_events').select('*').order('created_at', { ascending: false }),
      db.from('portal_event_participations').select('*'),
      db.from('portal_polls').select('*').order('created_at', { ascending: false }),
      db.from('portal_poll_options').select('*').order('position'),
      db.from('portal_poll_votes').select('*'),
    ]);
    const portalDatasets = [
      portalData, memberData, ruleData, eventData, eventParticipationData,
      portalPollData, portalOptionData, portalVoteData,
    ];
    for (const dataset of portalDatasets) {
      if (dataset.error) throw new Error(dataset.error.message);
    }
    portalRows = rows(portalData.data);
    members = rows(memberData.data);
    rules = rows(ruleData.data);
    events = rows(eventData.data);
    eventParticipations = rows(eventParticipationData.data);
    portalPolls = rows(portalPollData.data);
    portalOptions = rows(portalOptionData.data);
    portalVotes = rows(portalVoteData.data);
  }

  const postIds = posts.map((post) => text(post.id));
  const postRelations = postIds.length
    ? await Promise.all([
      db.from('post_reactions').select('*').in('post_id', postIds),
      db.from('post_favorites').select('*').eq('user_id', userId).in('post_id', postIds),
      db.from('comments').select('*').in('post_id', postIds).order('created_at'),
      db.from('post_polls').select('*').in('post_id', postIds),
    ])
    : null;
  const [reactionData, favoriteData, commentData, postPollData] = postRelations ?? [];
  const relationDatasets = postRelations ?? [];
  for (const dataset of relationDatasets) {
    if (dataset.error) throw new Error(dataset.error.message);
  }
  const reactions = rows(reactionData?.data);
  const favorites = rows(favoriteData?.data);
  const comments = rows(commentData?.data);
  const postPolls = rows(postPollData?.data);

  const commentIds = comments.map((comment) => text(comment.id));
  const pollIds = postPolls.map((poll) => text(poll.id));
  const [commentReactionData, postOptionData, postVoteData] = await Promise.all([
    commentIds.length
      ? db.from('comment_reactions').select('*').in('comment_id', commentIds)
      : Promise.resolve(null),
    pollIds.length
      ? db.from('post_poll_options').select('*').in('poll_id', pollIds).order('position')
      : Promise.resolve(null),
    pollIds.length
      ? db.from('post_poll_votes').select('*').in('poll_id', pollIds)
      : Promise.resolve(null),
  ]);
  for (const dataset of [commentReactionData, postOptionData, postVoteData]) {
    if (dataset?.error) throw new Error(dataset.error.message);
  }
  const commentReactions = rows(commentReactionData?.data);
  const postOptions = rows(postOptionData?.data);
  const postVotes = rows(postVoteData?.data);

  const profileIds = [...new Set([
    ...portalRows.map((portal) => text(portal.creator_id)),
    ...members.map((member) => text(member.user_id)),
    ...posts.map((post) => text(post.author_id)),
    ...comments.map((comment) => text(comment.author_id)),
  ].filter(Boolean))];
  const profileData = profileIds.length
    ? await db.from('profiles').select('*').in('id', profileIds)
    : null;
  if (profileData?.error) throw new Error(profileData.error.message);
  const profiles = new Map(rows(profileData?.data).map((profile) => [text(profile.id), profile]));

  const mapMember = (member: Row): PortalMember => {
    const profile = profiles.get(text(member.user_id));
    const role = portalRoleFromDatabase(member.role);
    return {
      id: `${text(member.portal_id)}:${text(member.user_id)}`,
      name: text(profile?.display_name, 'Membre YŌKOSO'),
      handle: text(profile?.handle, '@membre'),
      avatar: text(profile?.avatar_url) || undefined,
      crestColor: 'violet',
      role,
      joinedAgo: timeAgo(member.joined_at),
    };
  };

  const mapPortalPoll = (poll: Row): PortalPoll => {
    const pollId = text(poll.id);
    const options = portalOptions.filter((option) => option.poll_id === pollId);
    const vote = portalVotes.find((item) => item.poll_id === pollId && item.user_id === userId);
    const endsAt = poll.ends_at ? new Date(String(poll.ends_at)) : null;
    const daysLeft = endsAt && Number.isFinite(endsAt.getTime())
      ? Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / 86_400_000))
      : 7;
    return {
      id: pollId,
      question: text(poll.question),
      endsIn: daysLeft === 0 ? 'Terminé' : `Reste ${daysLeft} jour${daysLeft > 1 ? 's' : ''}`,
      votedOptionId: text(vote?.option_id) || undefined,
      options: options.map((option) => ({
        id: text(option.id),
        label: text(option.label),
        votes: portalVotes.filter((item) => item.option_id === option.id).length,
      })),
    };
  };

  const portalView: Portal[] = cachedPortalViews ?? portalRows.map((portal) => {
    const portalId = text(portal.id);
    const portalMembers = members.filter((member) => member.portal_id === portalId);
    const creator = profiles.get(text(portal.creator_id));
    const mappedMembers = portalMembers.map(mapMember);
    if (!mappedMembers.some((member) => member.handle === text(creator?.handle))) {
      mappedMembers.unshift({
        id: `${portalId}:${text(portal.creator_id)}`,
        name: text(creator?.display_name, 'Créateur'),
        handle: text(creator?.handle, '@createur'),
        avatar: text(creator?.avatar_url) || undefined,
        crestColor: 'violet',
        role: 'Créateur',
        joinedAgo: 'Créateur',
      });
    }
    return {
      id: portalId,
      name: text(portal.name),
      japaneseTitle: `${text(portal.work_title)} · 門`,
      workTitle: text(portal.work_title),
      format: text(portal.format, 'Anime') as Portal['format'],
      description: text(portal.description),
      banner: text(portal.banner_url),
      avatar: text(portal.banner_url) || undefined,
      accent: text(portal.accent, 'violet') as Portal['accent'],
      level: number(portal.level, 1),
      xp: number(portal.xp),
      nextLevelXp: number(portal.next_level_xp, 500),
      levelTitle: 'Sanctuaire',
      joined: portalMembers.some((member) => member.user_id === userId),
      members: mappedMembers,
      rules: rules.filter((rule) => rule.portal_id === portalId).map((rule) => text(rule.body)),
      events: events.filter((event) => event.portal_id === portalId).map((event): PortalEvent => ({
        id: text(event.id),
        title: text(event.title),
        dateLabel: text(event.date_label),
        locationLabel: 'Événement du Portail',
        description: text(event.description),
        participants: eventParticipations.filter((item) => item.event_id === event.id).length,
        attending: eventParticipations.some((item) => item.event_id === event.id && item.user_id === userId),
      })),
      polls: portalPolls.filter((poll) => poll.portal_id === portalId).map(mapPortalPoll),
    };
  });

  const mapComment = (comment: Row, allComments: Row[]): CommentItem => {
    const author = profiles.get(text(comment.author_id));
    const commentId = text(comment.id);
    const replies = allComments.filter((reply) => reply.parent_comment_id === commentId);
    return {
      id: commentId,
      author: text(author?.display_name, 'Membre YŌKOSO'),
      handle: text(author?.handle, '@membre'),
      avatar: text(author?.avatar_url) || undefined,
      text: text(comment.body),
      timeAgo: timeAgo(comment.created_at),
      likes: commentReactions.filter((reaction) => reaction.comment_id === commentId).length,
      liked: commentReactions.some(
        (reaction) => reaction.comment_id === commentId && reaction.user_id === userId
      ),
      replies: replies.map((reply) => {
        const replyAuthor = profiles.get(text(reply.author_id));
        const replyId = text(reply.id);
        return {
          id: replyId,
          author: text(replyAuthor?.display_name, 'Membre YŌKOSO'),
          handle: text(replyAuthor?.handle, '@membre'),
          avatar: text(replyAuthor?.avatar_url) || undefined,
          text: text(reply.body),
          timeAgo: timeAgo(reply.created_at),
          likes: commentReactions.filter((reaction) => reaction.comment_id === replyId).length,
          liked: commentReactions.some(
            (reaction) => reaction.comment_id === replyId && reaction.user_id === userId
          ),
        };
      }),
    };
  };

  const postView: FeedPost[] = posts.map((post) => {
    const postId = text(post.id);
    const author = profiles.get(text(post.author_id));
    const postPoll = postPolls.find((poll) => poll.post_id === postId);
    const pollOptions = postPoll ? postOptions.filter((option) => option.poll_id === postPoll.id) : [];
    const userVote = postPoll && postVotes.find((vote) => vote.poll_id === postPoll.id && vote.user_id === userId);
    const postComments = comments.filter((comment) => comment.post_id === postId);
    const reactionRows = reactions.filter((reaction) => reaction.post_id === postId);
    const reactionIds = [...new Set(reactionRows.filter((reaction) => reaction.reaction_id !== 'like').map((reaction) => text(reaction.reaction_id)))];
    return {
      id: postId,
      portalId: text(post.portal_id) || undefined,
      portalName: portalView.find((portal) => portal.id === text(post.portal_id))?.name,
      authorName: text(author?.display_name, 'Membre YŌKOSO'),
      authorHandle: text(author?.handle, '@membre'),
      authorAvatar: text(author?.avatar_url) || undefined,
      authorCrestColor: 'violet',
      timeAgo: timeAgo(post.created_at),
      format: text(post.format, 'Anime') as FeedPost['format'],
      kind: text(post.kind, 'Publication') as FeedPost['kind'],
      workTitle: text(post.work_title) || undefined,
      rating: number(post.rating) || undefined,
      hasSpoiler: bool(post.has_spoiler),
      content: text(post.content),
      image: text(post.image_url) || undefined,
      video: text(post.video_url) || undefined,
      quoteHighlight: text(post.quote_excerpt)
        ? { excerpt: text(post.quote_excerpt), palette: 'rose' }
        : undefined,
      likes: reactionRows.filter((reaction) => reaction.reaction_id === 'like').length,
      liked: reactionRows.some((reaction) => reaction.reaction_id === 'like' && reaction.user_id === userId),
      bookmarked: favorites.some((favorite) => favorite.post_id === postId),
      reactions: reactionIds.map((reactionId) => {
        const grouped = reactionRows.filter((reaction) => reaction.reaction_id === reactionId);
        return {
          id: reactionId,
          label: text(grouped[0]?.label, reactionId),
          count: grouped.length,
          reacted: grouped.some((reaction) => reaction.user_id === userId),
        };
      }),
      comments: postComments.filter((comment) => !comment.parent_comment_id).map((comment) => mapComment(comment, postComments)),
      poll: postPoll ? {
        question: text(postPoll.question),
        votedOptionId: text(userVote?.option_id) || undefined,
        options: pollOptions.map((option) => ({
          id: text(option.id),
          label: text(option.label),
          votes: postVotes.filter((vote) => vote.option_id === option.id).length,
        })),
      } : undefined,
    };
  });

  return { posts: postView, portals: portalView, nextPostCursor };
}

export async function createPost(
  userId: string,
  payload: {
    kind: string; format: string; workTitle: string; content: string; portalId?: string;
    rating?: number; hasSpoiler: boolean; mediaFile?: File; image?: string; video?: string;
    quoteExcerpt?: string;
  }
): Promise<void> {
  const db = client();
  let mediaUrl: string | null = null;
  let videoUrl: string | null = null;
  let uploadedPath: string | null = null;
  if (payload.mediaFile) {
    const extension = payload.mediaFile.name.split('.').pop()?.toLowerCase() || 'bin';
    uploadedPath = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await db.storage.from('post-media').upload(uploadedPath, payload.mediaFile, {
      contentType: payload.mediaFile.type,
      upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message);
    const { data } = db.storage.from('post-media').getPublicUrl(uploadedPath);
    if (payload.mediaFile.type.startsWith('video/')) videoUrl = data.publicUrl;
    else mediaUrl = data.publicUrl;
  }
  const { error } = await db.rpc('create_post', {
    p_kind: payload.kind,
    p_format: payload.format,
    p_work_title: payload.workTitle,
    p_content: payload.content,
    p_portal_id: payload.portalId || null,
    p_rating: payload.rating ?? null,
    p_has_spoiler: payload.hasSpoiler,
    p_image_url: mediaUrl ?? (payload.image && !payload.image.startsWith('blob:') ? payload.image : null),
    p_video_url: videoUrl ?? (payload.video && !payload.video.startsWith('blob:') ? payload.video : null),
    p_quote_excerpt: payload.quoteExcerpt || null,
  });
  if (error) {
    if (uploadedPath) {
      const { error: cleanupError } = await db.storage.from('post-media').remove([uploadedPath]);
      if (cleanupError) {
        throw new Error(`${error.message} Le média temporaire n’a pas pu être supprimé : ${cleanupError.message}`);
      }
    }
    throw new Error(error.message);
  }
}

export async function createPortal(payload: {
  name: string; workTitle: string; format: string; description: string;
  banner: string; accent: string; firstRule: string;
}): Promise<string> {
  const { data, error } = await client().rpc('create_portal', {
    p_name: payload.name,
    p_work_title: payload.workTitle,
    p_format: payload.format,
    p_description: payload.description,
    p_banner_url: payload.banner.startsWith('blob:') ? null : payload.banner,
    p_accent: payload.accent,
    p_first_rule: payload.firstRule,
  });
  if (error) throw new Error(error.message);
  return String(data);
}

export async function createPortalPost(portalId: string, content: string, format: string, workTitle: string) {
  const { error } = await client().rpc('create_post', {
    p_kind: 'Publication', p_format: format, p_work_title: workTitle, p_content: content,
    p_portal_id: portalId, p_rating: null, p_has_spoiler: false,
    p_image_url: null, p_video_url: null, p_quote_excerpt: null,
  });
  if (error) throw new Error(error.message);
}

export async function togglePostReaction(postId: string, reactionId: string, label: string) {
  const { error } = await client().rpc('toggle_post_reaction', {
    p_post_id: postId, p_reaction_id: reactionId, p_label: label,
  });
  if (error) throw new Error(error.message);
}

export async function setPostFavorite(postId: string, shouldFavorite: boolean, userId: string) {
  const db = client();
  const query = shouldFavorite
    ? db.from('post_favorites').upsert({ post_id: postId, user_id: userId }, { onConflict: 'post_id,user_id', ignoreDuplicates: true })
    : db.from('post_favorites').delete().eq('post_id', postId).eq('user_id', userId);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export async function createComment(postId: string, parentCommentId: string | null, body: string) {
  const { error } = await client().rpc('create_comment', {
    p_post_id: postId, p_parent_comment_id: parentCommentId, p_body: body,
  });
  if (error) throw new Error(error.message);
}

export async function toggleCommentReaction(commentId: string) {
  const { error } = await client().rpc('toggle_comment_reaction', { p_comment_id: commentId });
  if (error) throw new Error(error.message);
}

export async function votePostPoll(postId: string, optionId: string) {
  const { data: poll, error: pollError } = await client()
    .from('post_polls')
    .select('id')
    .eq('post_id', postId)
    .single();
  if (pollError) throw new Error(pollError.message);
  const { error } = await client().rpc('vote_post_poll', { p_poll_id: text((poll as Row).id), p_option_id: optionId });
  if (error) throw new Error(error.message);
}

export async function togglePortalMembership(portalId: string) {
  const { error } = await client().rpc('toggle_portal_membership', { p_portal_id: portalId });
  if (error) throw new Error(error.message);
}

export async function toggleEventParticipation(eventId: string) {
  const { error } = await client().rpc('toggle_event_participation', { p_event_id: eventId });
  if (error) throw new Error(error.message);
}

export async function votePortalPoll(pollId: string, optionId: string) {
  const { error } = await client().rpc('vote_portal_poll', { p_poll_id: pollId, p_option_id: optionId });
  if (error) throw new Error(error.message);
}

export async function createPortalEvent(portalId: string, title: string, dateLabel: string, description: string) {
  const { error } = await client().rpc('create_portal_event', {
    p_portal_id: portalId, p_title: title, p_date_label: dateLabel, p_description: description,
  });
  if (error) throw new Error(error.message);
}

export async function createPortalPoll(portalId: string, question: string, optionA: string, optionB: string) {
  const { error } = await client().rpc('create_portal_poll', {
    p_portal_id: portalId, p_question: question, p_option_a: optionA, p_option_b: optionB,
  });
  if (error) throw new Error(error.message);
}

export async function updatePortal(portalId: string, name: string, description: string) {
  const { error } = await client().rpc('update_portal_info', {
    p_portal_id: portalId, p_name: name, p_description: description,
  });
  if (error) throw new Error(error.message);
}

export async function addPortalRule(portalId: string, body: string) {
  const { error } = await client().from('portal_rules').insert({ portal_id: portalId, body });
  if (error) throw new Error(error.message);
}

export async function deletePortalRule(portalId: string, body: string) {
  const { error } = await client()
    .from('portal_rules')
    .delete()
    .eq('portal_id', portalId)
    .eq('body', body)
    .select('id')
    .single();
  if (error) throw new Error(error.message);
}

export async function updatePortalMemberRole(portalId: string, memberId: string, role: PortalRole) {
  const userId = memberId.slice(memberId.indexOf(':') + 1);
  const { error } = await client().rpc('set_portal_member_role', {
    p_portal_id: portalId, p_user_id: userId, p_role: portalRoleToDatabase(role),
  });
  if (error) throw new Error(error.message);
}

export async function removePortalMember(portalId: string, memberId: string) {
  const userId = memberId.slice(memberId.indexOf(':') + 1);
  const { error } = await client()
    .from('portal_members')
    .delete()
    .eq('portal_id', portalId)
    .eq('user_id', userId)
    .select('user_id')
    .single();
  if (error) throw new Error(error.message);
}
