import React, { useState, useMemo } from 'react';
import { X, Shield, Users, Activity, FileText, Trash2, Ban, CheckCircle2, UserCheck, Flame, RefreshCw, Database, Download, Copy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactCount } from '../data/demoData';

interface AdminPanelModalProps {
  onClose: () => void;
}

export function AdminPanelModal({ onClose }: { onClose: () => void }) {
  const {
    isAdmin,
    user,
    localAccount,
    allCreators,
    posts,
    stories,
    activityLogs,
    blockUser,
    unblockUser,
    deleteUserAccount,
    deleteAdminContent,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'recovery' | 'logs' | 'content'>('stats');
  const [contentFilter, setContentFilter] = useState<'all' | 'posts' | 'reels' | 'stories'>('all');

  // Security check: if not admin, show access denied
  if (!isAdmin) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
        <div className="bg-zinc-950 border border-red-500/30 rounded-2xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-zinc-100">Access Denied (Unauthorized)</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            This Super Admin Dashboard is restricted exclusively to the administrator email: <span className="text-amber-400 font-mono">uranjeet000@gmail.com</span>. You are signed in as {user?.email || localAccount?.contact || 'Guest'}.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Stats calculation
  const totalUsers = allCreators.length;
  // Online count: creators who logged in or had activity within last 15 minutes, or demo online status
  const onlineUsersCount = useMemo(() => {
    const fifteenMinsAgo = Date.now() - 15 * 60 * 1000;
    return allCreators.filter((c) => (c.lastLoginAtMs && c.lastLoginAtMs > fifteenMinsAgo) || c.isOnline || c.uid === user?.uid).length || 1;
  }, [allCreators, user?.uid]);

  const totalPostsAndReels = posts.length;
  const totalStories = stories.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 animate-in fade-in duration-200">
      <div className="w-full max-w-5xl bg-zinc-950 border border-amber-500/30 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-zinc-100 font-display tracking-tight">Super Admin Dashboard</h1>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider">
                  Admin Verified
                </span>
              </div>
              <p className="text-xs text-zinc-400 font-mono">Logged in as {user?.email || localAccount?.contact || 'uranjeet000@gmail.com'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Panel"
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Navigation */}
        <div className="grid grid-cols-5 border-b border-zinc-800 bg-zinc-950 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`py-3 px-2 sm:px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'stats'
                ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span className="truncate">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`py-3 px-2 sm:px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'users'
                ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span className="truncate">Users ({totalUsers})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('recovery')}
            className={`py-3 px-2 sm:px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'recovery'
                ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span className="truncate">Data Recovery & UIDs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`py-3 px-2 sm:px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'logs'
                ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Activity className="w-4 h-4 shrink-0" />
            <span className="truncate">Logs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`py-3 px-2 sm:px-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'content'
                ? 'border-amber-500 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate">Content</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* TAB 1: DASHBOARD STATS */}
          {activeTab === 'stats' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between shadow">
                  <div>
                    <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1">Total Users</div>
                    <div className="text-3xl font-extrabold text-zinc-100 font-display">{totalUsers}</div>
                    <div className="text-[11px] text-amber-400 mt-1 font-mono">Registered Creators & Guest Accounts</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between shadow">
                  <div>
                    <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1">Online Users</div>
                    <div className="text-3xl font-extrabold text-emerald-400 font-display flex items-center gap-2">
                      <span>{onlineUsersCount}</span>
                      <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <div className="text-[11px] text-emerald-400/80 mt-1 font-mono">Currently Active Sessions</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between shadow">
                  <div>
                    <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1">Total Posts & Reels</div>
                    <div className="text-3xl font-extrabold text-amber-400 font-display">{totalPostsAndReels}</div>
                    <div className="text-[11px] text-zinc-400 mt-1 font-mono">{totalStories} Active 24h Stories</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
                    <FileText className="w-6 h-6" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800 space-y-3">
                  <h3 className="text-sm font-bold text-zinc-200">System Overview</h3>
                  <div className="space-y-2 text-xs text-zinc-400">
                    <div className="flex justify-between py-1.5 border-b border-zinc-800/60">
                      <span>Database Engine</span>
                      <span className="font-mono text-zinc-200">Firestore Cloud (Enterprise)</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-800/60">
                      <span>Admin Privilege</span>
                      <span className="font-mono text-amber-400">Granted (uranjeet000@gmail.com)</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-800/60">
                      <span>Storage Mode</span>
                      <span className="font-mono text-zinc-200">Cloudinary + Local Cache</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800 space-y-3">
                  <h3 className="text-sm font-bold text-zinc-200">Quick Actions</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('users')}
                      className="p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold text-zinc-100">Manage Users</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">Block / Unblock / Delete</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('content')}
                      className="p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-left cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-bold text-zinc-100">Content Moderation</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">Review posts & reels</div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: DATA RECOVERY & ALL USER IDS */}
          {activeTab === 'recovery' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-100 font-display">Data Recovery & All User IDs (UIDs)</h3>
                  <p className="text-xs text-zinc-400">Complete database records export, disaster recovery, and master directory of all user UIDs.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const allUidsText = allCreators.map(c => `${c.displayName} (@${c.handle}): ${c.uid}`).join('\n');
                      navigator.clipboard.writeText(allUidsText);
                      showToast('All User IDs copied to clipboard!');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copy All User IDs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const backupData = {
                        app: 'SnapFlow',
                        exportedAt: new Date().toISOString(),
                        firestoreDb: 'ai-studio-snapflow-ee863f96-8ddd-4b1b-8b54-deb1076f9f4d',
                        creators: allCreators,
                        posts,
                        stories,
                        activityLogs,
                      };
                      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `snapflow_full_backup_${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      showToast('All database records exported successfully!');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-amber-400" />
                    <span>Export All Data (JSON)</span>
                  </button>
                </div>
              </div>

              {/* Firestore Status Card */}
              <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>Firestore Database & Recovery Status</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                    ONLINE & SYNCED
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Database ID: <span className="font-mono text-amber-400">ai-studio-snapflow-ee863f96-8ddd-4b1b-8b54-deb1076f9f4d</span>. All user records, posts, stories, and real-time logs are securely persisted and available for point-in-time recovery and audit.
                </p>
              </div>

              {/* All User IDs Directory */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">All Registered User IDs Directory ({allCreators.length})</h4>
                  <span className="text-[11px] font-mono text-zinc-500">Click UID to copy</span>
                </div>

                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {allCreators.map((c) => (
                    <div
                      key={c.uid}
                      className="p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={c.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'}
                          alt={c.displayName}
                          className="w-9 h-9 rounded-full object-cover border border-zinc-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-zinc-100 truncate">{c.displayName}</div>
                          <div className="text-[11px] text-zinc-400 font-mono truncate">@{c.handle}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="font-mono text-[11px] text-amber-400 bg-zinc-950 px-2.5 py-1 rounded-lg border border-zinc-800 truncate max-w-[220px]" title={c.uid}>
                          UID: {c.uid}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(c.uid);
                            showToast(`Copied UID for @${c.handle}`);
                          }}
                          className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-amber-400 transition-colors cursor-pointer"
                          title="Copy User ID"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: USER MANAGEMENT LIST */}
          {activeTab === 'users' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-zinc-200">Registered Users List</h3>
                  <p className="text-xs text-zinc-400">View creator profiles, online status, block or delete accounts.</p>
                </div>
                <div className="text-xs font-mono text-zinc-400">Total: {allCreators.length}</div>
              </div>

              <div className="space-y-2.5">
                {allCreators.map((creator) => {
                  const isOnline = creator.isOnline || creator.uid === user?.uid;
                  return (
                    <div
                      key={creator.uid}
                      className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={creator.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'}
                            alt={creator.displayName}
                            className="w-11 h-11 rounded-full object-cover border border-zinc-700"
                          />
                          <span
                            className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-zinc-950 ${
                              isOnline ? 'bg-emerald-500' : 'bg-zinc-600'
                            }`}
                            title={isOnline ? 'Online' : 'Offline'}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-zinc-100 truncate">{creator.displayName}</span>
                            {creator.isBlocked && (
                              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 text-[10px] font-bold">
                                BLOCKED
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-400 font-mono truncate">@{creator.handle} • UID: {creator.uid.slice(0, 10)}...</div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            {formatCompactCount(creator.followersCount)} followers • {creator.postsCount || 0} posts
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-medium font-mono ${isOnline ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800 text-zinc-400'}`}>
                          {isOnline ? 'Online' : 'Offline'}
                        </span>

                        {creator.isBlocked ? (
                          <button
                            type="button"
                            onClick={() => void unblockUser(creator.uid)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Unblock</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void blockUser(creator.uid)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Block</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete user ${creator.displayName}?`)) {
                              void deleteUserAccount(creator.uid);
                            }
                          }}
                          aria-label="Delete User"
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: LIVE ACTIVITY LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-zinc-200">Live Activity Logs (गतिविधि रिकॉर्ड)</h3>
                  <p className="text-xs text-zinc-400">Track user logins, logouts, post uploads, and content actions in real-time.</p>
                </div>
                <div className="text-xs font-mono text-zinc-400">{activityLogs.length} events recorded</div>
              </div>

              <div className="space-y-2">
                {activityLogs.length === 0 ? (
                  <div className="py-16 text-center text-zinc-400 text-xs">
                    No activity logs recorded yet. Logins and uploads will appear here in real-time.
                  </div>
                ) : (
                  activityLogs.map((log) => {
                    const dateStr = new Date(log.createdAtMs).toLocaleString();
                    return (
                      <div
                        key={log.id}
                        className="p-3.5 rounded-xl bg-zinc-900/50 border border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-zinc-800 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 font-mono text-xs font-bold">
                            {log.actionType[0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-zinc-100">{log.userName}</span>
                              <span className="text-zinc-500 font-mono text-[11px]">({log.userEmail})</span>
                              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] font-mono font-semibold">
                                {log.actionType}
                              </span>
                            </div>
                            <div className="text-zinc-300 mt-1">{log.details}</div>
                          </div>
                        </div>

                        <div className="text-[11px] font-mono text-zinc-500 shrink-0 self-end sm:self-center">
                          {dateStr}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CONTENT CONTROL */}
          {activeTab === 'content' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-200">Content Control & Moderation</h3>
                  <p className="text-xs text-zinc-400">View and moderate all Posts, Reels, and Stories across all users.</p>
                </div>
                <div className="flex items-center gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs font-medium">
                  {(['all', 'posts', 'reels', 'stories'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setContentFilter(f)}
                      className={`px-3 py-1 rounded-lg capitalize transition-colors cursor-pointer ${
                        contentFilter === f ? 'bg-amber-500 text-zinc-950 font-bold' : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {contentFilter !== 'stories' &&
                  posts
                    .filter((p) => contentFilter === 'all' || (contentFilter === 'reels' ? p.mediaType === 'reel' : p.mediaType !== 'reel'))
                    .map((post) => (
                      <div
                        key={post.id}
                        className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow"
                      >
                        <div>
                          <div className="relative aspect-video bg-zinc-950">
                            <img
                              src={post.mediaUrl}
                              alt={post.caption}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-amber-400 font-mono text-[10px] font-bold uppercase">
                              {post.mediaType}
                            </span>
                          </div>
                          <div className="p-3 space-y-1">
                            <div className="text-xs font-bold text-zinc-100 truncate">@{post.authorHandle}</div>
                            <p className="text-xs text-zinc-300 line-clamp-2">{post.caption || 'No caption'}</p>
                          </div>
                        </div>

                        <div className="p-3 pt-0 border-t border-zinc-800/60 flex items-center justify-between mt-2 pt-2">
                          <span className="text-[11px] font-mono text-zinc-500">
                            {new Date(post.createdAtMs).toLocaleDateString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Delete this post/reel immediately?')) {
                                void deleteAdminContent(post.id, 'post');
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Post</span>
                          </button>
                        </div>
                      </div>
                    ))}

                {contentFilter !== 'posts' &&
                  contentFilter !== 'reels' &&
                  stories.map((story) => (
                    <div
                      key={story.id}
                      className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow"
                    >
                      <div>
                        <div className="relative aspect-video bg-zinc-950">
                          <img
                            src={story.mediaUrl}
                            alt={story.username}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/60 backdrop-blur-md text-purple-400 font-mono text-[10px] font-bold uppercase">
                            Story
                          </span>
                        </div>
                        <div className="p-3 space-y-1">
                          <div className="text-xs font-bold text-zinc-100 truncate">{story.username}</div>
                          <p className="text-[11px] text-zinc-400 font-mono">Expires in 24h</p>
                        </div>
                      </div>

                      <div className="p-3 pt-0 border-t border-zinc-800/60 flex items-center justify-between mt-2 pt-2">
                        <span className="text-[11px] font-mono text-zinc-500">
                          {new Date(story.createdAtMs).toLocaleDateString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('Delete this story immediately?')) {
                              void deleteAdminContent(story.id, 'story');
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Story</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/40 flex items-center justify-between text-xs text-zinc-400">
          <span>SnapFlow Super Admin Security Protocol v1.0</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-bold transition-colors cursor-pointer"
          >
            Close Panel
          </button>
        </div>

      </div>
    </div>
  );
}
