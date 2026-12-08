/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, reload } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import { ensureCreatorProfile, updateCreatorProfileInCloud } from '../services/socialService';
import { X, Mail, Globe } from 'lucide-react';

interface AuthSetupCardProps {
  mode?: 'modal' | 'inline';
  onClose?: () => void;
}

export function AuthSetupCard({ mode = 'inline', onClose }: AuthSetupCardProps) {
  const { saveLocalAccount, signInWithGoogle } = useApp();
  const auth = getAuth();
  const [step, setStep] = useState<'auth' | 'verify' | 'profile'>('auth');
  const [isLogin, setIsLogin] = useState(false);

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Profile setup state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [msg, setMsg] = useState('');

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      if (isLogin) {
        const res = await signInWithEmailAndPassword(auth, email, password);
        if (res.user.emailVerified) {
          setStep('profile');
        } else {
          await sendEmailVerification(res.user);
          setStep('verify');
        }
      } else {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(res.user);
        setStep('verify');
      }
    } catch (err: any) {
      setMsg(err.message || 'Login/Signup mein error aaya');
    }
  };

  const handleCheckVerify = async () => {
    if (auth.currentUser) {
      await reload(auth.currentUser);
      if (auth.currentUser.emailVerified) {
        setStep('profile');
        setMsg('');
      } else {
        setMsg('Pehle apna Gmail inbox kholkar link par click karein!');
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    const cleanUser = username.startsWith('@') ? username : `@${username}`;
    const handle = cleanUser.replace(/^@+/, '');
    try {
      if (auth.currentUser) {
        await ensureCreatorProfile(auth.currentUser);
        await updateCreatorProfileInCloud(auth.currentUser.uid, {
          displayName: name,
          handle,
          bio: 'Visual storyteller on SnapFlow — Edit, Create & Share.',
        });
      }
    } catch {}
    saveLocalAccount({
      loginMethod: 'email',
      contact: email.toLowerCase() || 'user@snapflow.app',
      displayName: name,
      handle,
    });
    if (onClose) onClose();
  };

  const cardBody = (
    <div
      className="w-full max-w-md bg-zinc-900 border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-5 relative shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      {mode === 'modal' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 min-w-[40px] min-h-[40px] rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="text-center space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-amber-400">SnapFlow</h2>
        <p className="text-xs text-zinc-400">Edit, Create & Share — Secure Authentication</p>
      </div>

      {step === 'auth' && (
        <div className="space-y-4">
          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle();
                if (onClose) onClose();
              } catch (err: any) {
                setMsg(err.message || 'Google sign-in error');
              }
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-zinc-950 border border-zinc-700 hover:border-amber-500 text-zinc-100 text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer shadow"
          >
            <Globe className="w-4 h-4 text-amber-400" />
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <div className="flex-1 h-px bg-zinc-800" />
            <span>OR LOGIN WITH EMAIL</span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                placeholder="name@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 bg-black border border-zinc-700 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-3 bg-black border border-zinc-700 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button type="submit" className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg">
              {isLogin ? 'Log In' : 'Sign Up (Verify Email)'}
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-xs text-zinc-400 hover:text-zinc-200 underline cursor-pointer pt-1"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
            </button>
          </form>
        </div>
      )}

      {step === 'verify' && (
        <div className="space-y-4 text-center">
          <p className="text-xs text-zinc-300">We sent a verification link to <b className="text-amber-400">{email}</b>. Please open your Gmail inbox, click the link, then tap below:</p>
          <button onClick={handleCheckVerify} className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg">
            I Have Verified My Email
          </button>
          <button onClick={() => setStep('auth')} className="text-xs text-zinc-400 underline cursor-pointer">
            Back to login
          </button>
        </div>
      )}

      {step === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="text-center space-y-1">
            <h3 className="text-base font-bold text-zinc-100">Complete Your Profile</h3>
            <p className="text-xs text-zinc-400">Set your display name and unique username to enter SnapFlow.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              maxLength={60}
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 bg-black border border-zinc-700 rounded-xl text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Username</label>
            <input
              type="text"
              required
              maxLength={30}
              placeholder="aarav.creator"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/[^a-z0-9_.@]/g, ''))}
              className="w-full p-3 bg-black border border-zinc-700 rounded-xl text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <button type="submit" className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg">
            Save & Enter App 🚀
          </button>
        </form>
      )}

      {msg && <p className="text-xs text-amber-300 text-center font-medium">{msg}</p>}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto"
        onClick={onClose}
      >
        {cardBody}
      </div>
    );
  }

  return <div className="flex items-center justify-center py-6">{cardBody}</div>;
}
