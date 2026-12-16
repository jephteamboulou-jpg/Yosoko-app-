import React from 'react';
import {
  Compass,
  Feather,
  Home,
  MessageCircle,
  Search,
  User,
} from 'lucide-react';
import { NAV_TABS } from '../data/appConfig';
import { TabId, WorkItem } from '../types';
import { AvatarBadge, ToriiIcon } from './ToriiMotif';

const TAB_ICONS: Record<TabId, React.ComponentType<{ className?: string }>> = {
  home: Home,
  discover: Compass,
  create: Feather,
  messages: MessageCircle,
  profile: User,
};

export function MobileTopBar({
  activeTab,
  onNavigate,
  userAvatar,
  userName,
}: {
  activeTab: TabId;
  onNavigate: (tab: TabId) => void;
  userAvatar: string;
  userName: string;
}) {
  const current = NAV_TABS.find((t) => t.id === activeTab)!;

  return (
    <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between bg-[#08060E]/88 backdrop-blur-md border-b border-white/[0.07]">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="flex items-center gap-2.5 min-h-[44px] whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg"
      >
        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600/30 via-indigo-950 to-pink-600/20 border border-violet-400/30 flex items-center justify-center text-violet-200">
          <ToriiIcon className="w-4 h-4" glow />
        </span>
        <span className="font-display font-bold tracking-[0.14em] text-base text-[#F5F2FA]">
          YŌKOSO
        </span>
      </button>

      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-xs font-medium text-violet-200/75 whitespace-nowrap mr-1">
          <span className="font-jp">{current.jp}</span>
          <span className="mx-1.5 text-white/25" aria-hidden="true">
            ·
          </span>
          <span>{current.fr}</span>
        </span>
        {activeTab !== 'discover' ? (
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            aria-label="Rechercher dans Découvrir"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-violet-200/80 hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Ouvrir mon profil"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <AvatarBadge src={userAvatar} name={userName} size="sm" />
          </button>
        )}
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  unreadCount,
}: {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  unreadCount: number;
}) {
  return (
    <nav
      aria-label="Navigation principale"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0814]/92 backdrop-blur-xl border-t border-white/[0.08] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {NAV_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;
          const isCreate = tab.id === 'create';

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] gap-0.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                isActive ? 'text-white' : 'text-[#9B92B0] hover:text-violet-100'
              }`}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 w-7 h-[2.5px] rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400 shadow-[0_0_10px_rgba(167,139,250,0.8)]"
                />
              ) : null}

              <div className="relative flex items-center justify-center">
                {isCreate ? (
                  <span
                    className={`w-8 h-7 rounded-xl flex items-center justify-center border transition-all ${
                      isActive
                        ? 'bg-gradient-to-tr from-violet-600 via-purple-500 to-pink-500 border-pink-300/40 text-white shadow-[0_0_14px_rgba(168,85,247,0.45)]'
                        : 'bg-violet-500/15 border-violet-400/30 text-violet-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                ) : (
                  <Icon
                    className={`w-[20px] h-[20px] transition-transform ${
                      isActive ? 'text-violet-300 scale-105' : ''
                    }`}
                  />
                )}

                {tab.id === 'messages' && unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-pink-500 text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                ) : null}
              </div>

              <span
                className={`text-[10.5px] font-jp leading-none whitespace-nowrap ${
                  isActive ? 'font-bold text-violet-100' : 'font-medium'
                }`}
              >
                {tab.jp}
              </span>
              <span
                className={`text-[9.5px] leading-none whitespace-nowrap ${
                  isActive ? 'text-sky-300/90 font-medium' : 'text-[#7C7394]'
                }`}
              >
                {tab.fr}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  unreadCount,
  userAvatar,
  userName,
  userHandle,
}: {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  unreadCount: number;
  userAvatar: string;
  userName: string;
  userHandle: string;
}) {
  return (
    <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 sticky top-0 h-screen py-6 px-4 border-r border-white/[0.07] bg-[#0A0712]/90">
      <div>
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 px-3 py-2 mb-7 w-full text-left rounded-2xl hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600/35 via-indigo-950 to-pink-500/25 border border-violet-400/35 flex items-center justify-center text-violet-200 shadow-[0_0_16px_rgba(139,92,246,0.22)]">
            <ToriiIcon className="w-5 h-5" glow />
          </span>
          <span className="font-display font-bold tracking-[0.16em] text-xl text-white whitespace-nowrap">
            YŌKOSO
          </span>
        </button>

        <nav aria-label="Navigation principale bureau" className="space-y-1.5">
          {NAV_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/25 via-indigo-600/15 to-pink-500/10 text-white border border-violet-400/30 shadow-[0_4px_20px_rgba(139,92,246,0.12)]'
                    : 'text-[#A299BA] hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${isActive ? 'text-violet-300' : ''}`} />
                  <span className="font-jp text-sm font-medium">{tab.jp}</span>
                  <span className="text-xs text-white/35" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-sm font-medium">{tab.fr}</span>
                </span>

                {tab.id === 'messages' && unreadCount > 0 ? (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-pink-500/90 text-[11px] font-semibold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => onSelectTab('profile')}
        className="flex items-center gap-3 p-3 rounded-2xl bg-[#110D1B] border border-white/[0.07] hover:border-violet-400/30 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        <AvatarBadge src={userAvatar} name={userName} size="md" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
          <p className="text-xs text-[#8E85A8] truncate">{userHandle}</p>
        </div>
      </button>
    </aside>
  );
}

export function DesktopRightPanel({
  works,
  onOpenDiscover,
  onSelectWork,
}: {
  works: WorkItem[];
  onOpenDiscover: () => void;
  onSelectWork: (work: WorkItem) => void;
}) {
  return (
    <aside className="hidden xl:flex flex-col gap-5 w-80 shrink-0 sticky top-0 h-screen py-6 px-5 border-l border-white/[0.07] bg-[#0A0712]/70 overflow-y-auto no-scrollbar">
      <div className="rounded-2xl bg-[#110D1B] border border-white/[0.07] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-semibold text-white">
            Tendances du sanctuaire
          </h2>
          <button
            type="button"
            onClick={onOpenDiscover}
            className="text-xs text-violet-300 hover:text-violet-200 whitespace-nowrap"
          >
            Tout voir
          </button>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {works.slice(0, 4).map((work, idx) => (
            <button
              key={work.id}
              type="button"
              onClick={() => onSelectWork(work)}
              className="w-full py-3 flex items-start gap-3 text-left hover:bg-white/[0.02] -mx-2 px-2 rounded-xl transition-colors"
            >
              <span className="font-mono text-xs text-violet-300/80 tabular-nums pt-0.5">
                0{idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">{work.title}</p>
                <p className="text-xs text-[#8E85A8] truncate mt-0.5">
                  {work.format} · {work.rating} ★
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#18122B] via-[#120E20] to-[#1D1128] border border-violet-400/20 p-4 bg-asanoha">
        <div className="flex items-center gap-2 text-pink-300/90 mb-2">
          <ToriiIcon className="w-4 h-4" />
          <span className="text-xs font-jp tracking-wider">今夜の特集</span>
        </div>
        <p className="font-display text-sm font-semibold text-white mb-1">
          Soirée lecture sans spoiler
        </p>
        <p className="text-xs text-[#B2A9CA] leading-relaxed">
          Rejoignez les salons thématiques dans 交流 pour échanger en direct après chaque épisode.
        </p>
      </div>
    </aside>
  );
}
