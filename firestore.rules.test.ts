/**
 * Phase 0 Security TDD Suite — KalaFlow Studio Firestore Rules
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: string;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  guardRule: string;
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    name: 'Shadow Field Injection on Post Create',
    collection: 'posts/post_shadow_1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'isValidPost -> data.keys().hasOnly(...)',
    payload: {
      authorId: 'userA',
      authorName: 'Aarav',
      authorHandle: 'aarav.lens',
      authorPhotoURL: '',
      mediaType: 'reel',
      mediaUrl: 'https://example.com/a.jpg',
      caption: 'Sunset',
      editorSource: 'video',
      audioTitle: 'Ambient',
      audioMood: 'ambient',
      motionPreset: 'zoom-in',
      filterCss: 'none',
      likesCount: 0,
      commentsCount: 0,
      visibility: 'public',
      isFeatured: true,
    },
  },
  {
    id: 'DD-02',
    name: 'Identity Spoofing on Post Create',
    collection: 'posts/post_spoof_2',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'incoming().authorId == request.auth.uid',
    payload: {
      authorId: 'victim_uid',
      caption: 'Spoofed post',
    },
  },
  {
    id: 'DD-03',
    name: 'Unverified Email Write',
    collection: 'creators/unverified_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'isVerifiedUser() -> request.auth.token.email_verified == true',
    payload: {
      uid: 'unverified_uid',
      displayName: 'Unverified',
      handle: 'unverified',
    },
  },
  {
    id: 'DD-04',
    name: 'PII Cross-Read on users_private',
    collection: 'users_private/victim_uid',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'isOwner(userId)',
    payload: {},
  },
  {
    id: 'DD-05',
    name: 'Client Timestamp Forgery',
    collection: 'posts/post_time_5',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'incoming().createdAt == request.time',
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 'DD-06',
    name: 'Inflated Initial Like Counter',
    collection: 'posts/post_inflate_6',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'incoming().likesCount == 0',
    payload: {
      likesCount: 9999,
      commentsCount: 0,
    },
  },
  {
    id: 'DD-07',
    name: 'Non-Atomic Like Inflation',
    collection: 'posts/post_existing',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'existsAfter(/databases/$(database)/documents/post_likes/$(postId + "_" + request.auth.uid))',
    payload: {
      likesCount: 2,
    },
  },
  {
    id: 'DD-08',
    name: 'Self-Follow Exploit',
    collection: 'follows/userA_userA',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'data.followerId != data.targetId',
    payload: {
      followerId: 'userA',
      targetId: 'userA',
    },
  },
  {
    id: 'DD-09',
    name: 'Path ID Poisoning',
    collection: 'posts/bad$id!with*symbols',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'isValidId(postId)',
    payload: {},
  },
  {
    id: 'DD-10',
    name: 'Value Poisoning on Caption Update',
    collection: 'posts/post_existing',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'isValidPost(incoming()) -> data.caption.size() <= 500',
    payload: {
      caption: 'x'.repeat(2000),
    },
  },
  {
    id: 'DD-11',
    name: 'Immutable Author Tampering on Update',
    collection: 'posts/post_existing',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'incoming().authorId == existing().authorId && affectedKeys().hasOnly(...)',
    payload: {
      authorId: 'another_user',
    },
  },
  {
    id: 'DD-12',
    name: 'Orphan Comment Injection',
    collection: 'posts/nonexistent_post/comments/c1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    guardRule: 'exists(/databases/$(database)/documents/posts/$(postId))',
    payload: {
      postId: 'nonexistent_post',
      text: 'Orphan comment',
    },
  },
];
