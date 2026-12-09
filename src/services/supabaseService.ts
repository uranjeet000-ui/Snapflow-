import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://supabase.co';
const SUPABASE_KEY = 'sb_publishable_JcZZXXIHdLJrilqGSAXZRA_2-d3_ey';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true }
});

export async function uploadMediaToTelegram(mediaUrl: string, mediaType: string, caption?: string): Promise<{ fileId: string; streamUrl: string }> {
  try {
    const res = await fetch('/api/telegram/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mediaUrl, mediaType, caption })
    });
    const data = await res.json();
    if (data.success && data.streamUrl) {
      return { fileId: data.fileId, streamUrl: data.streamUrl };
    }
  } catch (err) {
    console.warn('Telegram upload route error, using direct media fallback:', err);
  }
  return { fileId: `tg_file_${Date.now()}`, streamUrl: mediaUrl };
}

export async function syncUserToSupabase(user: { uid: string; displayName: string; handle: string; photoURL: string; bio: string; followersCount: number; followingCount: number; postsCount: number }) {
  try {
    const { error } = await supabase.from('users').upsert({
      id: user.uid,
      display_name: user.displayName,
      handle: user.handle,
      photo_url: user.photoURL,
      bio: user.bio,
      followers_count: user.followersCount,
      following_count: user.followingCount,
      posts_count: user.postsCount,
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' });
    if (error) console.warn('Supabase users sync warning:', error.message);
  } catch (err) {
    console.warn('Supabase users sync error:', err);
  }
}

export async function syncPostToSupabase(post: { id: string; authorId: string; authorName: string; authorHandle: string; authorPhotoURL: string; mediaType: string; mediaUrl: string; caption: string; likesCount: number; commentsCount: number; createdAtMs: number }) {
  try {
    const { error } = await supabase.from('posts').upsert({
      id: post.id,
      author_id: post.authorId,
      author_name: post.authorName,
      author_handle: post.authorHandle,
      author_photo_url: post.authorPhotoURL,
      media_type: post.mediaType,
      media_url: post.mediaUrl,
      caption: post.caption,
      likes_count: post.likesCount,
      comments_count: post.commentsCount,
      created_at: new Date(post.createdAtMs).toISOString()
    }, { onConflict: 'id' });
    if (error) console.warn('Supabase posts sync warning:', error.message);
  } catch (err) {
    console.warn('Supabase posts sync error:', err);
  }
}

export async function syncStoryToSupabase(story: { id: string; userId: string; username: string; avatar: string; mediaUrl: string; audioTitle?: string; audioArtist?: string; audioUrl?: string; filterCss?: string; textOverlay?: string; createdAtMs: number; expiresAtMs: number }) {
  try {
    const { error } = await supabase.from('stories').upsert({
      id: story.id,
      user_id: story.userId,
      username: story.username,
      avatar: story.avatar,
      media_url: story.mediaUrl,
      created_at: new Date(story.createdAtMs).toISOString(),
      expires_at: new Date(story.expiresAtMs).toISOString()
    }, { onConflict: 'id' });
    if (error) console.warn('Supabase stories sync warning:', error.message);
  } catch (err) {
    console.warn('Supabase stories sync error:', err);
  }
}

export async function syncCommentToSupabase(comment: { id: string; postId: string; authorId: string; authorName: string; authorPhotoURL: string; text: string; createdAtMs: number }) {
  try {
    const { error } = await supabase.from('comments').upsert({
      id: comment.id,
      post_id: comment.postId,
      author_id: comment.authorId,
      author_name: comment.authorName,
      author_photo_url: comment.authorPhotoURL,
      text: comment.text,
      created_at: new Date(comment.createdAtMs).toISOString()
    }, { onConflict: 'id' });
    if (error) console.warn('Supabase comments sync warning:', error.message);
  } catch (err) {
    console.warn('Supabase comments sync error:', err);
  }
}
