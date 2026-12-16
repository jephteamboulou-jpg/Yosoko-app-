import { supabase } from './supabase';
import type { ChatMessage, Conversation } from '../types';

export interface MessageContact {
  id: string;
  name: string;
  handle: string;
}

type Row = Record<string, unknown>;

function client() {
  if (!supabase) throw new Error('La connexion Supabase n’est pas configurée.');
  return supabase;
}

function rows(data: unknown): Row[] {
  return (data ?? []) as Row[];
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function timeLabel(value: unknown): string {
  const date = new Date(text(value));
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export async function loadConversations(userId: string): Promise<Conversation[]> {
  const db = client();
  const [conversationResult, readResult] = await Promise.all([
    db.from('conversations')
      .select('id,user_low_id,user_high_id,last_message_at')
      .order('last_message_at', { ascending: false, nullsFirst: false }),
    db.from('conversation_reads')
      .select('conversation_id,last_read_at')
      .eq('user_id', userId),
  ]);
  if (conversationResult.error) throw new Error(conversationResult.error.message);
  if (readResult.error) throw new Error(readResult.error.message);

  const conversationRows = rows(conversationResult.data);
  const ids = conversationRows.map((conversation) => text(conversation.id));
  if (!ids.length) return [];

  const participantIds = [...new Set(conversationRows.flatMap((conversation) => [
    text(conversation.user_low_id),
    text(conversation.user_high_id),
  ]).filter((id) => id && id !== userId))];
  const [messageResult, profileResult] = await Promise.all([
    db.from('messages')
      .select('id,conversation_id,sender_id,content,created_at')
      .in('conversation_id', ids)
      .order('created_at', { ascending: true }),
    participantIds.length
      ? db.from('profiles').select('id,handle,display_name').in('id', participantIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (messageResult.error) throw new Error(messageResult.error.message);
  if (profileResult.error) throw new Error(profileResult.error.message);

  const readAt = new Map(
    rows(readResult.data).map((read) => [text(read.conversation_id), text(read.last_read_at)])
  );
  const profiles = new Map(
    rows(profileResult.data).map((profile) => [text(profile.id), profile])
  );
  const messagesByConversation = new Map<string, ChatMessage[]>();
  const unreadByConversation = new Map<string, number>();

  for (const message of rows(messageResult.data)) {
    const conversationId = text(message.conversation_id);
    const senderId = text(message.sender_id);
    const sender = profiles.get(senderId);
    const createdAt = text(message.created_at);
    const messages = messagesByConversation.get(conversationId) ?? [];
    messages.push({
      id: text(message.id),
      sender: senderId === userId ? 'me' : 'other',
      senderName: senderId === userId ? undefined : text(sender?.display_name, 'Profil privé'),
      text: text(message.content),
      time: timeLabel(createdAt),
    });
    messagesByConversation.set(conversationId, messages);

    const lastReadAt = readAt.get(conversationId);
    const createdTimestamp = Date.parse(createdAt);
    const lastReadTimestamp = lastReadAt ? Date.parse(lastReadAt) : Number.NaN;
    if (
      senderId !== userId &&
      (!Number.isFinite(lastReadTimestamp) || createdTimestamp > lastReadTimestamp)
    ) {
      unreadByConversation.set(
        conversationId,
        (unreadByConversation.get(conversationId) ?? 0) + 1
      );
    }
  }

  return conversationRows.map((conversation) => {
    const id = text(conversation.id);
    const otherUserId = text(conversation.user_low_id) === userId
      ? text(conversation.user_high_id)
      : text(conversation.user_low_id);
    const profile = profiles.get(otherUserId);
    const handle = text(profile?.handle);
    const messages = messagesByConversation.get(id) ?? [];
    return {
      id,
      name: text(profile?.display_name, 'Profil privé'),
      handle: handle ? `@${handle}` : '',
      isGroup: false,
      crestColor: 'violet',
      statusText: handle ? `@${handle}` : 'Discussion privée',
      unread: unreadByConversation.get(id) ?? 0,
      lastTime: messages.length ? messages[messages.length - 1].time : '',
      messages,
    };
  });
}

export async function searchMessageContacts(
  userId: string,
  query: string
): Promise<MessageContact[]> {
  const term = query.trim()
    .replace(/^@/, '')
    .replace(/[^\p{L}\p{N} .'-]/gu, ' ')
    .trim()
    .slice(0, 40);
  if (!term) return [];

  const pattern = `%${term}%`;
  const { data, error } = await client()
    .from('profiles')
    .select('id,handle,display_name')
    .neq('id', userId)
    .or(`handle.ilike.${pattern},display_name.ilike.${pattern}`)
    .order('handle')
    .limit(20);
  if (error) throw new Error(error.message);
  return rows(data).map((profile) => ({
    id: text(profile.id),
    name: text(profile.display_name, 'Profil privé'),
    handle: `@${text(profile.handle)}`,
  }));
}

export async function createOrGetConversation(
  userId: string,
  contactId: string
): Promise<string> {
  if (userId === contactId) throw new Error('Impossible de créer une conversation avec soi-même.');
  const [userLowId, userHighId] = [userId, contactId].sort();
  const db = client();
  const { data: existing, error: existingError } = await db
    .from('conversations')
    .select('id')
    .eq('user_low_id', userLowId)
    .eq('user_high_id', userHighId)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (existing?.id) return text(existing.id);

  const { data, error } = await db
    .from('conversations')
    .insert({
      user_low_id: userLowId,
      user_high_id: userHighId,
      created_by: userId,
    })
    .select('id')
    .single();
  if (!error && data?.id) return text(data.id);

  if (error?.code === '23505') {
    const { data: racedConversation, error: racedError } = await db
      .from('conversations')
      .select('id')
      .eq('user_low_id', userLowId)
      .eq('user_high_id', userHighId)
      .maybeSingle();
    if (racedError) throw new Error(racedError.message);
    if (racedConversation?.id) return text(racedConversation.id);
  }
  throw new Error(error?.message ?? 'La conversation n’a pas pu être créée.');
}

export async function sendPrivateMessage(
  userId: string,
  conversationId: string,
  content: string
): Promise<void> {
  const message = content.trim();
  if (!message) throw new Error('Le message ne peut pas être vide.');
  if (message.length > 5000) throw new Error('Le message dépasse la limite de 5 000 caractères.');
  const { error } = await client().from('messages').insert({
    conversation_id: conversationId,
    sender_id: userId,
    content: message,
  });
  if (error) throw new Error(error.message);
}

export async function markConversationRead(
  userId: string,
  conversationId: string
): Promise<void> {
  const { error } = await client().from('conversation_reads').upsert(
    {
      conversation_id: conversationId,
      user_id: userId,
      last_read_at: new Date().toISOString(),
    },
    { onConflict: 'conversation_id,user_id' }
  );
  if (error) throw new Error(error.message);
}
