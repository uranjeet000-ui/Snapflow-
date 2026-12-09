import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { uploadToCloudinary } from '../utils/cloudinary';
import { sanitizeHandle } from '../data/demoData';
import type { ActivityLog, ChatMessage, ChatThread, CreatorProfile, FeedPost, PostComment, PublishDraft, Story } from '../types';
import { compressImageDataUrl } from '../utils/studioArt';
import { storeVideoBlob } from '../utils/videoStorage';
import { uploadMediaToTelegram, syncUserToSupabase, syncPostToSupabase, syncStoryToSupabase, syncCommentToSupabase } from './supabaseService';

function tsToMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function isQuotaError(error: unknown): boolean {
  const errStr = error instanceof Error ? error.message : String(error);
  return errStr.includes('Quota') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED');
}

/**
 * Ensures authenticated user has a public creator profile (zero PII)
 * and isolated private record in users_private/{uid}.
 */
export async function ensureCreatorProfile(user: User): Promise<CreatorProfile> {
  const creatorRef = doc(db, 'creators', user.uid);
  const privateRef = doc(db, 'users_private', user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(creatorRef);
  } catch (error) {
    const errStr = error instanceof Error ? error.message : String(error);
    if (errStr.includes('Quota') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED')) {
      console.warn('Firestore quota exceeded in ensureCreatorProfile. Using local profile.');
      return {
        uid: user.uid,
        displayName: user.displayName || 'Creator',
        handle: sanitizeHandle(user.displayName || 'creator'),
        photoURL: user.photoURL || '',
        bio: 'Visual storyteller on SnapFlow.',
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        isPublic: true,
        createdAtMs: Date.now(),
      };
    }
    handleFirestoreError(error, OperationType.GET, `creators/${user.uid}`);
  }

  // Isolate email PII into users_private/{uid}
  if (user.email) {
    try {
      const privSnap = await getDoc(privateRef);
      if (!privSnap.exists()) {
        await setDoc(privateRef, {
          uid: user.uid,
          email: user.email.slice(0, 254),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-blocking if email is unavailable or already synced
    }
  }

  if (existingSnap.exists()) {
    const d = existingSnap.data();
    const profile = {
      uid: user.uid,
      displayName: String(d.displayName || user.displayName || 'Creator'),
      handle: String(d.handle || sanitizeHandle(user.displayName || 'creator')),
      photoURL: String(d.photoURL || user.photoURL || ''),
      bio: String(d.bio || ''),
      followersCount: Number(d.followersCount || 0),
      followingCount: Number(d.followingCount || 0),
      postsCount: Number(d.postsCount || 0),
      isPublic: true,
      createdAtMs: tsToMs(d.createdAt),
    };
    void syncUserToSupabase(profile);
    return profile;
  }

  const displayName = (user.displayName || 'SnapFlow Creator').trim().slice(0, 60);
  const handleBase = sanitizeHandle(
    (user.displayName || user.email?.split('@')[0] || 'creator').replace(/\s+/g, '.')
  );
  const photoURL = (user.photoURL || '').slice(0, 500);
  const bio = 'Visual storyteller sharing edits & reels on SnapFlow — Edit, Create & Share.';

  try {
    await setDoc(creatorRef, {
      uid: user.uid,
      displayName,
      handle: handleBase,
      photoURL,
      bio,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `creators/${user.uid}`);
  }

  const newProfile = {
    uid: user.uid,
    displayName,
    handle: handleBase,
    photoURL,
    bio,
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    isPublic: true,
    createdAtMs: Date.now(),
  };
  void syncUserToSupabase(newProfile);
  return newProfile;
}

export async function updateCreatorProfileInCloud(
  uid: string,
  updates: { displayName: string; handle: string; bio: string; photoURL?: string }
): Promise<void> {
  const creatorRef = doc(db, 'creators', uid);
  const payload: Record<string, unknown> = {
    displayName: updates.displayName.trim().slice(0, 60) || 'Creator',
    handle: sanitizeHandle(updates.handle),
    bio: updates.bio.trim().slice(0, 200),
    updatedAt: serverTimestamp(),
  };
  if (typeof updates.photoURL === 'string') {
    let finalPhoto = updates.photoURL;
    if (finalPhoto.startsWith('data:image/') || finalPhoto.startsWith('blob:')) {
      try {
        const uploaded = await uploadToCloudinary(finalPhoto);
        if (uploaded) {
          finalPhoto = uploaded;
        }
      } catch {
        // Fallback
      }
    }
    payload.photoURL = finalPhoto.slice(0, 2000);
  }
  try {
    await updateDoc(creatorRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `creators/${uid}`);
  }
}

/**
 * Uploads media to Cloudinary API, falling back to compressed data URL if needed.
 */
async function uploadOrCompressMedia(
  uid: string,
  postId: string,
  rawMediaUrl: string,
  onProgress?: (p: number) => void
): Promise<string> {
  try {
    const uploaded = await uploadToCloudinary(rawMediaUrl, onProgress);
    if (uploaded) return uploaded;
  } catch {
    // Fallback
  }
  return compressImageDataUrl(rawMediaUrl, 500000, 1080);
}

export async function publishPostToCloud(
  user: User,
  creator: CreatorProfile,
  draft: PublishDraft,
  caption: string,
  onProgress?: (p: number) => void
): Promise<FeedPost> {
  const postId = generateId('post');
  let mediaUrl = draft.mediaUrl;
  let videoBlobUrl = draft.videoBlobUrl;

  if (videoBlobUrl) {
    try {
      await storeVideoBlob(postId, videoBlobUrl);
    } catch {
      // fallback
    }
  }

  try {
    const tgRes = await uploadMediaToTelegram(videoBlobUrl || mediaUrl, draft.mediaType, caption);
    if (tgRes && tgRes.streamUrl) {
      mediaUrl = tgRes.streamUrl;
      if (videoBlobUrl) videoBlobUrl = tgRes.streamUrl;
    }
  } catch {
    if (videoBlobUrl) {
      try {
        const uploadedVideo = await uploadToCloudinary(videoBlobUrl, (p) => {
          onProgress?.(Math.round(p * 0.9));
        });
        if (uploadedVideo) videoBlobUrl = uploadedVideo;
      } catch {}
    } else {
      mediaUrl = await uploadOrCompressMedia(user.uid, postId, draft.mediaUrl, (p) => {
        onProgress?.(Math.round(p * 0.9));
      });
    }
  }

  onProgress?.(95);

  const safeCaption = caption.trim().slice(0, 500);
  const safeAudioTitle = (draft.audioTitle || 'Original Audio').trim().slice(0, 80);
  const safeFilterCss = (draft.filterCss || 'none').trim().slice(0, 160);

  // Ensure creator profile doc exists in firestore
  await ensureCreatorProfile(user);

  const batch = writeBatch(db);
  const postRef = doc(db, 'posts', postId);
  const creatorRef = doc(db, 'creators', user.uid);

  batch.set(postRef, {
    authorId: user.uid,
    authorName: creator.displayName.slice(0, 60),
    authorHandle: sanitizeHandle(creator.handle),
    authorPhotoURL: (creator.photoURL || '').slice(0, 80000),
    mediaType: draft.mediaType,
    mediaUrl,
    caption: safeCaption,
    editorSource: draft.editorSource,
    audioTitle: safeAudioTitle,
    audioMood: draft.audioMood,
    motionPreset: draft.motionPreset,
    filterCss: safeFilterCss,
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(
    creatorRef,
    {
      postsCount: increment(1),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${postId}`);
  }

  const postResult: FeedPost = {
    id: postId,
    authorId: user.uid,
    authorName: creator.displayName,
    authorHandle: creator.handle,
    authorPhotoURL: creator.photoURL,
    mediaType: draft.mediaType,
    mediaUrl,
    videoBlobUrl,
    caption: safeCaption,
    editorSource: draft.editorSource,
    audioTitle: safeAudioTitle,
    audioMood: draft.audioMood,
    motionPreset: draft.motionPreset,
    filterCss: safeFilterCss,
    likesCount: 0,
    commentsCount: 0,
    visibility: 'public',
    createdAtMs: Date.now(),
  };

  void syncPostToSupabase(postResult);
  return postResult;
}

export async function deletePostFromCloud(uid: string, postId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'posts', postId));
  batch.update(doc(db, 'creators', uid), {
    postsCount: increment(-1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function toggleLikeInCloud(
  uid: string,
  postId: string,
  currentlyLiked: boolean
): Promise<void> {
  const likeId = `${postId}_${uid}`;
  const likeRef = doc(db, 'post_likes', likeId);
  const postRef = doc(db, 'posts', postId);
  const batch = writeBatch(db);

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.set(
      postRef,
      {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } else {
    batch.set(likeRef, {
      postId,
      userId: uid,
      createdAt: serverTimestamp(),
    });
    batch.set(
      postRef,
      {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `post_likes/${likeId}`);
  }
}

export async function addCommentInCloud(
  uid: string,
  creator: CreatorProfile,
  postId: string,
  text: string
): Promise<PostComment> {
  const cleanText = text.trim().slice(0, 300);
  if (!cleanText) {
    throw new Error('Comment cannot be empty');
  }
  const commentId = generateId('cmt');
  const commentRef = doc(db, 'posts', postId, 'comments', commentId);
  const postRef = doc(db, 'posts', postId);

  const batch = writeBatch(db);
  batch.set(commentRef, {
    postId,
    authorId: uid,
    authorName: creator.displayName.slice(0, 60),
    authorPhotoURL: (creator.photoURL || '').slice(0, 80000),
    text: cleanText,
    visibility: 'public',
    createdAt: serverTimestamp(),
  });
  batch.set(
    postRef,
    {
      commentsCount: increment(1),
      lastCommentId: commentId,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
  }

  const commentResult: PostComment = {
    id: commentId,
    postId,
    authorId: uid,
    authorName: creator.displayName,
    authorPhotoURL: creator.photoURL,
    text: cleanText,
    createdAtMs: Date.now(),
  };

  void syncCommentToSupabase(commentResult);
  return commentResult;
}

export async function toggleFollowInCloud(
  uid: string,
  targetId: string,
  currentlyFollowing: boolean
): Promise<void> {
  if (uid === targetId) return;
  const followId = `${uid}_${targetId}`;
  const followRef = doc(db, 'follows', followId);
  const targetCreatorRef = doc(db, 'creators', targetId);
  const myCreatorRef = doc(db, 'creators', uid);

  const batch = writeBatch(db);
  if (currentlyFollowing) {
    batch.delete(followRef);
    batch.update(targetCreatorRef, {
      followersCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    batch.update(myCreatorRef, {
      followingCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(followRef, {
      followerId: uid,
      targetId,
      createdAt: serverTimestamp(),
    });
    batch.update(targetCreatorRef, {
      followersCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.update(myCreatorRef, {
      followingCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `follows/${followId}`);
  }
}

export function subscribePublicPosts(
  onData: (posts: FeedPost[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const items: FeedPost[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorId: String(d.authorId || ''),
          authorName: String(d.authorName || 'Creator'),
          authorHandle: String(d.authorHandle || 'creator'),
          authorPhotoURL: String(d.authorPhotoURL || ''),
          mediaType: (d.mediaType || 'photo') as FeedPost['mediaType'],
          mediaUrl: String(d.mediaUrl || ''),
          caption: String(d.caption || ''),
          editorSource: (d.editorSource || 'photo') as FeedPost['editorSource'],
          audioTitle: String(d.audioTitle || 'Original Audio'),
          audioMood: (d.audioMood || 'none') as FeedPost['audioMood'],
          motionPreset: (d.motionPreset || 'none') as FeedPost['motionPreset'],
          filterCss: String(d.filterCss || 'none'),
          likesCount: Number(d.likesCount || 0),
          commentsCount: Number(d.commentsCount || 0),
          visibility: 'public',
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      const errStr = error instanceof Error ? error.message : String(error);
      if (errStr.includes('Quota') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED')) {
        console.warn('Firestore quota exceeded on posts subscription. Falling back to local data.');
        onData([]);
        return;
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'posts');
    }
  );
}

export function subscribePublicCreators(
  onData: (creators: CreatorProfile[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'creators'), where('isPublic', '==', true), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const items: CreatorProfile[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: docSnap.id,
          displayName: String(d.displayName || 'Creator'),
          handle: String(d.handle || 'creator'),
          photoURL: String(d.photoURL || ''),
          bio: String(d.bio || ''),
          followersCount: Number(d.followersCount || 0),
          followingCount: Number(d.followingCount || 0),
          postsCount: Number(d.postsCount || 0),
          isPublic: true,
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData([]);
        return;
      }
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'creators');
    }
  );
}

export function subscribeUserLikes(
  uid: string,
  onData: (likedPostIds: Set<string>) => void
): Unsubscribe {
  const q = query(collection(db, 'post_likes'), where('userId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const set = new Set<string>();
      snap.docs.forEach((d) => {
        const postId = d.data().postId;
        if (typeof postId === 'string') set.add(postId);
      });
      onData(set);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData(new Set());
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'post_likes');
    }
  );
}

export function subscribeUserFollows(
  uid: string,
  onData: (followingIds: Set<string>) => void
): Unsubscribe {
  const q = query(collection(db, 'follows'), where('followerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const set = new Set<string>();
      snap.docs.forEach((d) => {
        const targetId = d.data().targetId;
        if (typeof targetId === 'string') set.add(targetId);
      });
      onData(set);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData(new Set());
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'follows');
    }
  );
}

export function subscribePostComments(
  postId: string,
  onData: (comments: PostComment[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    where('visibility', '==', 'public'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: PostComment[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          postId: String(d.postId || postId),
          authorId: String(d.authorId || ''),
          authorName: String(d.authorName || 'Creator'),
          authorPhotoURL: String(d.authorPhotoURL || ''),
          text: String(d.text || ''),
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(items);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData([]);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `posts/${postId}/comments`);
    }
  );
}

export async function fetchPublicSnapshotOnce(): Promise<{
  posts: FeedPost[];
  creators: CreatorProfile[];
}> {
  try {
    const [postsSnap, creatorsSnap] = await Promise.all([
      getDocs(query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(40))),
      getDocs(query(collection(db, 'creators'), where('isPublic', '==', true), limit(50))),
    ]);
    const posts: FeedPost[] = postsSnap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          authorId: String(d.authorId || ''),
          authorName: String(d.authorName || 'Creator'),
          authorHandle: String(d.authorHandle || 'creator'),
          authorPhotoURL: String(d.authorPhotoURL || ''),
          mediaType: (d.mediaType || 'photo') as FeedPost['mediaType'],
          mediaUrl: String(d.mediaUrl || ''),
          caption: String(d.caption || ''),
          editorSource: (d.editorSource || 'photo') as FeedPost['editorSource'],
          audioTitle: String(d.audioTitle || 'Original Audio'),
          audioMood: (d.audioMood || 'none') as FeedPost['audioMood'],
          motionPreset: (d.motionPreset || 'none') as FeedPost['motionPreset'],
          filterCss: String(d.filterCss || 'none'),
          likesCount: Number(d.likesCount || 0),
          commentsCount: Number(d.commentsCount || 0),
          visibility: 'public' as const,
          createdAtMs: tsToMs(d.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    const creators: CreatorProfile[] = creatorsSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: docSnap.id,
        displayName: String(d.displayName || 'Creator'),
        handle: String(d.handle || 'creator'),
        photoURL: String(d.photoURL || ''),
        bio: String(d.bio || ''),
        followersCount: Number(d.followersCount || 0),
        followingCount: Number(d.followingCount || 0),
        postsCount: Number(d.postsCount || 0),
        isPublic: true,
        createdAtMs: tsToMs(d.createdAt),
      };
    });

    return { posts, creators };
  } catch {
    return { posts: [], creators: [] };
  }
}

export function subscribeAppConfig(onVersion: (v: string) => void): Unsubscribe {
  const ref = doc(db, 'settings', 'appConfig');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d && typeof d.latestVersion === 'string') {
          onVersion(d.latestVersion);
        }
      }
    },
    () => {}
  );
}

export async function pushNewUpdateVersion(newVersion: string): Promise<void> {
  const ref = doc(db, 'settings', 'appConfig');
  try {
    await setDoc(
      ref,
      {
        latestVersion: newVersion,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/appConfig');
  }
}

export function subscribeUserChats(
  uid: string,
  onData: (chats: ChatThread[]) => void
): Unsubscribe {
  const q = query(collection(db, 'chats'), where('participants', 'array-contains', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: ChatThread[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const participants = Array.isArray(d.participants) ? d.participants.map(String) : [];
        return {
          id: docSnap.id,
          participants,
          lastMessage: String(d.lastMessage || ''),
          lastMessageAtMs: tsToMs(d.lastMessageAt || d.updatedAt),
          updatedAtMs: tsToMs(d.updatedAt),
        };
      });
      items.sort(
        (a, b) => (b.lastMessageAtMs || b.updatedAtMs || 0) - (a.lastMessageAtMs || a.updatedAtMs || 0)
      );
      onData(items);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData([]);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'chats');
    }
  );
}

export function subscribeChatMessages(
  chatId: string,
  onData: (messages: ChatMessage[]) => void
): Unsubscribe {
  const q = query(collection(db, 'chats', chatId, 'messages'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const items: ChatMessage[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          chatId,
          senderId: String(d.senderId || ''),
          senderName: String(d.senderName || 'User'),
          senderPhotoURL: String(d.senderPhotoURL || ''),
          text: String(d.text || ''),
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(items);
    },
    (error) => {
      if (isQuotaError(error)) {
        onData([]);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `chats/${chatId}/messages`);
    }
  );
}

export async function sendDirectMessage(
  chatId: string,
  participants: string[],
  senderId: string,
  senderName: string,
  senderPhotoURL: string,
  text: string
): Promise<void> {
  const cleanText = text.trim().slice(0, 500);
  if (!cleanText) return;

  const chatRef = doc(db, 'chats', chatId);
  const messageId = generateId('msg');
  const messageRef = doc(db, 'chats', chatId, 'messages', messageId);

  const batch = writeBatch(db);

  batch.set(
    chatRef,
    {
      participants,
      lastMessage: cleanText,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  batch.set(messageRef, {
    chatId,
    senderId,
    senderName: senderName.slice(0, 60),
    senderPhotoURL: (senderPhotoURL || '').slice(0, 80000),
    text: cleanText,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chats/${chatId}/messages/${messageId}`);
  }
}

export function subscribeStories(onData: (stories: Story[]) => void): Unsubscribe {
  const now = Date.now();
  const q = query(collection(db, 'stories'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: Story[] = [];
      snap.docs.forEach((docSnap) => {
        const d = docSnap.data();
        const createdAtMs = tsToMs(d.createdAt);
        const expiresAtMs = Number(d.expiresAtMs || createdAtMs + 24 * 60 * 60 * 1000);
        // Filter out stories older than 24 hours
        if (expiresAtMs > now) {
          items.push({
            id: docSnap.id,
            userId: String(d.userId || ''),
            username: String(d.username || 'creator'),
            avatar: String(d.avatar || ''),
            mediaUrl: String(d.mediaUrl || ''),
            createdAtMs,
            expiresAtMs,
          });
        }
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      const errStr = error instanceof Error ? error.message : String(error);
      if (errStr.includes('Quota') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED')) {
        console.warn('Firestore quota exceeded on stories subscription. Falling back to local data.');
        onData([]);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, 'stories');
    }
  );
}

export async function publishStory(
  userId: string,
  username: string,
  avatar: string,
  mediaDataUrl: string,
  audioTitle?: string,
  audioArtist?: string,
  audioUrl?: string,
  filterCss?: string,
  textOverlay?: string
): Promise<void> {
  const storyId = generateId('story');
  let mediaUrl = mediaDataUrl;
  try {
    const tgRes = await uploadMediaToTelegram(mediaDataUrl, 'photo', 'Story');
    if (tgRes && tgRes.streamUrl) {
      mediaUrl = tgRes.streamUrl;
    } else {
      const uploaded = await uploadToCloudinary(mediaDataUrl);
      if (uploaded) mediaUrl = uploaded;
      else mediaUrl = await compressImageDataUrl(mediaDataUrl, 500000, 1080);
    }
  } catch {
    mediaUrl = await compressImageDataUrl(mediaDataUrl, 500000, 1080);
  }
  const now = Date.now();
  const expiresAtMs = now + 24 * 60 * 60 * 1000;
  const storyRef = doc(db, 'stories', storyId);

  try {
    await setDoc(storyRef, {
      userId,
      username: username.slice(0, 32),
      avatar: (avatar || '').slice(0, 2000),
      mediaUrl,
      audioTitle: (audioTitle || 'Original Story Audio').slice(0, 80),
      audioArtist: (audioArtist || '').slice(0, 80),
      audioUrl: (audioUrl || '').slice(0, 1000),
      filterCss: (filterCss || 'none').slice(0, 160),
      textOverlay: (textOverlay || '').slice(0, 100),
      createdAt: serverTimestamp(),
      expiresAtMs,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}`);
  }

  void syncStoryToSupabase({
    id: storyId,
    userId,
    username,
    avatar,
    mediaUrl,
    audioTitle,
    audioArtist,
    audioUrl,
    filterCss,
    textOverlay,
    createdAtMs: now,
    expiresAtMs,
  });
}

export async function deleteStoryFromCloud(storyId: string): Promise<void> {
  try {
    await writeBatch(db).delete(doc(db, 'stories', storyId)).commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function logUserActivity(
  userId: string,
  userName: string,
  userEmail: string,
  actionType: ActivityLog['actionType'],
  details: string
): Promise<void> {
  const logId = generateId('log');
  const ref = doc(db, 'activity_logs', logId);
  try {
    await setDoc(ref, {
      userId,
      userName: userName.slice(0, 60),
      userEmail: (userEmail || 'unknown').slice(0, 100),
      actionType,
      details: details.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking log error
    console.error('Failed to log activity:', error);
  }
}

export function subscribeActivityLogs(onData: (logs: ActivityLog[]) => void): Unsubscribe {
  const q = query(collection(db, 'activity_logs'), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items: ActivityLog[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          userId: String(d.userId || ''),
          userName: String(d.userName || 'User'),
          userEmail: String(d.userEmail || ''),
          actionType: (d.actionType || 'LOGIN') as ActivityLog['actionType'],
          details: String(d.details || ''),
          createdAtMs: tsToMs(d.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'activity_logs');
    }
  );
}

export async function setUserBlockedInCloud(userId: string, isBlocked: boolean): Promise<void> {
  const ref = doc(db, 'creators', userId);
  try {
    await updateDoc(ref, {
      isBlocked,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `creators/${userId}`);
  }
}

export async function deleteUserAccountFromCloud(userId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'creators', userId));
  batch.delete(doc(db, 'users_private', userId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `creators/${userId}`);
  }
}

export async function deleteContentFromCloud(contentId: string, contentType: 'post' | 'story'): Promise<void> {
  const path = contentType === 'post' ? `posts/${contentId}` : `stories/${contentId}`;
  try {
    await writeBatch(db).delete(doc(db, contentType === 'post' ? 'posts' : 'stories', contentId)).commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}



