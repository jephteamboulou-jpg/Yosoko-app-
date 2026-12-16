import type { TabId } from '../types';

export const IMAGES = {
  shrineBanner: '/src/assets/images/anime_shrine_banner_1797146871673.jpg',
  feedCyberShrine: '/src/assets/images/feed_cyber_shrine_art_1797146871933.jpg',
  coverEclipse: '/src/assets/images/cover_webtoon_eclipse_1797146871498.jpg',
  coverNeonAlley: '/src/assets/images/cover_manga_neon_alley_1797146872424.jpg',
};

export interface NavTabConfig {
  id: TabId;
  jp: string;
  fr: string;
}

export const NAV_TABS: NavTabConfig[] = [
  { id: 'home', jp: 'ホーム', fr: 'Accueil' },
  { id: 'discover', jp: '発見', fr: 'Découvrir' },
  { id: 'create', jp: '創作', fr: 'Créer' },
  { id: 'messages', jp: '交流', fr: 'Messagerie' },
  { id: 'profile', jp: '自分', fr: 'Profil' },
];
