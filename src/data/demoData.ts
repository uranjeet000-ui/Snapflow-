import type { CreatorProfile, FeedPost, PostComment, Story } from '../types';
import { renderCreatorAvatar, renderStudioArtwork } from '../utils/studioArt';

export function formatCompactCount(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (safe >= 1_000) return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(safe);
}

export function formatRelativeTime(timestampMs: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function sanitizeHandle(raw: string, fallback = 'creator'): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 28);
  return cleaned.length >= 2 ? cleaned : `${fallback}_${Math.floor(100 + Math.random() * 900)}`;
}

export function buildDemoCreators(): CreatorProfile[] {
  const now = Date.now();
  return [
    {
      uid: 'demo_snapflow_official',
      displayName: 'SnapFlow',
      handle: 'snapfloww11',
      photoURL: renderCreatorAvatar('SF', '#d97706', '#27272a'),
      bio: 'Official SnapFlow Creator Account — Edit, Create & Share.',
      followersCount: 5420,
      followingCount: 12,
      postsCount: 5,
      isPublic: true,
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 60 * 24 * 30,
    },
    {
      uid: 'demo_ranjeet_uikey',
      displayName: 'Ranjeet Uikey',
      handle: 'ranjeet.uikey',
      photoURL: renderCreatorAvatar('RU', '#f59e0b', '#18181b'),
      bio: 'Creator & builder of SnapFlow — Visual stories, reels & editorial photo art.',
      followersCount: 4150,
      followingCount: 38,
      postsCount: 3,
      isPublic: true,
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 60 * 24 * 28,
    },
    {
      uid: 'demo_ananya',
      displayName: 'Ananya Verma',
      handle: 'ananya.frames',
      photoURL: renderCreatorAvatar('AV', '#b45309', '#27272a'),
      bio: 'Documentary travel reels & warm sandstone color grading across Rajasthan.',
      followersCount: 1420,
      followingCount: 184,
      postsCount: 2,
      isPublic: true,
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 60 * 24 * 18,
    },
    {
      uid: 'demo_rohan',
      displayName: 'Rohan Kulkarni',
      handle: 'rohan.cuts',
      photoURL: renderCreatorAvatar('RK', '#0369a1', '#18181b'),
      bio: 'Night street reels, monsoon cinema & ambient lo-fi edits from Mumbai.',
      followersCount: 2890,
      followingCount: 92,
      postsCount: 2,
      isPublic: true,
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 60 * 24 * 25,
    },
    {
      uid: 'demo_meera',
      displayName: 'Meera Deshmukh',
      handle: 'meera.atelier',
      photoURL: renderCreatorAvatar('MD', '#9a3412', '#1c1917'),
      bio: 'Ceramic artist & editorial poster designer crafting slow visual stories.',
      followersCount: 965,
      followingCount: 140,
      postsCount: 2,
      isPublic: true,
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 60 * 24 * 12,
    },
  ];
}

export function buildDemoPosts(): FeedPost[] {
  const now = Date.now();
  const creators = buildDemoCreators();
  const [official, ranjeet, ananya, rohan, meera] = creators;

  return [
    {
      id: 'demo_reel_ranjeet',
      authorId: ranjeet.uid,
      authorName: ranjeet.displayName,
      authorHandle: ranjeet.handle,
      authorPhotoURL: ranjeet.photoURL,
      mediaType: 'reel',
      mediaUrl: renderStudioArtwork('mumbai_monsoon', 720, 1280),
      caption: 'Building SnapFlow with passion & precision — crafting modern storytelling tools for everyone.',
      editorSource: 'video',
      audioTitle: 'SnapFlow Anthem · Original Mix',
      audioMood: 'ambient',
      motionPreset: 'cinematic',
      filterCss: 'contrast(1.08) saturate(1.1)',
      likesCount: 840,
      commentsCount: 6,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 20,
    },
    {
      id: 'demo_reel_jaipur',
      authorId: ananya.uid,
      authorName: ananya.displayName,
      authorHandle: ananya.handle,
      authorPhotoURL: ananya.photoURL,
      mediaType: 'reel',
      mediaUrl: renderStudioArtwork('jaipur_sunset', 720, 1280),
      caption: 'Golden hour sandstone shadows in Jaipur — graded in SnapFlow Video Editor with warm 35mm grain.',
      editorSource: 'video',
      audioTitle: 'Jaipur Dusk · Lo-Fi Sketch',
      audioMood: 'lofi',
      motionPreset: 'zoom-in',
      filterCss: 'contrast(1.06) saturate(1.12)',
      likesCount: 342,
      commentsCount: 2,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 48,
    },
    {
      id: 'demo_reel_mumbai',
      authorId: rohan.uid,
      authorName: rohan.displayName,
      authorHandle: rohan.handle,
      authorPhotoURL: rohan.photoURL,
      mediaType: 'reel',
      mediaUrl: renderStudioArtwork('mumbai_monsoon', 720, 1280),
      caption: 'Marine Drive monsoon reflections at 9 PM. Sound ON for the ambient rain mix.',
      editorSource: 'video',
      audioTitle: 'Monsoon Asphalt · Rain Bed',
      audioMood: 'monsoon',
      motionPreset: 'cinematic',
      filterCss: 'contrast(1.1) saturate(1.08)',
      likesCount: 618,
      commentsCount: 2,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 140,
    },
    {
      id: 'demo_poster_concert',
      authorId: meera.uid,
      authorName: meera.displayName,
      authorHandle: meera.handle,
      authorPhotoURL: meera.photoURL,
      mediaType: 'poster',
      mediaUrl: renderStudioArtwork('indie_concert', 720, 960),
      caption: 'Acoustic Loft Sessions Vol. 04 — Poster crafted in SnapFlow Poster Maker. Saturday 7 PM, Bandra.',
      editorSource: 'poster',
      audioTitle: 'Warm Strings · Indie Loop',
      audioMood: 'indie',
      motionPreset: 'none',
      filterCss: 'contrast(1.05)',
      likesCount: 215,
      commentsCount: 1,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 280,
    },
    {
      id: 'demo_reel_himalaya',
      authorId: rohan.uid,
      authorName: rohan.displayName,
      authorHandle: rohan.handle,
      authorPhotoURL: rohan.photoURL,
      mediaType: 'reel',
      mediaUrl: renderStudioArtwork('himalayan_dawn', 720, 1280),
      caption: '5:40 AM above the pine clouds in Uttarakhand. Slow pan motion preset + cool dawn grade.',
      editorSource: 'video',
      audioTitle: 'Ridge Mist · Ambient Pad',
      audioMood: 'ambient',
      motionPreset: 'pan-left',
      filterCss: 'contrast(1.04) brightness(1.02)',
      likesCount: 489,
      commentsCount: 1,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 520,
    },
    {
      id: 'demo_photo_pottery',
      authorId: meera.uid,
      authorName: meera.displayName,
      authorHandle: meera.handle,
      authorPhotoURL: meera.photoURL,
      mediaType: 'photo',
      mediaUrl: renderStudioArtwork('pottery_studio', 720, 1280),
      caption: 'Morning light across freshly thrown stoneware. Edited with SnapFlow Photo Editor warm matte curve.',
      editorSource: 'photo',
      audioTitle: 'Original Silence',
      audioMood: 'none',
      motionPreset: 'none',
      filterCss: 'contrast(1.08) sepia(0.08)',
      likesCount: 174,
      commentsCount: 1,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 880,
    },
    {
      id: 'demo_photo_thar',
      authorId: ananya.uid,
      authorName: ananya.displayName,
      authorHandle: ananya.handle,
      authorPhotoURL: ananya.photoURL,
      mediaType: 'photo',
      mediaUrl: renderStudioArtwork('desert_dusk', 720, 960),
      caption: 'Thar dusk geometry after sandstorm clearance — zero filters, just natural warmth & contrast.',
      editorSource: 'photo',
      audioTitle: 'Original Silence',
      audioMood: 'none',
      motionPreset: 'none',
      filterCss: 'saturate(1.1)',
      likesCount: 291,
      commentsCount: 0,
      visibility: 'public',
      isDemo: true,
      createdAtMs: now - 1000 * 60 * 1440,
    },
  ];
}

export function buildDemoComments(): Record<string, PostComment[]> {
  const now = Date.now();
  const [ananya, rohan, meera] = buildDemoCreators();
  return {
    demo_reel_jaipur: [
      {
        id: 'dc_1',
        postId: 'demo_reel_jaipur',
        authorId: rohan.uid,
        authorName: rohan.displayName,
        authorPhotoURL: rohan.photoURL,
        text: 'Those golden shadow lines through the arches look straight out of a film print.',
        createdAtMs: now - 1000 * 60 * 32,
      },
      {
        id: 'dc_2',
        postId: 'demo_reel_jaipur',
        authorId: meera.uid,
        authorName: meera.displayName,
        authorPhotoURL: meera.photoURL,
        text: 'कमाल की कलर ग्रेडिंग है! Warm Jaipur preset एकदम सूट कर रहा है।',
        createdAtMs: now - 1000 * 60 * 18,
      },
    ],
    demo_reel_mumbai: [
      {
        id: 'dc_3',
        postId: 'demo_reel_mumbai',
        authorId: ananya.uid,
        authorName: ananya.displayName,
        authorPhotoURL: ananya.photoURL,
        text: 'Rain reflections + ambient soundtrack feels so calming.',
        createdAtMs: now - 1000 * 60 * 95,
      },
      {
        id: 'dc_4',
        postId: 'demo_reel_mumbai',
        authorId: meera.uid,
        authorName: meera.displayName,
        authorPhotoURL: meera.photoURL,
        text: 'Mumbai monsoon vibe captured perfectly.',
        createdAtMs: now - 1000 * 60 * 44,
      },
    ],
    demo_poster_concert: [
      {
        id: 'dc_5',
        postId: 'demo_poster_concert',
        authorId: rohan.uid,
        authorName: rohan.displayName,
        authorPhotoURL: rohan.photoURL,
        text: 'Super clean poster layout, saving a seat for Saturday.',
        createdAtMs: now - 1000 * 60 * 190,
      },
    ],
    demo_reel_himalaya: [
      {
        id: 'dc_6',
        postId: 'demo_reel_himalaya',
        authorId: ananya.uid,
        authorName: ananya.displayName,
        authorPhotoURL: ananya.photoURL,
        text: 'That layered mist above the ridges is unreal.',
        createdAtMs: now - 1000 * 60 * 400,
      },
    ],
    demo_photo_pottery: [
      {
        id: 'dc_7',
        postId: 'demo_photo_pottery',
        authorId: rohan.uid,
        authorName: rohan.displayName,
        authorPhotoURL: rohan.photoURL,
        text: 'Love the side-window light falloff on the clay texture.',
        createdAtMs: now - 1000 * 60 * 620,
      },
    ],
  };
}

export function buildDemoStories(): Story[] {
  const now = Date.now();
  const creators = buildDemoCreators();
  return [
    {
      id: 'demo_story_1',
      userId: creators[1].uid,
      username: creators[1].handle,
      avatar: creators[1].photoURL,
      mediaUrl: renderStudioArtwork('jaipur_sunset', 720, 1280),
      createdAtMs: now - 1000 * 60 * 60 * 4,
      expiresAtMs: now + 1000 * 60 * 60 * 20,
    },
    {
      id: 'demo_story_2',
      userId: creators[2].uid,
      username: creators[2].handle,
      avatar: creators[2].photoURL,
      mediaUrl: renderStudioArtwork('mumbai_monsoon', 720, 1280),
      createdAtMs: now - 1000 * 60 * 60 * 6,
      expiresAtMs: now + 1000 * 60 * 60 * 18,
    },
    {
      id: 'demo_story_3',
      userId: creators[3].uid,
      username: creators[3].handle,
      avatar: creators[3].photoURL,
      mediaUrl: renderStudioArtwork('indie_concert', 720, 960),
      createdAtMs: now - 1000 * 60 * 60 * 2,
      expiresAtMs: now + 1000 * 60 * 60 * 22,
    },
  ];
}

export function buildDemoNotifications(): import('../types').AppNotification[] {
  const now = Date.now();
  const creators = buildDemoCreators();
  const [, ranjeet, ananya, rohan, meera] = creators;
  return [
    {
      id: 'notif_1',
      type: 'follow',
      actorId: ananya.uid,
      actorName: ananya.displayName,
      actorPhotoURL: ananya.photoURL,
      createdAtMs: now - 1000 * 60 * 12,
      isRead: false,
    },
    {
      id: 'notif_2',
      type: 'like',
      actorId: rohan.uid,
      actorName: rohan.displayName,
      actorPhotoURL: rohan.photoURL,
      postId: 'demo_reel_ranjeet',
      postThumbnailUrl: renderStudioArtwork('mumbai_monsoon', 120, 120),
      createdAtMs: now - 1000 * 60 * 35,
      isRead: false,
    },
    {
      id: 'notif_3',
      type: 'comment',
      actorId: meera.uid,
      actorName: meera.displayName,
      actorPhotoURL: meera.photoURL,
      postId: 'demo_reel_ranjeet',
      postThumbnailUrl: renderStudioArtwork('mumbai_monsoon', 120, 120),
      commentText: 'कमाल की कलर ग्रेडिंग है! Warm Jaipur preset एकदम सूट कर रहा है।',
      createdAtMs: now - 1000 * 60 * 120,
      isRead: false,
    },
    {
      id: 'notif_4',
      type: 'like',
      actorId: ranjeet.uid,
      actorName: ranjeet.displayName,
      actorPhotoURL: ranjeet.photoURL,
      postId: 'demo_reel_jaipur',
      postThumbnailUrl: renderStudioArtwork('jaipur_sunset', 120, 120),
      createdAtMs: now - 1000 * 60 * 240,
      isRead: true,
    },
    {
      id: 'notif_5',
      type: 'follow',
      actorId: rohan.uid,
      actorName: rohan.displayName,
      actorPhotoURL: rohan.photoURL,
      createdAtMs: now - 1000 * 60 * 60 * 5,
      isRead: true,
    },
  ];
}


