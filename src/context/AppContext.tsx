import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type LanguageCode, SUPPORTED_LANGUAGES, getTranslation } from '../utils/i18n';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, signInAnonymously } from '../firebase';
import {
  buildDemoComments,
  buildDemoCreators,
  buildDemoNotifications,
  buildDemoPosts,
  buildDemoStories,
  sanitizeHandle,
} from '../data/demoData';
import {
  addCommentInCloud,
  deletePostFromCloud,
  ensureCreatorProfile,
  fetchPublicSnapshotOnce,
  pushNewUpdateVersion,
  publishPostToCloud,
  publishStory,
  deleteStoryFromCloud,
  sendDirectMessage,
  subscribeAppConfig,
  subscribeChatMessages,
  subscribePublicCreators,
  subscribePublicPosts,
  subscribeStories,
  subscribeUserChats,
  subscribeUserFollows,
  subscribeUserLikes,
  toggleFollowInCloud,
  toggleLikeInCloud,
  updateCreatorProfileInCloud,
  logUserActivity,
  subscribeActivityLogs,
  setUserBlockedInCloud,
  deleteUserAccountFromCloud,
  deleteContentFromCloud,
} from '../services/socialService';
import type {
  ActivityLog,
  AppNotification,
  ChatMessage,
  ChatThread,
  Story,
  AppTab,
  CreatorProfile,
  FeedPost,
  PostComment,
  PublishDraft,
  StudioTool,
} from '../types';
import { compressImageDataUrl, renderCreatorAvatar } from '../utils/studioArt';
import { storeVideoBlob } from '../utils/videoStorage';

const SNAPFLOW_CACHE_POSTS = 'snapflow_cache_posts_v1';
const SNAPFLOW_CACHE_CREATORS = 'snapflow_cache_creators_v1';
const LOCAL_POSTS_KEY = 'snapflow_local_posts_v1';
const LOCAL_LIKES_KEY = 'snapflow_local_likes_v1';
const LOCAL_FOLLOWS_KEY = 'snapflow_local_follows_v1';
const LOCAL_COMMENTS_KEY = 'snapflow_local_comments_v1';
const LOCAL_SAVED_KEY = 'snapflow_local_saved_v1';
const LOCAL_ACCOUNT_KEY = 'snapflow_account';

export interface LocalAccount {
  loginMethod: 'email' | 'mobile';
  contact: string;
  displayName: string;
  handle: string;
  photoURL: string;
  bio: string;
  createdAtMs: number;
}

interface AppContextValue {
  // Language & i18n
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
  languageModalOpen: boolean;
  openLanguageModal: () => void;
  closeLanguageModal: () => void;

  // Navigation
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  activeStudioTool: StudioTool;
  openStudioTool: (tool: StudioTool) => void;
  selectedCreatorId: string | null;
  openCreatorProfile: (creatorId: string) => void;
  focusedPostId: string | null;
  openPostInFeed: (postId: string) => void;

  // Hashtag Explorer
  activeHashtag: string | null;
  openHashtagExplorer: (tag: string) => void;
  closeHashtagExplorer: () => void;

  // Auth, Local Account & Current Creator
  user: User | null;
  localAccount: LocalAccount | null;
  isLoggedIn: boolean;
  authReady: boolean;
  authBusy: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  currentCreator: CreatorProfile;
  signInWithGoogle: () => Promise<void>;
  saveLocalAccount: (input: {
    loginMethod: 'email' | 'mobile';
    contact: string;
    displayName: string;
    handle: string;
    photoURL?: string;
  }) => void;
  logoutAccount: () => Promise<void>;

  // Data (merged Cloud + Local + Demo)
  posts: FeedPost[];
  creatorsMap: Record<string, CreatorProfile>;
  allCreators: CreatorProfile[];
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
  followingIds: Set<string>;
  localCommentsByPost: Record<string, PostComment[]>;

  // Publish Flow
  publishDraft: PublishDraft | null;
  openPublishModal: (draft: PublishDraft) => void;
  closePublishModal: () => void;
  publishToFeed: (caption: string, onProgress?: (progress: number) => void) => Promise<void>;
  isBackgroundUploading: boolean;
  backgroundUploadProgress: number;
  startBackgroundUpload: (caption: string) => void;

  // Live Stream Modal
  isLiveModalOpen: boolean;
  openLiveModal: () => void;
  closeLiveModal: () => void;

  // Social Interactions
  toggleLike: (post: FeedPost) => Promise<void>;
  toggleSave: (postId: string) => void;
  toggleFollow: (targetCreatorId: string) => Promise<void>;
  submitComment: (post: FeedPost, text: string) => Promise<void>;
  deletePost: (post: FeedPost) => Promise<void>;
  updateMyProfile: (updates: {
    displayName: string;
    handle: string;
    bio: string;
    photoURL?: string;
  }) => Promise<void>;
  updateMyAvatar: (photoURL: string) => Promise<void>;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Version & Updates
  latestVersion: string;
  updateAvailable: boolean;
  pushNewUpdateVersion: (version: string) => Promise<void>;
  triggerUpdateNow: () => Promise<void>;

  // Direct Messaging
  chats: ChatThread[];
  activeChatUserId: string | null;
  activeChatMessages: ChatMessage[];
  openChatWithUser: (userId: string) => void;
  closeChat: () => void;
  sendMessage: (text: string) => Promise<void>;

  // 24-Hour Stories
  stories: Story[];
  activeStoryViewerUserId: string | null;
  openStoryViewer: (userId: string) => void;
  closeStoryViewer: () => void;
  postNewStory: (mediaDataUrl: string) => Promise<void>;
  deleteStory: (storyId: string) => Promise<void>;
  draftStoryMediaUrl: string | null;
  openStoryEditor: (mediaDataUrl: string) => void;
  closeStoryEditor: () => void;
  postNewStoryWithEdits: (
    mediaDataUrl: string,
    audioTitle: string,
    audioUrl?: string,
    filterCss?: string
  ) => Promise<void>;

  // Notifications
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  isNotificationsPanelOpen: boolean;
  openNotificationsPanel: () => void;
  closeNotificationsPanel: () => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;

  // Super Admin Dashboard
  isAdmin: boolean;
  activityLogs: ActivityLog[];
  blockUser: (userId: string) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  deleteUserAccount: (userId: string) => Promise<void>;
  deleteAdminContent: (contentId: string, contentType: 'post' | 'story') => Promise<void>;

  // Global Reels Mute State
  isMuted: boolean;
  setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextValue | null>(null);

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createDefaultGuestProfile(): CreatorProfile {
  return {
    uid: 'guest_local_creator',
    displayName: 'SnapFlow Guest',
    handle: 'snapflow.guest',
    photoURL: renderCreatorAvatar('SF', '#d97706', '#27272a'),
    bio: 'Edit, Create & Share on SnapFlow. Login to customize your profile DP & username.',
    followersCount: 18,
    followingCount: 0,
    postsCount: 0,
    isPublic: true,
    isDemo: true,
    createdAtMs: Date.now(),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeHashtag, setActiveHashtag] = useState<string | null>(null);

  const openHashtagExplorer = useCallback((tag: string) => {
    setActiveHashtag(tag);
  }, []);

  const closeHashtagExplorer = useCallback(() => {
    setActiveHashtag(null);
  }, []);
  const [activeStudioTool, setActiveStudioTool] = useState<StudioTool>('photo');
  const [selectedCreatorId, setSelectedCreatorId] = useState<string | null>(null);
  const [focusedPostId, setFocusedPostId] = useState<string | null>(null);

  const isPoppingRef = useRef(false);
  const isInitialMount = useRef(true);
  const lastStateRef = useRef({ tab: 'home' as AppTab, selectedCreatorId: null as string | null, focusedPostId: null as string | null });

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      lastStateRef.current = { tab: activeTab, selectedCreatorId, focusedPostId };
      try {
        window.history.replaceState(lastStateRef.current, '', window.location.href);
      } catch {}
      return;
    }

    if (isPoppingRef.current) return;

    if (
      lastStateRef.current.tab === activeTab &&
      lastStateRef.current.selectedCreatorId === selectedCreatorId &&
      lastStateRef.current.focusedPostId === focusedPostId
    ) {
      return;
    }

    lastStateRef.current = { tab: activeTab, selectedCreatorId, focusedPostId };
    try {
      window.history.pushState(lastStateRef.current, '', window.location.href);
    } catch {}
  }, [activeTab, selectedCreatorId, focusedPostId]);

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      isPoppingRef.current = true;
      const state = e.state as { tab?: AppTab; selectedCreatorId?: string | null; focusedPostId?: string | null } | null;
      if (state && state.tab) {
        lastStateRef.current = {
          tab: state.tab,
          selectedCreatorId: state.selectedCreatorId ?? null,
          focusedPostId: state.focusedPostId ?? null,
        };
        setActiveTab(state.tab);
        setSelectedCreatorId(state.selectedCreatorId ?? null);
        setFocusedPostId(state.focusedPostId ?? null);
      } else {
        lastStateRef.current = { tab: 'home', selectedCreatorId: null, focusedPostId: null };
        setActiveTab('home');
        setSelectedCreatorId(null);
        setFocusedPostId(null);
      }
      window.setTimeout(() => {
        isPoppingRef.current = false;
      }, 50);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const SNAPFLOW_LANGUAGE_KEY = 'snapflow_language';
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = safeReadStorage<string>(SNAPFLOW_LANGUAGE_KEY, 'en');
    return (SUPPORTED_LANGUAGES.some((l) => l.code === saved) ? saved : 'en') as LanguageCode;
  });

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(SNAPFLOW_LANGUAGE_KEY, lang);
    } catch {}
  }, []);

  const t = useCallback((key: string) => {
    return getTranslation(language, key);
  }, [language]);

  const [languageModalOpen, setLanguageModalOpen] = useState(false);
  const openLanguageModal = useCallback(() => setLanguageModalOpen(true), []);
  const closeLanguageModal = useCallback(() => setLanguageModalOpen(false), []);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [cloudProfile, setCloudProfile] = useState<CreatorProfile | null>(null);
  const [localAccount, setLocalAccount] = useState<LocalAccount | null>(() =>
    safeReadStorage<LocalAccount | null>(LOCAL_ACCOUNT_KEY, null)
  );

  // Demo baseline
  const demoCreators = useMemo(() => buildDemoCreators(), []);
  const demoPosts = useMemo(() => buildDemoPosts(), []);
  const initialDemoComments = useMemo(() => buildDemoComments(), []);

  // Cloud real-time data with smart local caching
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [cloudPosts, setCloudPosts] = useState<FeedPost[]>(() =>
    safeReadStorage<FeedPost[]>(SNAPFLOW_CACHE_POSTS, [])
  );
  const [cloudCreators, setCloudCreators] = useState<CreatorProfile[]>(() =>
    safeReadStorage<CreatorProfile[]>(SNAPFLOW_CACHE_CREATORS, [])
  );
  const [cloudLikes, setCloudLikes] = useState<Set<string>>(new Set());
  const [cloudFollows, setCloudFollows] = useState<Set<string>>(new Set());

  useEffect(() => {
    try {
      if (cloudPosts.length > 0) {
        localStorage.setItem(SNAPFLOW_CACHE_POSTS, JSON.stringify(cloudPosts.slice(0, 40)));
      }
    } catch {}
  }, [cloudPosts]);

  useEffect(() => {
    try {
      if (cloudCreators.length > 0) {
        localStorage.setItem(SNAPFLOW_CACHE_CREATORS, JSON.stringify(cloudCreators.slice(0, 50)));
      }
    } catch {}
  }, [cloudCreators]);

  // Local / Guest persistent data
  const [localPosts, setLocalPosts] = useState<FeedPost[]>(() =>
    safeReadStorage<FeedPost[]>(LOCAL_POSTS_KEY, [])
  );
  const [localLikes, setLocalLikes] = useState<string[]>(() =>
    safeReadStorage<string[]>(LOCAL_LIKES_KEY, [])
  );
  const [localFollows, setLocalFollows] = useState<string[]>(() =>
    safeReadStorage<string[]>(LOCAL_FOLLOWS_KEY, ['demo_ananya'])
  );
  const [localCommentsByPost, setLocalCommentsByPost] = useState<Record<string, PostComment[]>>(() => ({
    ...initialDemoComments,
    ...safeReadStorage<Record<string, PostComment[]>>(LOCAL_COMMENTS_KEY, {}),
  }));
  const [publishDraft, setPublishDraft] = useState<PublishDraft | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = safeReadStorage<AppNotification[] | null>('snapflow_notifications_v1', null);
    return saved && saved.length > 0 ? saved : buildDemoNotifications();
  });
  const [isNotificationsPanelOpen, setIsNotificationsPanelOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('snapflow_notifications_v1', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  const openNotificationsPanel = useCallback(() => setIsNotificationsPanelOpen(true), []);
  const closeNotificationsPanel = useCallback(() => setIsNotificationsPanelOpen(false), []);

  const markNotificationAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    showToast('All notifications marked as read');
  }, [showToast]);

  const unreadNotificationsCount = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);

  const [localSaved, setLocalSaved] = useState<string[]>(() =>
    safeReadStorage<string[]>(LOCAL_SAVED_KEY, [])
  );
  const savedPostIds = useMemo(() => new Set(localSaved), [localSaved]);

  const toggleSave = useCallback((postId: string) => {
    setLocalSaved((prev) => {
      const exists = prev.includes(postId);
      const next = exists ? prev.filter((id) => id !== postId) : [...prev, postId];
      try {
        localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(exists ? 'Post removed from saved' : 'Post saved to favorites');
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Persist local data cleanly
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_POSTS_KEY, JSON.stringify(localPosts.slice(0, 18)));
    } catch {
      // Ignore quota exceeded
    }
  }, [localPosts]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_LIKES_KEY, JSON.stringify(localLikes));
    } catch {
      // ignore
    }
  }, [localLikes]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_FOLLOWS_KEY, JSON.stringify(localFollows));
    } catch {
      // ignore
    }
  }, [localFollows]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(localCommentsByPost));
    } catch {
      // ignore
    }
  }, [localCommentsByPost]);

  useEffect(() => {
    try {
      if (localAccount) {
        localStorage.setItem(LOCAL_ACCOUNT_KEY, JSON.stringify(localAccount));
      } else {
        localStorage.removeItem(LOCAL_ACCOUNT_KEY);
      }
    } catch {
      // ignore
    }
  }, [localAccount]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        try {
          const profile = await ensureCreatorProfile(firebaseUser);
          setCloudProfile(profile);
        } catch (err) {
          console.error('Could not initialize creator profile:', err);
        }
      } else {
        try {
          await signInAnonymously(auth);
        } catch (err) {
          setCloudProfile(null);
          setCloudLikes(new Set());
          setCloudFollows(new Set());
        }
      }
    });
    return unsub;
  }, []);

  // Firestore real-time subscriptions
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      void fetchPublicSnapshotOnce().then(({ posts: pubPosts, creators: pubCreators }) => {
        setCloudPosts(pubPosts);
        setCloudCreators(pubCreators);
      });
      return;
    }

    const unsubs: Array<() => void> = [];
    unsubs.push(
      subscribePublicPosts(
        (items) => setCloudPosts(items),
        (err) => console.warn('Posts subscription warning:', err)
      )
    );
    unsubs.push(
      subscribePublicCreators(
        (items) => {
          setCloudCreators(items);
          const mine = items.find((c) => c.uid === user.uid);
          if (mine) setCloudProfile(mine);
        },
        (err) => console.warn('Creators subscription warning:', err)
      )
    );
    unsubs.push(subscribeUserLikes(user.uid, (set) => setCloudLikes(set)));
    unsubs.push(subscribeUserFollows(user.uid, (set) => setCloudFollows(set)));

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user]);

  const isAdmin = useMemo(() => {
    return user?.email === 'uranjeet000@gmail.com' || localAccount?.contact === 'uranjeet000@gmail.com';
  }, [user?.email, localAccount?.contact]);

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    if (user?.email === 'uranjeet000@gmail.com') {
      const unsub = subscribeActivityLogs((logs) => setActivityLogs(logs));
      return unsub;
    } else {
      setActivityLogs([]);
    }
  }, [user?.email]);



  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const profile = await ensureCreatorProfile(result.user);
      setCloudProfile(profile);
      await logUserActivity(
        result.user.uid,
        profile.displayName,
        result.user.email || 'google_user',
        'LOGIN',
        'User logged in via Google'
      );
      showToast(`Signed in as ${profile.displayName} — Cloud sync active`);
    } catch (err) {
      console.error('Sign in failed:', err);
      showToast('Sign-in was cancelled or blocked by popup settings.');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const saveLocalAccount = useCallback(
    (input: {
      loginMethod: 'email' | 'mobile';
      contact: string;
      displayName: string;
      handle: string;
      photoURL?: string;
    }) => {
      const safeName = input.displayName.trim().slice(0, 60) || 'SnapFlow Creator';
      const safeHandle = sanitizeHandle(input.handle);
      const nextAccount: LocalAccount = {
        loginMethod: input.loginMethod,
        contact: input.contact.trim().slice(0, 120),
        displayName: safeName,
        handle: safeHandle,
        photoURL: input.photoURL || '',
        bio: 'Visual storyteller on SnapFlow — Edit, Create & Share.',
        createdAtMs: Date.now(),
      };
      setLocalAccount(nextAccount);
      void logUserActivity(
        'guest_local_creator',
        safeName,
        nextAccount.contact,
        'LOGIN',
        'Local account login/signup'
      );
      // Refresh local posts authored by this local user so new DP & name appear immediately
      setLocalPosts((prev) =>
        prev.map((p) =>
          p.authorId === 'guest_local_creator'
            ? {
                ...p,
                authorName: safeName,
                authorHandle: safeHandle,
                authorPhotoURL: nextAccount.photoURL || p.authorPhotoURL,
              }
            : p
        )
      );
      showToast(`Welcome to SnapFlow, ${safeName}!`);
    },
    [showToast]
  );



  const isLoggedIn = Boolean(user || localAccount);

  // Merged likes & follows sets
  const likedPostIds = useMemo(() => {
    const merged = new Set<string>(localLikes);
    cloudLikes.forEach((id) => merged.add(id));
    return merged;
  }, [localLikes, cloudLikes]);

  const followingIds = useMemo(() => {
    const merged = new Set<string>(localFollows);
    cloudFollows.forEach((id) => merged.add(id));
    return merged;
  }, [localFollows, cloudFollows]);

  // Current active creator profile (Cloud if Google signed in, else Local Account, else Guest)
  const currentCreator: CreatorProfile = useMemo(() => {
    if (user && cloudProfile) return cloudProfile;
    const base = createDefaultGuestProfile();
    if (localAccount) {
      return {
        ...base,
        displayName: localAccount.displayName,
        handle: localAccount.handle,
        photoURL:
          localAccount.photoURL ||
          renderCreatorAvatar(localAccount.displayName.slice(0, 2), '#d97706', '#27272a'),
        bio: localAccount.bio,
        followingCount: localFollows.length,
        postsCount: localPosts.filter((p) => p.authorId === 'guest_local_creator').length,
        createdAtMs: localAccount.createdAtMs,
      };
    }
    return {
      ...base,
      followingCount: localFollows.length,
      postsCount: localPosts.filter((p) => p.authorId === 'guest_local_creator').length,
    };
  }, [user, cloudProfile, localAccount, localFollows.length, localPosts]);

  // Merged creators map
  const { creatorsMap, allCreators } = useMemo(() => {
    const map: Record<string, CreatorProfile> = {};

    demoCreators.forEach((c) => {
      const initiallyFollowed = c.uid === 'demo_ananya';
      const currentlyFollowed = followingIds.has(c.uid);
      const delta = (currentlyFollowed ? 1 : 0) - (initiallyFollowed ? 1 : 0);
      map[c.uid] = {
        ...c,
        followersCount: Math.max(0, c.followersCount + delta),
      };
    });

    if (!user) {
      map[currentCreator.uid] = currentCreator;
    }

    cloudCreators.forEach((c) => {
      map[c.uid] = c;
    });
    if (user && cloudProfile) {
      map[cloudProfile.uid] = cloudProfile;
    }

    const list = Object.values(map).sort((a, b) => b.followersCount - a.followersCount);
    return { creatorsMap: map, allCreators: list };
  }, [demoCreators, cloudCreators, user, cloudProfile, currentCreator, followingIds]);

  const hasCheckedUrlProfile = useRef(false);
  useEffect(() => {
    if (hasCheckedUrlProfile.current) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const profileQuery = params.get('profile');
      if (profileQuery) {
        hasCheckedUrlProfile.current = true;
        const matching = allCreators.find(
          (c) => c.handle.toLowerCase() === profileQuery.toLowerCase() || c.uid === profileQuery
        );
        if (matching) {
          setSelectedCreatorId(matching.uid);
        } else {
          setSelectedCreatorId(profileQuery);
        }
        setActiveTab('profile');
      }
    } catch {}
  }, [allCreators]);

  // Merged Feed Posts
  const posts = useMemo(() => {
    const cloudIds = new Set(cloudPosts.map((p) => p.id));

    const enrichedDemo = demoPosts.map((p) => {
      const localDeltaLike = localLikes.includes(p.id) ? 1 : 0;
      const demoBaseCommentCount = (initialDemoComments[p.id] || []).length;
      const currentCommentCount = (localCommentsByPost[p.id] || []).length;
      return {
        ...p,
        likesCount: p.likesCount + localDeltaLike,
        commentsCount: Math.max(p.commentsCount, currentCommentCount || demoBaseCommentCount),
      };
    });

    const enrichedLocal = localPosts
      .filter((p) => !cloudIds.has(p.id))
      .map((p) => ({
        ...p,
        likesCount: p.likesCount + (localLikes.includes(p.id) ? 1 : 0),
        commentsCount: (localCommentsByPost[p.id] || []).length,
      }));

    return [...cloudPosts, ...enrichedLocal, ...enrichedDemo].sort(
      (a, b) => b.createdAtMs - a.createdAtMs
    );
  }, [cloudPosts, localPosts, demoPosts, localLikes, localCommentsByPost, initialDemoComments]);

  const openStudioTool = useCallback((tool: StudioTool) => {
    setActiveStudioTool(tool);
    setActiveTab('studio');
  }, []);

  const openCreatorProfile = useCallback((creatorId: string) => {
    setSelectedCreatorId(creatorId);
    setActiveTab('profile');
  }, []);

  const openPostInFeed = useCallback((postId: string) => {
    setFocusedPostId(postId);
    setActiveTab('feed');
  }, []);

  const openPublishModal = useCallback((draft: PublishDraft) => {
    setPublishDraft(draft);
  }, []);

  const closePublishModal = useCallback(() => {
    setPublishDraft(null);
  }, []);

  const blockUser = useCallback(
    async (userId: string) => {
      await setUserBlockedInCloud(userId, true);
      await logUserActivity(
        user?.uid || 'admin',
        currentCreator.displayName,
        user?.email || 'uranjeet000@gmail.com',
        'BLOCK',
        `Blocked user UID: ${userId}`
      );
      showToast('User has been blocked');
    },
    [user, currentCreator, showToast]
  );

  const unblockUser = useCallback(
    async (userId: string) => {
      await setUserBlockedInCloud(userId, false);
      await logUserActivity(
        user?.uid || 'admin',
        currentCreator.displayName,
        user?.email || 'uranjeet000@gmail.com',
        'UNBLOCK',
        `Unblocked user UID: ${userId}`
      );
      showToast('User has been unblocked');
    },
    [user, currentCreator, showToast]
  );

  const deleteUserAccount = useCallback(
    async (userId: string) => {
      await deleteUserAccountFromCloud(userId);
      await logUserActivity(
        user?.uid || 'admin',
        currentCreator.displayName,
        user?.email || 'uranjeet000@gmail.com',
        'DELETE_USER',
        `Deleted user account UID: ${userId}`
      );
      showToast('User account deleted');
    },
    [user, currentCreator, showToast]
  );

  const deleteAdminContent = useCallback(
    async (contentId: string, contentType: 'post' | 'story') => {
      await deleteContentFromCloud(contentId, contentType);
      await logUserActivity(
        user?.uid || 'admin',
        currentCreator.displayName,
        user?.email || 'uranjeet000@gmail.com',
        'DELETE_CONTENT',
        `Deleted ${contentType} ID: ${contentId}`
      );
      showToast(`${contentType === 'post' ? 'Post/Reel' : 'Story'} deleted by admin`);
    },
    [user, currentCreator, showToast]
  );

  const logoutAccount = useCallback(async () => {
    setAuthBusy(true);
    try {
      const myUid = user?.uid || currentCreator.uid;
      const myName = currentCreator.displayName;
      const myEmail = user?.email || localAccount?.contact || 'guest';
      await logUserActivity(myUid, myName, myEmail, 'LOGOUT', 'User logged out');
      if (user) {
        await signOut(auth);
        setCloudProfile(null);
      }
      setLocalAccount(null);
      showToast('Logged out of SnapFlow');
    } finally {
      setAuthBusy(false);
    }
  }, [user, currentCreator, localAccount, showToast]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const [isLiveModalOpen, setIsLiveModalOpen] = useState(false);
  const openLiveModal = useCallback(() => setIsLiveModalOpen(true), []);
  const closeLiveModal = useCallback(() => setIsLiveModalOpen(false), []);

  const [isBackgroundUploading, setIsBackgroundUploading] = useState(false);
  const [backgroundUploadProgress, setBackgroundUploadProgress] = useState(0);

  const publishToFeed = useCallback(
    async (caption: string, onProgress?: (progress: number) => void) => {
      if (!publishDraft || !user) return;
      onProgress?.(25);
      const profile = cloudProfile || (await ensureCreatorProfile(user));
      onProgress?.(50);
      const created = await publishPostToCloud(user, profile, publishDraft, caption, (p) => {
        onProgress?.(50 + Math.round(p * 0.5));
      });
      onProgress?.(100);
      setPublishDraft(null);
      setFocusedPostId(created.id);
      setActiveTab('feed');
      showToast('Reel Published to Cloud Database!');
    },
    [publishDraft, user, cloudProfile, showToast]
  );

  const startBackgroundUpload = useCallback(
    async (caption: string) => {
      const draft = publishDraft;
      if (!draft) return;

      const postId = `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      const videoBlobUrl = draft.videoBlobUrl;
      if (videoBlobUrl) {
        try {
          await storeVideoBlob(postId, videoBlobUrl);
        } catch {}
      }

      const safeCaption = caption.trim().slice(0, 500);
      const newPost: FeedPost = {
        id: postId,
        authorId: user?.uid || currentCreator.uid,
        authorName: currentCreator.displayName,
        authorHandle: currentCreator.handle,
        authorPhotoURL: currentCreator.photoURL,
        mediaType: draft.mediaType,
        mediaUrl: draft.mediaUrl,
        videoBlobUrl: videoBlobUrl,
        caption: safeCaption,
        editorSource: draft.editorSource,
        audioTitle: draft.audioTitle || 'Original Audio',
        audioMood: draft.audioMood || 'none',
        motionPreset: draft.motionPreset || 'none',
        filterCss: draft.filterCss || 'none',
        likesCount: 0,
        commentsCount: 0,
        visibility: 'public',
        createdAtMs: Date.now(),
        isLocal: true,
      };

      // Instantly save to local storage & state so it appears immediately in feed and Reels
      setLocalPosts((prev) => [newPost, ...prev]);
      setPublishDraft(null);
      setFocusedPostId(postId);
      setActiveTab('feed');
      showToast('Reel saved locally & publishing to Telegram in background!');
      setIsBackgroundUploading(true);
      setBackgroundUploadProgress(15);

      // Run Telegram & Cloud upload in background with safe try-catch
      try {
        const profile = user ? (cloudProfile || (await ensureCreatorProfile(user))) : currentCreator;
        setBackgroundUploadProgress(45);
        const created = await publishPostToCloud(
          user || ({ uid: currentCreator.uid } as any),
          profile,
          draft,
          caption,
          (p) => {
            setBackgroundUploadProgress(45 + Math.round(p * 0.5));
          }
        );
        setBackgroundUploadProgress(100);
        setLocalPosts((prev) => prev.filter((p) => p.id !== postId));
        setFocusedPostId(created.id);
        showToast('Reel Published to Telegram & Cloud Database!');
      } catch (err) {
        console.warn('Background Telegram/Cloud sync warning (local backup retained):', err);
        setBackgroundUploadProgress(100);
      } finally {
        window.setTimeout(() => {
          setIsBackgroundUploading(false);
          setBackgroundUploadProgress(0);
        }, 600);
      }
    },
    [publishDraft, user, cloudProfile, currentCreator, showToast]
  );

  const toggleLike = useCallback(
    async (post: FeedPost) => {
      if (!user) return;
      const currentlyLiked = likedPostIds.has(post.id);
      try {
        await toggleLikeInCloud(user.uid, post.id, currentlyLiked);
      } catch (err) {
        setLocalLikes((prev) =>
          prev.includes(post.id) ? prev.filter((id) => id !== post.id) : [...prev, post.id]
        );
      }
    },
    [user, likedPostIds]
  );

  const toggleFollow = useCallback(
    async (targetCreatorId: string) => {
      if (!user || targetCreatorId === user.uid) return;
      const target = creatorsMap[targetCreatorId];
      const currentlyFollowing = followingIds.has(targetCreatorId);
      try {
        await toggleFollowInCloud(user.uid, targetCreatorId, currentlyFollowing);
        showToast(
          currentlyFollowing
            ? `Unfollowed ${target?.displayName || 'creator'}`
            : `Following ${target?.displayName || 'creator'}`
        );
      } catch (err) {
        setLocalFollows((prev) => {
          const exists = prev.includes(targetCreatorId);
          showToast(
            exists
              ? `Unfollowed ${target?.displayName || 'creator'}`
              : `Following ${target?.displayName || 'creator'}`
          );
          return exists ? prev.filter((id) => id !== targetCreatorId) : [...prev, targetCreatorId];
        });
      }
    },
    [user, creatorsMap, followingIds, showToast]
  );

  const submitComment = useCallback(
    async (post: FeedPost, text: string) => {
      const clean = text.trim().slice(0, 300);
      if (!clean || !user) return;
      try {
        const profile = cloudProfile || (await ensureCreatorProfile(user));
        await addCommentInCloud(user.uid, profile, post.id, clean);
      } catch (err) {
        const newComment: PostComment = {
          id: `lcmt_${Date.now().toString(36)}`,
          postId: post.id,
          authorId: currentCreator.uid,
          authorName: currentCreator.displayName,
          authorPhotoURL: currentCreator.photoURL,
          text: clean,
          createdAtMs: Date.now(),
        };
        setLocalCommentsByPost((prev) => ({
          ...prev,
          [post.id]: [...(prev[post.id] || []), newComment],
        }));
      }
    },
    [user, cloudProfile, currentCreator]
  );

  const deletePost = useCallback(
    async (post: FeedPost) => {
      if (post.isLocal) {
        setLocalPosts((prev) => prev.filter((p) => p.id !== post.id));
        showToast('Post removed');
        return;
      }
      if (user) {
        try {
          await deletePostFromCloud(user.uid, post.id);
          showToast('Post deleted from cloud feed');
        } catch (err) {
          console.error('Delete post error:', err);
        }
      }
    },
    [user, showToast]
  );

  const updateMyProfile = useCallback(
    async (updates: {
      displayName: string;
      handle: string;
      bio: string;
      photoURL?: string;
    }) => {
      const safeName = updates.displayName.trim().slice(0, 60) || 'SnapFlow Creator';
      const safeHandle = sanitizeHandle(updates.handle);
      const safeBio = updates.bio.trim().slice(0, 200);

      if (user) {
        await updateCreatorProfileInCloud(user.uid, {
          displayName: safeName,
          handle: safeHandle,
          bio: safeBio,
          photoURL: updates.photoURL,
        });
        setCloudProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: safeName,
                handle: safeHandle,
                bio: safeBio,
                photoURL: updates.photoURL !== undefined ? updates.photoURL : prev.photoURL,
              }
            : prev
        );
        showToast('प्रोफाइल अपडेट हो गई!');
      } else {
        setLocalAccount((prev) => ({
          loginMethod: prev?.loginMethod || 'email',
          contact: prev?.contact || 'guest@snapflow.app',
          displayName: safeName,
          handle: safeHandle,
          bio: safeBio,
          photoURL: updates.photoURL !== undefined ? updates.photoURL : prev?.photoURL || '',
          createdAtMs: prev?.createdAtMs || Date.now(),
        }));
        setLocalPosts((prev) =>
          prev.map((p) =>
            p.authorId === 'guest_local_creator'
              ? {
                  ...p,
                  authorName: safeName,
                  authorHandle: safeHandle,
                  authorPhotoURL:
                    updates.photoURL !== undefined ? updates.photoURL : p.authorPhotoURL,
                }
              : p
          )
        );
        showToast('प्रोफाइल सेव हो गई!');
      }
    },
    [user, showToast]
  );

  const updateMyAvatar = useCallback(
    async (photoURL: string) => {
      await updateMyProfile({
        displayName: currentCreator.displayName,
        handle: currentCreator.handle,
        bio: currentCreator.bio,
        photoURL,
      });
      showToast('प्रोफाइल DP अपडेट हो गई!');
    },
    [updateMyProfile, currentCreator, showToast]
  );

  const CURRENT_VERSION = '1.0';
  const [latestVersion, setLatestVersion] = useState<string>(
    () => localStorage.getItem('snapflow_app_version') || CURRENT_VERSION
  );

  useEffect(() => {
    const unsub = subscribeAppConfig((v) => {
      setLatestVersion(v);
    });
    return unsub;
  }, []);

  const updateAvailable = latestVersion !== CURRENT_VERSION;

  const triggerUpdateNow = useCallback(async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      localStorage.setItem('snapflow_app_version', latestVersion);
    } catch {
      // ignore
    }
    window.location.reload();
  }, [latestVersion]);

  const pushVersion = useCallback(
    async (version: string) => {
      await pushNewUpdateVersion(version);
      showToast(`New update v${version} pushed to users!`);
    },
    [showToast]
  );

  const [chats, setChats] = useState<ChatThread[]>([]);
  const [activeChatUserId, setActiveChatUserId] = useState<string | null>(null);
  const [activeChatMessages, setActiveChatMessages] = useState<ChatMessage[]>([]);

  const activeMyUid = user?.uid || currentCreator.uid;

  useEffect(() => {
    const myUid = user?.uid;
    if (!myUid) {
      setChats([]);
      return;
    }
    const unsub = subscribeUserChats(myUid, (items) => {
      setChats(items);
    });
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (!activeChatUserId || !user?.uid) {
      setActiveChatMessages([]);
      return;
    }
    const myUid = user.uid;
    const chatId = [myUid, activeChatUserId].sort().join('_');
    const unsub = subscribeChatMessages(chatId, (msgs) => {
      setActiveChatMessages(msgs);
    });
    return unsub;
  }, [activeChatUserId, user?.uid]);

  const openChatWithUser = useCallback(
    (creatorId: string) => {
      if (creatorId === currentCreator.uid) return;
      setActiveChatUserId(creatorId);
      setActiveTab('messages');
    },
    [currentCreator.uid, setActiveTab]
  );

  const closeChat = useCallback(() => {
    setActiveChatUserId(null);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!activeChatUserId || !activeMyUid) return;
      const clean = text.trim().slice(0, 500);
      if (!clean) return;
      const chatId = [activeMyUid, activeChatUserId].sort().join('_');
      const participants = [activeMyUid, activeChatUserId];
      await sendDirectMessage(
        chatId,
        participants,
        activeMyUid,
        currentCreator.displayName,
        currentCreator.photoURL,
        clean
      );
    },
    [activeChatUserId, activeMyUid, currentCreator]
  );

  const [stories, setStories] = useState<Story[]>([]);
  const [activeStoryViewerUserId, setActiveStoryViewerUserId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeStories((items) => {
      setStories(items.length > 0 ? items : buildDemoStories());
    });
    return unsub;
  }, []);

  const openStoryViewer = useCallback((userId: string) => {
    setActiveStoryViewerUserId(userId);
  }, []);

  const closeStoryViewer = useCallback(() => {
    setActiveStoryViewerUserId(null);
  }, []);

  const [draftStoryMediaUrl, setDraftStoryMediaUrl] = useState<string | null>(null);

  const openStoryEditor = useCallback((mediaDataUrl: string) => {
    setDraftStoryMediaUrl(mediaDataUrl);
  }, []);

  const closeStoryEditor = useCallback(() => {
    setDraftStoryMediaUrl(null);
  }, []);

  const postNewStory = useCallback(
    async (mediaDataUrl: string) => {
      const myUid = user?.uid || currentCreator.uid;
      await publishStory(myUid, currentCreator.displayName, currentCreator.photoURL, mediaDataUrl);
      showToast('Your 24-hour story has been published!');
    },
    [user?.uid, currentCreator, showToast]
  );

  const postNewStoryWithEdits = useCallback(
    async (
      mediaDataUrl: string,
      audioTitle: string,
      audioArtist?: string,
      audioUrl?: string,
      filterCss?: string,
      textOverlay?: string
    ) => {
      const myUid = user?.uid || currentCreator.uid;
      await publishStory(
        myUid,
        currentCreator.displayName,
        currentCreator.photoURL,
        mediaDataUrl,
        audioTitle,
        audioArtist,
        audioUrl,
        filterCss,
        textOverlay
      );
      setDraftStoryMediaUrl(null);
      showToast('Your 24-hour story with music & edits has been published!');
    },
    [user?.uid, currentCreator, showToast]
  );

  const deleteStory = useCallback(
    async (storyId: string) => {
      await deleteStoryFromCloud(storyId);
      showToast('Story removed');
    },
    [showToast]
  );

  const value: AppContextValue = {
    activeTab,
    setActiveTab,
    activeStudioTool,
    openStudioTool,
    selectedCreatorId,
    openCreatorProfile,
    focusedPostId,
    openPostInFeed,
    activeHashtag,
    openHashtagExplorer,
    closeHashtagExplorer,
    user,
    localAccount,
    isLoggedIn,
    authReady,
    authBusy,
    authModalOpen,
    openAuthModal,
    closeAuthModal,
    currentCreator,
    signInWithGoogle,
    saveLocalAccount,
    logoutAccount,
    posts,
    creatorsMap,
    allCreators,
    likedPostIds,
    savedPostIds,
    followingIds,
    localCommentsByPost,
    publishDraft,
    openPublishModal,
    closePublishModal,
    publishToFeed,
    isBackgroundUploading,
    backgroundUploadProgress,
    startBackgroundUpload,
    isLiveModalOpen,
    openLiveModal,
    closeLiveModal,
    toggleLike,
    toggleSave,
    toggleFollow,
    submitComment,
    deletePost,
    updateMyProfile,
    updateMyAvatar,
    toastMessage,
    showToast,
    latestVersion,
    updateAvailable,
    pushNewUpdateVersion: pushVersion,
    triggerUpdateNow,
    chats,
    activeChatUserId,
    activeChatMessages,
    openChatWithUser,
    closeChat,
    sendMessage,
    stories,
    activeStoryViewerUserId,
    openStoryViewer,
    closeStoryViewer,
    postNewStory,
    deleteStory,
    draftStoryMediaUrl,
    openStoryEditor,
    closeStoryEditor,
    postNewStoryWithEdits,
    notifications,
    unreadNotificationsCount,
    isNotificationsPanelOpen,
    openNotificationsPanel,
    closeNotificationsPanel,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    isAdmin,
    activityLogs,
    blockUser,
    unblockUser,
    deleteUserAccount,
    deleteAdminContent,
    isMuted,
    setIsMuted,
    language,
    setLanguage,
    t,
    languageModalOpen,
    openLanguageModal,
    closeLanguageModal,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
