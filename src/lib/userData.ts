import { supabase } from './supabase';
import type { DraftItem, WorkItem } from '../types';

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

function integer(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isInteger(value) ? value : fallback;
}

function mapDraft(row: Row): DraftItem {
  const updatedAt = new Date(text(row.updated_at));
  return {
    id: text(row.id),
    kind: text(row.kind) as DraftItem['kind'],
    format: text(row.format) as DraftItem['format'],
    workTitle: text(row.work_title),
    content: text(row.content),
    portalId: text(row.portal_id) || undefined,
    rating: integer(row.rating) || undefined,
    hasSpoiler: row.has_spoiler === true,
    quoteExcerpt: text(row.quote_excerpt) || undefined,
    savedAt: Number.isNaN(updatedAt.getTime())
      ? 'Date inconnue'
      : updatedAt.toLocaleString('fr-FR'),
  };
}

export async function loadUserWorks(userId: string): Promise<WorkItem[]> {
  const db = client();
  const [catalogResult, progressResult] = await Promise.all([
    db.from('catalog_works').select('*').order('title'),
    db.from('user_work_progress').select('*').eq('user_id', userId),
  ]);
  if (catalogResult.error) throw new Error(catalogResult.error.message);
  if (progressResult.error) throw new Error(progressResult.error.message);

  const progressByWork = new Map(
    rows(progressResult.data).map((item) => [text(item.work_id), item])
  );
  return rows(catalogResult.data).map((work) => {
    const saved = progressByWork.get(text(work.id));
    const totalUnits = integer(work.total_units);
    const unitName = text(work.unit_name, 'ch.') as WorkItem['unitName'];
    const rating = typeof work.rating === 'number' ? work.rating.toFixed(1) : '—';
    return {
      id: text(work.id),
      title: text(work.title),
      japaneseTitle: text(work.japanese_title),
      format: text(work.format) as WorkItem['format'],
      creator: text(work.creator),
      genres: text(work.genres),
      rating,
      progressLabel: `${totalUnits} ${unitName}`,
      totalUnits,
      currentUnits: Math.min(totalUnits, integer(saved?.current_units)),
      unitName,
      synopsis: text(work.synopsis),
      coverImage: text(work.cover_image_url) || undefined,
      coverPalette: text(work.cover_palette, 'violet') as WorkItem['coverPalette'],
      inWatchlist: saved?.in_watchlist === true,
    };
  });
}

export async function saveWorkProgress(
  userId: string,
  workId: string,
  currentUnits: number,
  inWatchlist: boolean
): Promise<void> {
  const { error } = await client().from('user_work_progress').upsert(
    {
      user_id: userId,
      work_id: workId,
      current_units: currentUnits,
      in_watchlist: inWatchlist,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,work_id' }
  );
  if (error) throw new Error(error.message);
}

export async function loadDrafts(userId: string): Promise<DraftItem[]> {
  const { data, error } = await client()
    .from('post_drafts')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return rows(data).map(mapDraft);
}

export async function saveDraft(
  userId: string,
  draft: Omit<DraftItem, 'id' | 'savedAt'>,
  draftId?: string
): Promise<void> {
  const values = {
    user_id: userId,
    kind: draft.kind,
    format: draft.format,
    work_title: draft.workTitle,
    content: draft.content,
    portal_id: draft.portalId ?? null,
    rating: draft.rating ?? null,
    has_spoiler: draft.hasSpoiler ?? false,
    quote_excerpt: draft.quoteExcerpt ?? null,
    updated_at: new Date().toISOString(),
  };
  const db = client();
  const query = draftId
    ? db.from('post_drafts').update(values).eq('id', draftId).eq('user_id', userId)
    : db.from('post_drafts').insert(values);
  const { data, error } = await query.select('id').single();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Le brouillon n’a pas été enregistré.');
}

export async function deleteDraft(userId: string, draftId: string): Promise<void> {
  const { data, error } = await client()
    .from('post_drafts')
    .delete()
    .eq('id', draftId)
    .eq('user_id', userId)
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  if (!data) throw new Error('Le brouillon est introuvable ou inaccessible.');
}
