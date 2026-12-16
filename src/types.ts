export type TabId = 'home' | 'discover' | 'create' | 'messages' | 'profile';

export type MediaFormat = 'Anime' | 'Manga' | 'Webtoon' | 'Light Novel';

export type PostKind = 'Publication' | 'Critique' | 'Extrait LN' | 'Fanart' | 'Vidéo';

export type PortalRole = 'Créateur' | 'Administrateur' | 'Modérateur' | 'Membre';

export interface CommentReply {
  id: string;
  author: string;
  handle: string;
  avatar?: string;
  text: string;
  timeAgo: string;
  likes: number;
  liked?: boolean;
}

export interface CommentItem {
  id: string;
  author: string;
  handle: string;
  avatar?: string;
  text: string;
  timeAgo: string;
  likes: number;
  liked?: boolean;
  replies: CommentReply[];
}

export interface PostReaction {
  id: string;
  label: string;
  count: number;
  reacted?: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface FeedPost {
  id: string;
  portalId?: string;
  portalName?: string;
  authorName: string;
  authorHandle: string;
  authorAvatar?: string;
  authorCrestColor?: 'violet' | 'blue' | 'rose';
  timeAgo: string;
  format: MediaFormat;
  kind: PostKind;
  workTitle?: string;
  rating?: number;
  content: string;
  image?: string;
  video?: string;
  quoteHighlight?: {
    excerpt: string;
    palette: 'violet' | 'blue' | 'rose';
  };
  hasSpoiler?: boolean;
  likes: number;
  liked?: boolean;
  bookmarked?: boolean;
  reactions: PostReaction[];
  comments: CommentItem[];
  poll?: {
    question: string;
    options: PollOption[];
    votedOptionId?: string;
  };
}

export interface PortalMember {
  id: string;
  name: string;
  handle: string;
  avatar?: string;
  crestColor: 'violet' | 'blue' | 'rose';
  role: PortalRole;
  joinedAgo: string;
}

export interface PortalEvent {
  id: string;
  title: string;
  dateLabel: string;
  locationLabel: string;
  description: string;
  participants: number;
  attending: boolean;
  xpAwarded?: boolean;
}

export interface PortalPoll {
  id: string;
  question: string;
  endsIn: string;
  options: PollOption[];
  votedOptionId?: string;
}

export interface Portal {
  id: string;
  name: string;
  japaneseTitle: string;
  workTitle: string;
  format: MediaFormat;
  description: string;
  avatar?: string;
  banner: string;
  accent: 'violet' | 'blue' | 'rose';
  level: number;
  xp: number;
  nextLevelXp: number;
  levelTitle: string;
  joined: boolean;
  members: PortalMember[];
  rules: string[];
  events: PortalEvent[];
  polls: PortalPoll[];
}

export interface WorkItem {
  id: string;
  title: string;
  japaneseTitle: string;
  format: MediaFormat;
  creator: string;
  genres: string;
  rating: string;
  progressLabel: string;
  totalUnits: number;
  currentUnits: number;
  unitName: 'ép.' | 'ch.' | 'vol.';
  synopsis: string;
  coverImage?: string;
  coverPalette: 'violet' | 'blue' | 'rose';
  inWatchlist: boolean;
  rank?: number;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other';
  senderName?: string;
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  name: string;
  handle: string;
  isGroup: boolean;
  avatar?: string;
  crestColor: 'violet' | 'blue' | 'rose';
  statusText: string;
  unread: number;
  lastTime: string;
  messages: ChatMessage[];
}

export interface DraftItem {
  id: string;
  kind: PostKind;
  format: MediaFormat;
  workTitle: string;
  content: string;
  portalId?: string;
  rating?: number;
  hasSpoiler?: boolean;
  quoteExcerpt?: string;
  savedAt: string;
}

export interface UserProfile {
  name: string;
  handle: string;
  bio: string;
  favoriteWork: string;
  avatar: string;
  banner: string;
  following: number;
  followers: number;
}
