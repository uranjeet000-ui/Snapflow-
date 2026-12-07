/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, reload } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import { X, Smartphone, Mail, Globe, ShieldCheck } from 'lucide-react';

interface AuthSetupCardProps {
  mode?: 'modal' | 'inline';
  onClose?: () => void;
}

export function AuthSetupCard({ mode = 'inline', onClose }: AuthSetupCardProps) {
  const { saveLocalAccount, signInWithGoogle } = useApp();
  const auth = getAuth();
  const [authTab, setAuthTab] = useState<'phone' | 'email'>('phone');
  const [step, setStep] = useState<'auth' | 'verify' | 'phoneOtp' | 'profile'>('auth');
  const [isLogin, setIsLogin] = useState(false);

  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('123456');
  const [timer, setTimer] = useState(30);

  // Profile setup state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [loginMethodUsed, setLoginMethodUsed] = useState<'email' | 'mobile'>('email');
  const [contactUsed, setContactUsed] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let t: any;
    if (step === 'phoneOtp' && timer > 0) {
      t = setInterval(() => setTimer((p) => p - 1), 1000);
    }
    return () => clearInterval(t);
  }, [step, timer]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      if (isLogin) {
        const res = await signInWithEmailAndPassword(auth, email, password);
        if (res.user.emailVerified) {
          setLoginMethodUsed('email');
          setContactUsed(email.toLowerCase());
          setStep('profile');
        } else {
          await sendEmailVerification(res.user);
          setLoginMethodUsed('email');
          setContactUsed(email.toLowerCase());
          setStep('verify');
        }
      } else {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(res.user);
        setLoginMethodUsed('email');
        setContactUsed(email.toLowerCase());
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

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setMsg('Kripya 10-digit mobile number enter karein.');
      return;
    }
    const randomOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(randomOtp);
    setTimer(30);
    setMsg(`OTP sent successfully! (Demo OTP: ${randomOtp})`);
    setStep('phoneOtp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.trim() !== generatedOtp && otpCode.trim() !== '123456') {
      setMsg('Invalid OTP code. Try 123456');
      return;
    }
    setLoginMethodUsed('mobile');
    setContactUsed(`+91${phone}`);
    setMsg('');
    setStep('profile');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim()) return;
    const cleanUser = username.startsWith('@') ? username : `@${username}`;
    saveLocalAccount({
      loginMethod: loginMethodUsed,
      contact: contactUsed || 'user@snapflow.app',
      displayName: name,
      handle: cleanUser.replace(/^@+/, ''),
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
          {/* Google Server / Google Sign-In Button */}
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
            Continue with Google Server
          </button>

          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <div className="flex-1 h-px bg-zinc-800" />
            <span>OR LOGIN WITH</span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          {/* Method Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-950 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => { setAuthTab('phone'); setMsg(''); }}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                authTab === 'phone' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile OTP
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab('email'); setMsg(''); }}
              className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                authTab === 'email' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email / Gmail
            </button>
          </div>

          {authTab === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mobile Number (+91)</label>
                <div className="flex items-center bg-black border border-zinc-700 rounded-xl overflow-hidden">
                  <span className="px-3.5 py-3 bg-zinc-900 text-xs font-mono text-zinc-300 border-r border-zinc-700">+91</span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-3 bg-transparent text-sm text-zinc-100 focus:outline-none font-mono"
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg">
                Send OTP
              </button>
            </form>
          ) : (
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
          )}
        </div>
      )}

      {step === 'phoneOtp' && (
        <form onSubmit={handleVerifyOtp} className="space-y-4 text-center">
          <div className="space-y-1">
            <p className="text-xs text-zinc-300">Enter 6-digit OTP sent to <span className="font-mono text-amber-400">+91 {phone}</span></p>
            <p className="text-[11px] text-zinc-500 font-mono">Demo verification code: {generatedOtp}</p>
          </div>

          <input
            autoFocus
            type="text"
            required
            maxLength={6}
            placeholder="123456"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
            className="w-full p-3.5 bg-black border border-zinc-700 rounded-xl text-center text-xl font-mono tracking-widest text-zinc-100 focus:outline-none focus:border-amber-500"
          />

          <button type="submit" className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold rounded-xl text-sm transition-colors cursor-pointer shadow-lg">
            Verify & Continue
          </button>

          <div className="flex items-center justify-between text-xs text-zinc-400 pt-2">
            <button
              type="button"
              onClick={() => setStep('auth')}
              className="underline cursor-pointer hover:text-zinc-200"
            >
              Change Number
            </button>
            <span>{timer > 0 ? `Resend OTP in ${timer}s` : (
              <button type="button" onClick={() => { setTimer(30); setMsg('New OTP sent!'); }} className="text-amber-400 underline cursor-pointer">
                Resend OTP
              </button>
            )}</span>
          </div>
        </form>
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
