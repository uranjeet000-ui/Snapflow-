import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Cloud,
  Edit3,
  Film,
  Heart,
  Image as ImageIcon,
  LayoutTemplate,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  Share2,
  Shield,
  Smartphone,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactCount } from '../data/demoData';
import type { MediaType } from '../types';
import { cropAndCompressAvatar } from '../utils/studioArt';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';
import { AuthSetupCard } from './AuthSetupModal';
import { CreatorAvatar } from './CreatorAvatar';
import { UserAvatarButton } from './UserAvatarButton';

export function CreatorProfileView() {
  const {
    selectedCreatorId,
    currentCreator,
    creatorsMap,
    allCreators,
    posts,
    followingIds,
    toggleFollow,
    openPostInFeed,
    openStudioTool,
    openChatWithUser,
    openCreatorProfile,
    openStoryViewer,
    postNewStory,
    stories,
    setActiveTab,
    user,
    localAccount,
    isLoggedIn,
    authBusy,
    signInWithGoogle,
    logoutAccount,
    updateMyProfile,
    updateMyAvatar,
    deletePost,
    showToast,
    latestVersion,
    pushNewUpdateVersion,
  } = useApp();

  const dpInputRef = useRef<HTMLInputElement | null>(null);
  const [mediaFilter, setMediaFilter] = useState<'all' | MediaType>('all');
  const [editing, setEditing] = useState(false);
  const [updatingDp, setUpdatingDp] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [listModalType, setListModalType] = useState<'followers' | 'following' | null>(null);

  const profileId = selectedCreatorId || currentCreator.uid;
  const profile = creatorsMap[profileId] || currentCreator;
  const isOwnProfile = profile.uid === currentCreator.uid;
  const isFollowing = followingIds.has(profile.uid);

  const [showShareModal, setShowShareModal] = useState(false);
  const profileUrl = `${window.location.origin}/?profile=${encodeURIComponent(profile.handle)}`;

  const handleShareClick = async () => {
    const shareText = `Check out ${profile.displayName}'s (@${profile.handle}) profile on SnapFlow — Edit, Create & Share!`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.displayName} on SnapFlow`,
          text: shareText,
          url: profileUrl,
        });
        return;
      } catch {
        // Fallback to modal
      }
    }
    setShowShareModal(true);
  };

  const handleCopyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      showToast('Profile link copied to clipboard!');
      setShowShareModal(false);
    } catch {
      showToast('Failed to copy link');
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Check out ${profile.displayName}'s (@${profile.handle}) profile on SnapFlow: ${profileUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    setShowShareModal(false);
  };

  const storyInputRef = useRef<HTMLInputElement | null>(null);

  const profileStories = useMemo(() => {
    return stories.filter((s) => s.userId === profile.uid && s.expiresAtMs > Date.now());
  }, [stories, profile.uid]);

  const hasStory = profileStories.length > 0;

  const handleStoryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          await postNewStory(reader.result);
          showToast('Story published successfully!');
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const followingUsers = useMemo(() => {
    let targetFollowingUids: string[] = [];
    if (profile.uid === currentCreator.uid) {
      targetFollowingUids = Array.from(followingIds);
    } else if (profile.uid === 'demo_ananya') {
      targetFollowingUids = ['demo_rahul', 'demo_priya', 'demo_rohit'];
    } else if (profile.uid === 'demo_rahul') {
      targetFollowingUids = ['demo_ananya', 'demo_vikram'];
    } else {
      targetFollowingUids = allCreators.filter((c) => c.uid !== profile.uid).map(c => c.uid).slice(0, 3);
    }
    return targetFollowingUids.map((uid) => creatorsMap[uid]).filter(Boolean);
  }, [profile.uid, currentCreator.uid, followingIds, allCreators, creatorsMap]);

  const followersUsers = useMemo(() => {
    const followers: any[] = [];
    allCreators.forEach((c) => {
      if (c.uid === profile.uid) return;
      let cFollowing: string[] = [];
      if (c.uid === currentCreator.uid) {
        cFollowing = Array.from(followingIds);
      } else if (c.uid === 'demo_ananya') {
        cFollowing = ['demo_rahul', 'demo_priya', 'demo_rohit'];
      } else if (c.uid === 'demo_rahul') {
        cFollowing = ['demo_ananya', 'demo_vikram'];
      } else {
        cFollowing = allCreators.map(x => x.uid).filter(id => id !== c.uid).slice(0, 2);
      }
      if (cFollowing.includes(profile.uid) || (profile.uid === currentCreator.uid && followingIds.has(c.uid))) {
        followers.push(c);
      }
    });
    if (profile.uid !== currentCreator.uid && followingIds.has(profile.uid)) {
      if (!followers.some(f => f.uid === currentCreator.uid)) {
        followers.push(currentCreator);
      }
    }
    return followers;
  }, [profile.uid, currentCreator, allCreators, followingIds, creatorsMap]);

  const loggedInEmail = user?.email || (localAccount?.loginMethod === 'email' ? localAccount.contact : '');
  const isAdmin = isOwnProfile && loggedInEmail.toLowerCase() === 'uranjeet000@gmail.com';

  const [editName, setEditName] = useState(profile.displayName);
  const [editHandle, setEditHandle] = useState(`@${profile.handle}`);
  const [editBio, setEditBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);

  const creatorPosts = useMemo(() => {
    const owned = posts.filter((p) => p.authorId === profile.uid);
    if (mediaFilter === 'all') return owned;
    return owned.filter((p) => p.mediaType === mediaFilter);
  }, [posts, profile.uid, mediaFilter]);

  const totalPostsCount = useMemo(
    () => posts.filter((p) => p.authorId === profile.uid).length,
    [posts, profile.uid]
  );

  // If viewing own profile while logged out, show the dedicated SnapFlow Login & Profile Setup screen
  if (isOwnProfile && !isLoggedIn) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28">
        <AuthSetupCard mode="inline" />
      </div>
    );
  }

  // Admin Screen View
  if (showAdminPanel && isAdmin) {
    const totalUsersCount = Object.keys(creatorsMap).length;
    const totalPostsCountNum = posts.length;
    const latest10Posts = [...posts].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 10);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-8">
        <button
          type="button"
          onClick={() => setShowAdminPanel(false)}
          className="inline-flex items-center gap-2 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Profile
        </button>

        <div className="bg-zinc-900/90 border border-amber-500/30 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold text-zinc-100 flex items-center gap-2">
                <Shield className="w-6 h-6 text-amber-400" />
                Admin Moderation Panel
              </h1>
              <p className="text-xs text-zinc-400 mt-1 font-mono">
                Authorized Admin: {loggedInEmail}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-center">
                <div className="text-xs text-zinc-400">Total Users</div>
                <div className="text-lg font-bold font-mono text-amber-400">{totalUsersCount}</div>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-center">
                <div className="text-xs text-zinc-400">Total Posts</div>
                <div className="text-lg font-bold font-mono text-amber-400">{totalPostsCountNum}</div>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-base font-bold text-zinc-100">App Updates & Version Control</h2>
                <p className="text-xs text-zinc-400">Current version: v{latestVersion}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const nextVer = (parseFloat(latestVersion || '1.0') + 0.1).toFixed(1);
                  const promptVal = window.prompt('Enter new version to push to all users:', nextVer);
                  if (promptVal) {
                    await pushNewUpdateVersion(promptVal.trim());
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-colors shadow cursor-pointer"
              >
                Push New Update to Users
              </button>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800">
            <h2 className="text-lg font-bold text-zinc-100">Latest 10 Posts</h2>
            {latest10Posts.length === 0 ? (
              <p className="text-sm text-zinc-400">No posts available.</p>
            ) : (
              <div className="space-y-3">
                {latest10Posts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between gap-4 p-3.5 bg-zinc-950 border border-zinc-800/80 rounded-xl"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={post.mediaUrl}
                        alt="Post thumbnail"
                        className="w-12 h-12 object-cover rounded-lg shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
                          <span className="text-zinc-200 font-medium">@{post.authorHandle}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(post.createdAtMs).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-zinc-200 truncate mt-0.5">
                          {post.caption || '(No caption)'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm('Delete this post from Firebase?')) {
                          await deletePost(post);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const openEditForm = () => {
    setEditName(profile.displayName);
    setEditHandle(`@${profile.handle}`);
    setEditBio(profile.bio);
    setEditing(true);
  };

  const handleDpChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUpdatingDp(true);
    try {
      const cropped = await cropAndCompressAvatar(file, 300, 65000);
      await updateMyAvatar(cropped);
    } catch {
      showToast('DP अपडेट करने में समस्या आई।');
    } finally {
      setUpdatingDp(false);
      e.target.value = '';
    }
  };

  const handleEditHandleInput = (raw: string) => {
    let val = raw.trim().toLowerCase().replace(/[^a-z0-9_.@]/g, '');
    if (val && !val.startsWith('@')) val = `@${val}`;
    setEditHandle(val.slice(0, 33));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile({
        displayName: editName,
        handle: editHandle.replace(/^@+/, ''),
        bio: editBio,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const privateContactDisplay = user?.email
    ? { type: 'email' as const, value: user.email }
    : localAccount
      ? { type: localAccount.loginMethod, value: localAccount.contact }
      : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-8">
      {/* Hidden DP file picker for instant 300x300 crop */}
      {isOwnProfile && (
        <input
          ref={dpInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleDpChange(e)}
          className="hidden"
        />
      )}

      {/* Back to Feed link when viewing another creator */}
      {!isOwnProfile && (
        <button
          type="button"
          onClick={() => setActiveTab('feed')}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Social Feed
        </button>
      )}

      {/* Profile Header */}
      <section className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          {/* Interactive DP Avatar (Instagram style: view story if active or add story) */}
          <div className="flex flex-col items-center sm:items-start gap-2.5 shrink-0">
            <input
              ref={storyInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={(e) => void handleStoryFileChange(e)}
              className="hidden"
            />
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (hasStory) {
                    openStoryViewer(profile.uid);
                  } else if (isOwnProfile) {
                    storyInputRef.current?.click();
                  }
                }}
                aria-label={profile.displayName + "'s story"}
                className={`relative rounded-full p-0.5 cursor-pointer transition-transform active:scale-95 ${
                  hasStory
                    ? 'bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 p-[2.5px]'
                    : 'border border-zinc-800'
                }`}
              >
                <div className="bg-zinc-950 rounded-full p-0.5">
                  <CreatorAvatar
                    name={profile.displayName}
                    photoURL={profile.photoURL}
                    size="xl"
                    className="border-0"
                  />
                </div>
              </button>

              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => storyInputRef.current?.click()}
                  aria-label="Add to story"
                  className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center border-2 border-zinc-950 shadow transition-transform active:scale-90 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100 truncate">
                  {profile.displayName}
                </h1>
                <p className="text-sm text-amber-400 font-mono font-medium mt-0.5">
                  @{profile.handle}
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {!isOwnProfile ? (
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void toggleFollow(profile.uid)}
                      className={`px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                        isFollowing
                          ? 'bg-zinc-800 border border-zinc-700 text-zinc-100 hover:bg-zinc-700'
                          : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-4 h-4" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" />
                          Follow
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openChatWithUser(profile.uid)}
                      className="px-4 py-1.5 bg-zinc-800 border border-zinc-600 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                    >
                      Messaging
                    </button>
                    <button
                      type="button"
                      onClick={handleShareClick}
                      className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer border border-zinc-700"
                    >
                      <Share2 className="w-4 h-4 text-amber-400" />
                      Share Profile
                    </button>
                  </div>
                ) : (
                  <>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setShowAdminPanel(true)}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer shadow-lg shadow-amber-500/20"
                      >
                        <Shield className="w-4 h-4" />
                        Admin Panel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openEditForm}
                      className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      नाम / यूज़रनेम बदलें
                    </button>
                    <button
                      type="button"
                      onClick={handleShareClick}
                      className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer border border-zinc-700"
                    >
                      <Share2 className="w-4 h-4 text-amber-400" />
                      Share Profile
                    </button>
                    {!user && (
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => void signInWithGoogle()}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Cloud className="w-4 h-4" />
                        Cloud Sync
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void logoutAccount()}
                      className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 text-rose-400 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </>
                )}
              </div>
            </div>

            {isOwnProfile && privateContactDisplay && (
              <div className="inline-flex items-center gap-2 text-xs text-zinc-400 font-mono">
                {privateContactDisplay.type === 'email' ? (
                  <Mail className="w-3.5 h-3.5 text-zinc-500" />
                ) : (
                  <Smartphone className="w-3.5 h-3.5 text-zinc-500" />
                )}
                <span>
                  {privateContactDisplay.type === 'mobile'
                    ? `+91 ${privateContactDisplay.value}`
                    : privateContactDisplay.value}
                </span>
                <span className="text-zinc-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-sans text-zinc-500">
                  {user ? 'Cloud synced' : 'Local account'}
                </span>
              </div>
            )}

            {profile.bio && (
              <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">{profile.bio}</p>
            )}

            {/* Stats Row (Tabular Numerals, Clean Unboxed Typography) */}
            <div className="flex items-center gap-6 pt-2 border-t border-zinc-800/80">
              <div>
                <span className="text-lg font-bold font-mono tabular-nums text-zinc-100">
                  {formatCompactCount(Math.max(profile.postsCount, totalPostsCount))}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5">Posts</span>
              </div>
              <button
                type="button"
                onClick={() => setListModalType('followers')}
                className="cursor-pointer group text-left"
              >
                <span className="text-lg font-bold font-mono tabular-nums text-zinc-100 group-hover:text-amber-400 transition-colors">
                  {formatCompactCount(profile.followersCount)}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5 group-hover:text-amber-400/80 transition-colors">Followers</span>
              </button>
              <button
                type="button"
                onClick={() => setListModalType('following')}
                className="cursor-pointer group text-left"
              >
                <span className="text-lg font-bold font-mono tabular-nums text-zinc-100 group-hover:text-amber-400 transition-colors">
                  {formatCompactCount(profile.followingCount)}
                </span>
                <span className="text-xs text-zinc-400 ml-1.5 group-hover:text-amber-400/80 transition-colors">Following</span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline Edit Form for Own Profile */}
        {editing && isOwnProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 pt-6 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div className="sm:col-span-2 flex items-center gap-4 p-4 bg-zinc-950 border border-zinc-800 rounded-xl">
              <CreatorAvatar name={editName} photoURL={profile.photoURL} size="lg" />
              <div>
                <div className="text-xs font-semibold text-zinc-100">Profile Photo</div>
                <button
                  type="button"
                  disabled={updatingDp}
                  onClick={() => dpInputRef.current?.click()}
                  className="mt-1 px-3.5 py-1.5 rounded-lg bg-zinc-900 border border-amber-500/60 hover:border-amber-400 text-amber-400 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {updatingDp ? 'Updating...' : 'Change Profile Photo'}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                आपका पूरा नाम (Full Name)
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                यूज़रनेम (Username)
              </label>
              <input
                type="text"
                required
                maxLength={33}
                value={editHandle}
                onChange={(e) => handleEditHandleInput(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500/70"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio</label>
              <textarea
                rows={2}
                maxLength={200}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70 resize-none"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-xl text-sm text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'सेव करें'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Media Filter Tabs + Creator Posts Grid */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800/80 rounded-xl">
            {(
              [
                { id: 'all', label: 'All Work' },
                { id: 'reel', label: 'Reels' },
                { id: 'photo', label: 'Photos' },
                { id: 'poster', label: 'Posters' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMediaFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mediaFilter === tab.id
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {isOwnProfile && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={async () => {
                  const blackReels = posts.filter(
                    (p) => p.authorId === profile.uid && p.mediaType === 'reel' && (!p.videoBlobUrl || p.mediaUrl.startsWith('blob:'))
                  );
                  if (blackReels.length === 0) {
                    showToast('कोई पुरानी काली या बिना वीडियो डेटा वाली रील नहीं मिली।');
                    return;
                  }
                  if (window.confirm(`क्या आप ${blackReels.length} पुरानी काली रील्स को हटाना चाहते हैं?`)) {
                    for (const r of blackReels) {
                      await deletePost(r);
                    }
                    showToast(`${blackReels.length} पुरानी काली रील्स साफ़ कर दी गईं!`);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 text-rose-400 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>पुराने काली रील्स साफ़ करें</span>
              </button>
              <button
                type="button"
                onClick={() => openStudioTool('photo')}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                Create New Post
              </button>
            </div>
          )}
        </div>

        {creatorPosts.length === 0 ? (
          <div className="py-16 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-2xl space-y-3">
            <p className="text-base font-medium text-zinc-200">No published work here yet</p>
            <p className="text-sm text-zinc-400">
              {isOwnProfile
                ? 'Open Photo Editor, Video Reel Maker, or Poster Maker and tap "Post to App Feed".'
                : 'This creator has not shared posts in this category yet.'}
            </p>
            {isOwnProfile && (
              <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => openStudioTool('photo')}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold cursor-pointer"
                >
                  Photo Editor
                </button>
                <button
                  type="button"
                  onClick={() => openStudioTool('video')}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  Video Reel Maker
                </button>
                <button
                  type="button"
                  onClick={() => openStudioTool('poster')}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold cursor-pointer"
                >
                  Poster Maker
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {creatorPosts.map((post) => (
              <div
                key={post.id}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800/80 text-left cursor-pointer"
                onClick={() => openPostInFeed(post.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    openPostInFeed(post.id);
                  }
                }}
              >
                {post.mediaType === 'reel' ? (
                  <video
                    src={getCloudinaryVideoUrl(post.videoBlobUrl || post.mediaUrl)}
                    poster={post.mediaUrl && !post.mediaUrl.startsWith('data:video') ? post.mediaUrl : undefined}
                    preload="metadata"
                    muted
                    playsInline
                    {...{ 'webkit-playsinline': 'true' } as any}
                    loop
                    controls
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    style={{ filter: post.filterCss }}
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption || post.mediaType}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    style={{ filter: post.filterCss }}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

                <div className="absolute top-3 left-3 text-white/90 drop-shadow">
                  {post.mediaType === 'reel' ? (
                    <Film className="w-4 h-4" />
                  ) : post.mediaType === 'poster' ? (
                    <LayoutTemplate className="w-4 h-4" />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                </div>

                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (window.confirm('क्या आप इस पोस्ट/रील को डिलीट करना चाहते हैं?')) {
                        await deletePost(post);
                        showToast('पोस्ट डिलीट कर दी गई।');
                      }
                    }}
                    aria-label="Delete post"
                    className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/70 backdrop-blur-md flex items-center justify-center text-rose-400 hover:bg-black hover:text-rose-300 transition-colors cursor-pointer border border-rose-500/30 shadow-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-xs text-white font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5" />
                    {formatCompactCount(post.likesCount)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {formatCompactCount(post.commentsCount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Followers & Following List Modal */}
      {listModalType && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setListModalType(null)}
        >
          <div
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-100 capitalize">
                {listModalType === 'followers' ? 'Followers' : 'Following'} ({listModalType === 'followers' ? followersUsers.length : followingUsers.length})
              </h3>
              <button
                type="button"
                onClick={() => setListModalType(null)}
                className="text-zinc-400 hover:text-zinc-100 text-lg px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {(listModalType === 'followers' ? followersUsers : followingUsers).length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-400">
                  No {listModalType} found.
                </div>
              ) : (
                (listModalType === 'followers' ? followersUsers : followingUsers).map((u) => {
                  const isUserFollowing = followingIds.has(u.uid);
                  const isMe = u.uid === currentCreator.uid;

                  return (
                    <div
                      key={u.uid}
                      className="flex items-center justify-between gap-3 p-3 bg-zinc-900/60 border border-zinc-800/80 rounded-xl hover:bg-zinc-900 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <UserAvatarButton userId={u.uid} name={u.displayName} photoURL={u.photoURL} size="md" />
                        <button
                          type="button"
                          onClick={() => {
                            setListModalType(null);
                            openCreatorProfile(u.uid);
                          }}
                          className="min-w-0 text-left cursor-pointer flex-1"
                        >
                          <div className="text-sm font-semibold text-zinc-100 truncate hover:text-amber-400">
                            {u.displayName}
                          </div>
                          <div className="text-xs text-zinc-400 font-mono tabular-nums truncate">
                            @{u.handle}
                          </div>
                        </button>
                      </div>

                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => void toggleFollow(u.uid)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                            isUserFollowing
                              ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                              : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                          }`}
                        >
                          {isUserFollowing ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3.5 h-3.5" />
                              Follow
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-100">Share Profile</h3>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="text-zinc-400 hover:text-zinc-100 cursor-pointer p-1 text-lg font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Share @{profile.handle}&apos;s direct profile link with friends on WhatsApp or copy link.
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                Share via WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopyProfileLink}
                className="w-full py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer border border-zinc-700"
              >
                Copy Link
              </button>
              {typeof navigator !== 'undefined' && navigator.share && (
                <button
                  type="button"
                  onClick={async () => {
                    setShowShareModal(false);
                    try {
                      await navigator.share({
                        title: `${profile.displayName} on SnapFlow`,
                        text: `Check out ${profile.displayName}'s profile on SnapFlow`,
                        url: profileUrl,
                      });
                    } catch {}
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  More Options...
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
