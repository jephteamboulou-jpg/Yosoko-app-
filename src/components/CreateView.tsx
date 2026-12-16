import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Palette,
  Send,
  Trash2,
  Video,
  X,
  EyeOff,
} from 'lucide-react';
import { DraftItem, MediaFormat, Portal, PostKind } from '../types';

type CreateMode = 'menu' | 'publication' | 'video' | 'literature' | 'drawing';
type SelectedMedia = { type: 'image' | 'video'; url: string; name: string; file: File };

const FORMATS: MediaFormat[] = ['Anime', 'Manga', 'Webtoon', 'Light Novel'];

const MODE_DETAILS: Record<Exclude<CreateMode, 'menu'>, { title: string; description: string; kind: PostKind }> = {
  publication: { title: 'Publication', description: 'Partage une idée, une image ou une discussion.', kind: 'Publication' },
  video: { title: 'Vidéo', description: 'Partage un AMV, un edit ou un montage.', kind: 'Vidéo' },
  literature: { title: 'Littérature', description: 'Publie un extrait ou un chapitre de ton histoire.', kind: 'Extrait LN' },
  drawing: { title: 'Dessin', description: 'Présente un fanart ou une illustration.', kind: 'Fanart' },
};

export function CreateView({
  drafts,
  portals,
  onPublish,
  onSaveDraft,
  onDeleteDraft,
  onToast,
}: {
  drafts: DraftItem[];
  portals: Portal[];
  onPublish: (payload: {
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
  }) => Promise<void>;
  onSaveDraft: (
    draft: Omit<DraftItem, 'id' | 'savedAt'>,
    draftId?: string
  ) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onToast: (message: string) => void;
}) {
  const [mode, setMode] = React.useState<CreateMode>('menu');
  const [kind, setKind] = React.useState<PostKind>('Publication');
  const [format, setFormat] = React.useState<MediaFormat>('Anime');
  const [portalId, setPortalId] = React.useState('');
  const [workTitle, setWorkTitle] = React.useState('');
  const [content, setContent] = React.useState('');
  const [quoteExcerpt, setQuoteExcerpt] = React.useState('');
  const [rating, setRating] = React.useState(5);
  const [hasSpoiler, setHasSpoiler] = React.useState(false);
  const [selectedMedia, setSelectedMedia] = React.useState<SelectedMedia | null>(null);
  const [justPublished, setJustPublished] = React.useState(false);
  const [mediaError, setMediaError] = React.useState('');
  const [publishing, setPublishing] = React.useState(false);
  const [savingDraft, setSavingDraft] = React.useState(false);
  const [deletingDraftId, setDeletingDraftId] = React.useState<string | null>(null);
  const [draftError, setDraftError] = React.useState('');
  const [editingDraftId, setEditingDraftId] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const joinedPortals = portals.filter((portal) => portal.joined);

  const openMode = (nextMode: Exclude<CreateMode, 'menu'>) => {
    setMode(nextMode);
    setEditingDraftId(null);
    setKind(MODE_DETAILS[nextMode].kind);
    setSelectedMedia(null);
    setMediaError('');
    setContent('');
    setQuoteExcerpt('');
    setHasSpoiler(false);
  };

  const handleSelectPortal = (nextPortalId: string) => {
    setPortalId(nextPortalId);
    const portal = portals.find((item) => item.id === nextPortalId);
    if (portal) {
      setFormat(portal.format);
      setWorkTitle(portal.workTitle);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setMediaError('');

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setMediaError('Choisis une image ou une vidéo compatible.');
      event.target.value = '';
      return;
    }
    if (mode === 'video' && !isVideo) {
      setMediaError('Sélectionne un fichier vidéo.');
      event.target.value = '';
      return;
    }
    if (mode === 'drawing' && !isImage) {
      setMediaError('Sélectionne une image pour ton dessin.');
      event.target.value = '';
      return;
    }

    const url = URL.createObjectURL(file);
    if (isVideo) {
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => {
        if (!Number.isFinite(probe.duration) || probe.duration > 60) {
          URL.revokeObjectURL(url);
          setMediaError('La vidéo doit durer 1 minute maximum.');
          event.target.value = '';
          return;
        }
        setSelectedMedia({ type: 'video', url, name: file.name, file });
      };
      probe.onerror = () => {
        URL.revokeObjectURL(url);
        setMediaError('Impossible de lire cette vidéo. Essaie un autre fichier.');
        event.target.value = '';
      };
      probe.src = url;
    } else {
      setSelectedMedia({ type: 'image', url, name: file.name, file });
    }
  };

  const removeMedia = () => {
    if (selectedMedia) URL.revokeObjectURL(selectedMedia.url);
    setSelectedMedia(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!content.trim() && !selectedMedia && !quoteExcerpt.trim()) {
      onToast('Ajoute un texte ou un fichier avant de publier.');
      return;
    }
    if (mode === 'video' && selectedMedia?.type !== 'video') {
      setMediaError('Ajoute une vidéo avant de publier.');
      return;
    }
    if (mode === 'drawing' && selectedMedia?.type !== 'image') {
      setMediaError('Ajoute ton illustration avant de publier.');
      return;
    }

    setPublishing(true);
    setMediaError('');
    try {
      await onPublish({
        kind,
        format,
        workTitle: workTitle.trim() || format,
        content: content.trim(),
        portalId: portalId || undefined,
        rating: kind === 'Critique' ? rating : undefined,
        hasSpoiler,
        mediaFile: selectedMedia?.file,
        image: selectedMedia?.type === 'image' ? selectedMedia.url : undefined,
        video: selectedMedia?.type === 'video' ? selectedMedia.url : undefined,
        quoteExcerpt: kind === 'Extrait LN' && quoteExcerpt.trim() ? quoteExcerpt.trim() : undefined,
      });
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'La publication n’a pas pu être enregistrée.');
      return;
    } finally {
      setPublishing(false);
    }

    if (editingDraftId) {
      try {
        await onDeleteDraft(editingDraftId);
      } catch (error) {
        setDraftError(
          error instanceof Error
            ? `Publication réussie, mais le brouillon n’a pas été supprimé : ${error.message}`
            : 'Publication réussie, mais le brouillon n’a pas été supprimé.'
        );
      }
    }
    setEditingDraftId(null);
    if (selectedMedia) URL.revokeObjectURL(selectedMedia.url);
    setSelectedMedia(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setContent('');
    setQuoteExcerpt('');
    setHasSpoiler(false);
    setJustPublished(true);
    onToast('Publication ajoutée au flux.');
    window.setTimeout(() => setJustPublished(false), 3000);
    setMode('menu');
  };

  const handleSaveDraft = async () => {
    if (!content.trim()) {
      onToast('Écris quelques mots avant d’enregistrer un brouillon.');
      return;
    }
    if (selectedMedia) {
      setDraftError('Les pièces jointes ne sont pas prises en charge dans les brouillons.');
      return;
    }
    setSavingDraft(true);
    setDraftError('');
    try {
      await onSaveDraft({
        kind,
        format,
        workTitle: workTitle.trim(),
        portalId: portalId || undefined,
        content: content.trim(),
        rating: kind === 'Critique' ? rating : undefined,
        hasSpoiler,
        quoteExcerpt: quoteExcerpt.trim() || undefined,
      }, editingDraftId ?? undefined);
      setEditingDraftId(null);
      setContent('');
      setQuoteExcerpt('');
      setHasSpoiler(false);
      onToast('Brouillon enregistré dans Supabase.');
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : 'Le brouillon n’a pas pu être enregistré.');
    } finally {
      setSavingDraft(false);
    }
  };

  const loadDraft = (draft: DraftItem) => {
    setKind(draft.kind);
    setFormat(draft.format);
    setWorkTitle(draft.workTitle);
    setPortalId(draft.portalId || '');
    setContent(draft.content);
    setRating(draft.rating ?? 5);
    setHasSpoiler(draft.hasSpoiler ?? false);
    setQuoteExcerpt(draft.quoteExcerpt ?? '');
    setMode(
      draft.kind === 'Vidéo'
        ? 'video'
        : draft.kind === 'Fanart'
          ? 'drawing'
          : draft.kind === 'Extrait LN'
            ? 'literature'
            : 'publication'
    );
    setEditingDraftId(draft.id);
    onToast('Brouillon chargé.');
  };

  const currentMode = mode === 'menu' ? null : MODE_DETAILS[mode];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
          Créer <span className="font-jp text-pink-300/85 text-base font-medium ml-1">創作</span>
        </h1>
        <p className="text-xs text-[#9B92B0] mt-1">
          {mode === 'menu' ? 'Qu’est-ce que tu veux partager ?' : currentMode?.description}
        </p>
      </div>

      {justPublished ? (
        <div className="rounded-2xl bg-violet-500/15 border border-violet-400/30 p-3 flex items-center gap-2 text-sm text-violet-100">
          <CheckCircle2 className="w-5 h-5 text-sky-300" />
          Ta création a été publiée.
        </div>
      ) : null}
      {draftError ? (
        <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[0.08] px-3 py-2 text-xs text-rose-100">
          {draftError}
        </p>
      ) : null}

      {mode === 'menu' ? (
        <div className="grid grid-cols-2 gap-3">
          {([
            { id: 'publication' as const, title: 'Publication', detail: 'Texte et images', Icon: ImageIcon },
            { id: 'video' as const, title: 'Vidéo', detail: 'AMV, edits, montages', Icon: Video },
            { id: 'literature' as const, title: 'Littérature', detail: 'Histoires et chapitres', Icon: BookOpen },
            { id: 'drawing' as const, title: 'Dessin', detail: 'Fanarts et illustrations', Icon: Palette },
          ]).map(({ id, title, detail, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => openMode(id)}
              className="min-h-[132px] rounded-2xl bg-[#110D1B] border border-white/[0.08] p-4 text-left hover:border-violet-400/45 hover:bg-violet-500/[0.08] transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-200 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" />
              </span>
              <span className="block text-sm font-semibold text-white">{title}</span>
              <span className="block text-[11px] text-[#9B92B0] mt-1">{detail}</span>
            </button>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-3xl bg-[#110D1B] border border-white/[0.08] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setMode('menu')} className="inline-flex items-center gap-2 text-xs text-violet-200 hover:text-white">
              <ArrowLeft className="w-4 h-4" /> Tous les choix
            </button>
            <span className="text-xs text-[#9B92B0]">{currentMode?.title}</span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="portal-dest-select" className="block text-xs font-medium text-[#A9A0C2]">Publier dans</label>
            <select id="portal-dest-select" value={portalId} onChange={(e) => handleSelectPortal(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white">
              <option value="">Flux général</option>
              {joinedPortals.map((portal) => <option key={portal.id} value={portal.id}>Portail · {portal.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="format-select" className="block text-xs font-medium text-[#A9A0C2]">Univers</label>
              <select id="format-select" value={format} onChange={(e) => setFormat(e.target.value as MediaFormat)} className="w-full min-h-[44px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white">
                {FORMATS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="work-title-input" className="block text-xs font-medium text-[#A9A0C2]">Œuvre (facultatif)</label>
              <input id="work-title-input" value={workTitle} onChange={(e) => setWorkTitle(e.target.value)} placeholder="Ex. : Naruto" className="w-full min-h-[44px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394]" />
            </div>
          </div>

          {mode === 'publication' ? (
            <div className="space-y-1.5">
              <label htmlFor="publication-kind" className="block text-xs font-medium text-[#A9A0C2]">Type</label>
              <select id="publication-kind" value={kind} onChange={(e) => setKind(e.target.value as PostKind)} className="w-full min-h-[44px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white">
                <option value="Publication">Publication</option>
                <option value="Critique">Critique</option>
              </select>
            </div>
          ) : null}

          {kind === 'Critique' ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#A9A0C2]">Note : {rating}/5</label>
              <input type="range" min="1" max="5" value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full accent-violet-400" />
            </div>
          ) : null}

          {mode === 'literature' ? (
            <div className="space-y-1.5">
              <label htmlFor="quote-input" className="block text-xs font-medium text-[#A9A0C2]">Extrait à mettre en avant (facultatif)</label>
              <input id="quote-input" value={quoteExcerpt} onChange={(e) => setQuoteExcerpt(e.target.value)} placeholder="Une phrase de ton histoire…" className="w-full min-h-[44px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394]" />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="post-content" className="block text-xs font-medium text-[#A9A0C2]">
              {mode === 'video' ? 'Description de la vidéo' : mode === 'literature' ? 'Ton texte' : mode === 'drawing' ? 'Légende' : 'Ton message'}
            </label>
            <textarea id="post-content" rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Écris quelque chose…" className="w-full p-3.5 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394] resize-y" />
          </div>

          <div className="space-y-2">
            <input ref={fileInputRef} type="file" accept={mode === 'video' ? 'video/*' : mode === 'drawing' ? 'image/*' : 'image/*,video/*'} onChange={handleFileChange} className="hidden" />
            {selectedMedia ? (
              <div className="rounded-xl overflow-hidden border border-white/10 bg-[#08060E]">
                {selectedMedia.type === 'video' ? (
                  <video src={selectedMedia.url} controls playsInline className="w-full max-h-64 bg-black" />
                ) : (
                  <img src={selectedMedia.url} alt="Aperçu de la pièce jointe" className="w-full max-h-64 object-contain" />
                )}
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="text-xs text-[#D8D0EA] truncate">{selectedMedia.name}</span>
                  <button type="button" onClick={removeMedia} aria-label="Retirer le fichier" className="p-2 rounded-lg text-pink-200 hover:bg-pink-500/10"><X className="w-4 h-4" /></button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full min-h-[76px] rounded-xl border border-dashed border-violet-400/35 bg-violet-500/[0.06] flex items-center justify-center gap-2 text-sm text-violet-100 hover:bg-violet-500/10">
                {mode === 'video' ? <Video className="w-5 h-5" /> : mode === 'drawing' ? <Palette className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                {mode === 'video' ? 'Choisir une vidéo (1 min max)' : mode === 'drawing' ? 'Ajouter une illustration' : 'Ajouter une image'}
              </button>
            )}
            {mediaError ? <p role="alert" className="text-xs text-pink-300">{mediaError}</p> : null}
            {mode === 'video' ? <p className="text-[11px] text-[#8E85A8]">Formats acceptés selon ton navigateur. Durée maximale : 60 secondes.</p> : null}
          </div>

          <button type="button" onClick={() => setHasSpoiler((value) => !value)} className={`min-h-[40px] px-3 rounded-xl border text-xs inline-flex items-center gap-2 ${hasSpoiler ? 'bg-pink-500/15 border-pink-400/40 text-pink-200' : 'bg-[#181326] border-white/[0.07] text-[#9E95B5]'}`}>
            <EyeOff className="w-4 h-4" /> {hasSpoiler ? 'Spoiler activé' : 'Marquer comme spoiler'}
          </button>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
            <button type="button" disabled={savingDraft} onClick={() => void handleSaveDraft()} className="min-h-[44px] px-3 rounded-xl bg-[#181326] border border-white/[0.08] text-xs text-[#D8D0EA] inline-flex items-center gap-2 disabled:opacity-50">
              <FileText className="w-4 h-4" /> {savingDraft ? 'Enregistrement…' : 'Brouillon'}
            </button>
            <button type="submit" disabled={publishing} className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 text-xs font-semibold text-white inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-60">
              <Send className="w-4 h-4" /> {publishing ? 'Publication…' : 'Publier'}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Brouillons</h2>
            <span className="text-xs text-[#8E85A8]">{drafts.length}</span>
          </div>
          {drafts.map((draft) => (
            <div key={draft.id} className="rounded-xl bg-[#110D1B] border border-white/[0.07] p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#8E85A8]">{draft.kind} · {draft.format} · {draft.savedAt}</p>
                <p className="text-sm text-[#E9E4F5] truncate">{draft.content}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" onClick={() => loadDraft(draft)} className="min-h-[40px] px-3 rounded-lg bg-violet-500/20 text-xs text-violet-100">Reprendre</button>
                <button
                  type="button"
                  disabled={deletingDraftId === draft.id}
                  onClick={() => {
                    setDeletingDraftId(draft.id);
                    setDraftError('');
                    void onDeleteDraft(draft.id)
                      .catch((error: unknown) => setDraftError(
                        error instanceof Error ? error.message : 'Le brouillon n’a pas pu être supprimé.'
                      ))
                      .finally(() => setDeletingDraftId(null));
                  }}
                  aria-label={`Supprimer le brouillon ${draft.workTitle || draft.kind}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg text-rose-200 hover:bg-rose-500/10 disabled:opacity-50"
                >
                  <Trash2 className="mx-auto h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {drafts.length === 0 ? (
            <p className="rounded-xl bg-[#110D1B] border border-white/[0.07] p-4 text-xs text-[#8E85A8]">
              Aucun brouillon enregistré.
            </p>
          ) : null}
      </section>
    </div>
  );
}
