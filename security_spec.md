# KalaFlow Studio — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: Private user emails live strictly in `/users_private/{userId}` with owner-only `get`/`create`/`update` and `list: false`. Public `/creators/{creatorId}` documents never contain email, phone, or address fields.
2. **Creator Integrity**: A user can only create `/creators/{creatorId}` where `creatorId == request.auth.uid`, `uid == request.auth.uid`, initial counters (`followersCount`, `followingCount`, `postsCount`) equal `0`, and `createdAt == request.time`.
3. **Post Integrity**: A post in `/posts/{postId}` requires an existing creator document for `request.auth.uid`, `authorId == request.auth.uid`, `likesCount == 0`, `commentsCount == 0`, `visibility == 'public'`, and strict server timestamps (`request.time`).
4. **Atomic Likes**: Creating `/post_likes/{postId}_{uid}` MUST atomically increment `/posts/{postId}.likesCount` by `+1` in the same batch (`getAfter`), and incrementing `likesCount` on `/posts/{postId}` MUST atomically verify `existsAfter` on `/post_likes/{postId}_{uid}`. Deleting a like enforces the exact reverse `-1` invariant.
5. **Atomic Comments**: Creating `/posts/{postId}/comments/{commentId}` requires parent `/posts/{postId}` to exist with `visibility == 'public'` and atomically increments `commentsCount` by `+1` while recording `lastCommentId == commentId`.
6. **Atomic Follows**: Creating `/follows/{followerId}_{targetId}` forbids self-follows (`followerId != targetId`), requires both creator profiles to exist, and atomically increments `target.followersCount` by `+1` and `follower.followingCount` by `+1`. Unfollowing enforces the exact reverse `-1` invariant.
7. **Verified Writes**: Every write operation mandates `request.auth != null && request.auth.token.email_verified == true`.
8. **Zero Shadow Fields & Strict Size Bounds**: Every collection enforces `keys().hasAll(...) && keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on every update action, `isValidId()` on single-document path variables, and `.size()` limits on every string.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Post Create**: Creating `/posts/p1` with an extra key `isFeatured: true` -> MUST FAIL (`hasOnly`).
2. **Identity Spoofing on Post Create**: Authenticated as `userA`, creating `/posts/p2` with `authorId: 'userB'` -> MUST FAIL (`authorId == request.auth.uid`).
3. **Unverified Email Write**: Authenticated with `email_verified: false`, creating `/creators/userA` -> MUST FAIL (`isVerifiedUser()`).
4. **PII Cross-Read**: Authenticated as `userB`, attempting `get` on `/users_private/userA` -> MUST FAIL (`userId == request.auth.uid`).
5. **Client Timestamp Forgery**: Creating `/posts/p3` with backdated `createdAt` (`!= request.time`) -> MUST FAIL (`Temporal Integrity`).
6. **Inflated Initial Counters**: Creating `/posts/p4` with `likesCount: 9999` -> MUST FAIL (`likesCount == 0`).
7. **Non-Atomic Like Inflation**: Updating `/posts/p1` with `likesCount: existing + 1` without creating `/post_likes/p1_userB` in the same batch -> MUST FAIL (`existsAfter`).
8. **Self-Follow Exploit**: Creating `/follows/userA_userA` with `followerId == targetId` -> MUST FAIL (`followerId != targetId`).
9. **ID Poisoning**: Creating `/posts/../../../evil$$$` or a 300-char ID -> MUST FAIL (`isValidId`).
10. **Value Poisoning on Update**: Updating `/posts/p1` caption with a 2,000-character string or boolean -> MUST FAIL (`isValidPost(incoming())`).
11. **Immutable Field Tampering**: Owner attempting to change `authorId` or `createdAt` on `/posts/p1` -> MUST FAIL (`affectedKeys().hasOnly(['caption', 'updatedAt'])`).
12. **Orphan Comment Injection**: Creating `/posts/nonexistent/comments/c1` -> MUST FAIL (`exists(/databases/$(database)/documents/posts/$(postId))`).
