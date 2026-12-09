export type MediaType = 'reel' | 'photo' | 'poster';
export type EditorSource = 'photo' | 'video' | 'poster' | 'upload';
export type AudioMood = 'lofi' | 'ambient' | 'indie' | 'monsoon' | 'none';
export type MotionPreset = 'zoom-in' | 'pan-left' | 'cinematic' | 'none';

export type AppTab = 'home' | 'feed' | 'studio' | 'messages' | 'profile';
export type StudioTool = 'photo' | 'video' | 'poster';

export interface ChatThread {
  id: string; // chatId (sorted uid1_uid2)
  participants: string[]; // [uid1, uid2]
  lastMessage?: string;
  lastMessageAtMs?: number;
  updatedAtMs?: number;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderPhotoURL: string;
  text: string;
  createdAtMs: number;
}

export interface CreatorProfile {
  uid: string;
  displayName: string;
  handle: string;
  email?: string;
  photoURL: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isPublic: boolean;
  isDemo?: boolean;
  isBlocked?: boolean;
  isOnline?: boolean;
  lastLoginAtMs?: number;
  createdAtMs: number;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  actionType: 'LOGIN' | 'LOGOUT' | 'POST_UPLOAD' | 'REEL_UPLOAD' | 'STORY_UPLOAD' | 'BLOCK' | 'UNBLOCK' | 'DELETE_CONTENT' | 'DELETE_USER';
  details: string;
  createdAtMs: number;
}


export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorPhotoURL: string;
  mediaType: MediaType;
  mediaUrl: string;
  videoBlobUrl?: string; // Optional runtime video URL for local/uploaded clips
  caption: string;
  editorSource: EditorSource;
  audioTitle: string;
  audioArtist?: string;
  audioMood: AudioMood;
  motionPreset: MotionPreset;
  filterCss: string;
  audioUrl?: string;
  textOverlay?: string;
  likesCount: number;
  commentsCount: number;
  visibility: 'public';
  isDemo?: boolean;
  isLocal?: boolean;
  createdAtMs: number;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhotoURL: string;
  text: string;
  createdAtMs: number;
}

export interface PublishDraft {
  mediaType: MediaType;
  mediaUrl: string;
  videoBlobUrl?: string;
  editorSource: EditorSource;
  defaultCaption: string;
  audioTitle: string;
  audioArtist?: string;
  audioMood: AudioMood;
  motionPreset: MotionPreset;
  filterCss: string;
  audioUrl?: string;
  textOverlay?: string;
}

export interface Story {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  mediaUrl: string;
  audioTitle?: string;
  audioArtist?: string;
  audioUrl?: string;
  filterCss?: string;
  textOverlay?: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface AppNotification {
  id: string;
  type: 'like' | 'comment' | 'follow';
  actorId: string;
  actorName: string;
  actorPhotoURL: string;
  postId?: string;
  postThumbnailUrl?: string;
  commentText?: string;
  createdAtMs: number;
  isRead: boolean;
}

