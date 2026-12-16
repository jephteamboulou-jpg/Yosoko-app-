import React from 'react';
import { ArrowLeft, Search, Send } from 'lucide-react';
import { Conversation } from '../types';
import { AvatarBadge, ToriiIcon } from './ToriiMotif';

const QUICK_REACTIONS = ['最高！', 'J’adore !', 'Sans spoiler svp'];

export function MessagesView({
  conversations,
  onSendMessage,
  onMarkRead,
}: {
  conversations: Conversation[];
  onSendMessage: (conversationId: string, text: string) => void;
  onMarkRead: (conversationId: string) => void;
}) {
  const [filter, setFilter] = React.useState<'Tous' | 'Directs' | 'Salons'>('Tous');
  const [search, setSearch] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [messageInput, setMessageInput] = React.useState('');

  const filteredConversations = React.useMemo(() => {
    return conversations.filter((conv) => {
      const matchesTab =
        filter === 'Tous' ||
        (filter === 'Directs' && !conv.isGroup) ||
        (filter === 'Salons' && conv.isGroup);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q || conv.name.toLowerCase().includes(q) || conv.statusText.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [conversations, filter, search]);

  // On desktop split view, default to first conversation if none chosen
  const activeConversation =
    conversations.find((c) => c.id === selectedId) || null;

  const openConversation = (conv: Conversation) => {
    setSelectedId(conv.id);
    if (conv.unread > 0) {
      onMarkRead(conv.id);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !messageInput.trim()) return;
    onSendMessage(activeConversation.id, messageInput.trim());
    setMessageInput('');
  };

  return (
    <div className="space-y-4">
      {/* Header hidden on mobile when inside an active thread */}
      <div className={`${activeConversation ? 'hidden md:flex' : 'flex'} items-baseline justify-between`}>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
          Messagerie{' '}
          <span className="font-jp text-sky-300/85 text-base font-medium ml-1">交流</span>
        </h1>
        <span className="text-xs text-[#8E85A8]">Discussions &amp; Salons</span>
      </div>

      <p role="status" className="rounded-xl border border-amber-300/20 bg-amber-400/[0.07] px-3 py-2 text-xs text-amber-100">
        Démonstration uniquement : conversations fictives, messages temporaires, aucun envoi ni stockage Supabase.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Conversation List Pane */}
        <section
          className={`md:col-span-5 space-y-3 ${
            activeConversation ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#8E85A8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer les échanges..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[#110D1B] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394] focus:outline-none focus:border-violet-400"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(['Tous', 'Directs', 'Salons'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === tab
                    ? 'bg-violet-500/25 text-white border border-violet-400/45'
                    : 'bg-[#110D1B] text-[#9E95B5] border border-white/[0.07] hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] divide-y divide-white/[0.06]">
            {filteredConversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = activeConversation?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => openConversation(conv)}
                  className={`w-full min-h-[72px] p-3.5 flex items-center gap-3 text-left transition-colors first:rounded-t-2xl last:rounded-b-2xl ${
                    isSelected ? 'bg-violet-500/15' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <AvatarBadge
                    src={conv.avatar}
                    name={conv.name}
                    crestColor={conv.crestColor}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white truncate">{conv.name}</span>
                      <span className="text-[11px] text-[#8E85A8] tabular-nums shrink-0">
                        {conv.lastTime}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#A39AB9] truncate">
                        {lastMsg ? lastMsg.text : conv.statusText}
                      </p>
                      {conv.unread > 0 ? (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-pink-500 text-[11px] font-semibold text-white flex items-center justify-center tabular-nums shrink-0">
                          {conv.unread}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Chat Thread Pane */}
        <section
          className={`md:col-span-7 rounded-3xl bg-[#110D1B] border border-white/[0.08] overflow-hidden flex flex-col ${
            activeConversation ? 'min-h-[70vh] md:min-h-[540px]' : 'hidden md:flex md:min-h-[540px]'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-white/[0.07] bg-[#0D0A16] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Retour aux conversations"
                  className="md:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-violet-200 hover:bg-white/[0.06]"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <AvatarBadge
                  src={activeConversation.avatar}
                  name={activeConversation.name}
                  crestColor={activeConversation.crestColor}
                  size="sm"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-white truncate">
                    {activeConversation.name}
                  </h2>
                  <p className="text-xs text-[#8E85A8] truncate">
                    {activeConversation.statusText}
                  </p>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-seigaiha">
                {activeConversation.messages.map((msg) => {
                  const isMe = msg.sender === 'me';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      {!isMe && msg.senderName ? (
                        <span className="text-[11px] text-violet-300/80 mb-1 px-1">
                          {msg.senderName}
                        </span>
                      ) : null}
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          isMe
                            ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-br-md'
                            : 'bg-[#1B152C] border border-white/[0.08] text-[#EDE8F8] rounded-bl-md'
                        }`}
                      >
                        <p>{msg.text}</p>
                        <p
                          className={`text-[10px] mt-1 tabular-nums text-right ${
                            isMe ? 'text-violet-200/75' : 'text-[#8E85A8]'
                          }`}
                        >
                          {msg.time}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Japanese Reaction Bar */}
              <div className="px-3.5 pt-2.5 pb-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-white/[0.06] bg-[#0D0A16]">
                {QUICK_REACTIONS.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => onSendMessage(activeConversation.id, phrase)}
                    className="min-h-[36px] px-3 rounded-xl bg-[#181326] hover:bg-violet-500/25 border border-white/[0.07] text-xs text-violet-200 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {phrase}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 bg-[#0D0A16] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Écrire un message..."
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#181326] border border-white/[0.08] text-sm text-white placeholder:text-[#7C7394] focus:outline-none focus:border-violet-400"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim()}
                  aria-label="Envoyer le message"
                  className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 disabled:opacity-40 text-white flex items-center justify-center transition-opacity"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <ToriiIcon className="w-10 h-10 text-violet-400/50 mb-3" />
              <p className="font-display text-base font-semibold text-white">
                Sélectionnez un échange
              </p>
              <p className="text-xs text-[#8E85A8] mt-1 max-w-xs">
                Discutez en direct avec vos amis créateurs ou rejoignez un salon sans spoiler.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
