/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { InkBulbIcon } from './icons/index';
import { User, View } from '../types';

interface LoginScreenProps {
  onLogin: (email: string, pass: string) => void;
  onSignUp: (newUser: Omit<User, 'sub' | 'picture' | 'permissions'>, isArtist: boolean) => void;
  error: string | null;
  onDevNavigate: (view: View, userType: 'admin' | 'artist' | 'client') => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, onSignUp, error, onDevNavigate }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign-up State
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpConfirmPassword, setSignUpConfirmPassword] = useState('');
  const [isArtist, setIsArtist] = useState(false);
  
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(loginEmail, loginPassword);
  };
  
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (signUpPassword !== signUpConfirmPassword) {
      alert("Passwords do not match.");
      return;
    }
    const newUser = {
        name: signUpName,
        email: signUpEmail,
        passwordHash: signUpPassword, // In a real app, hash this securely on the backend
    };
    onSignUp(newUser, isArtist);
  };

  const handleQuickLogin = (email: string) => {
      setLoginEmail(email);
      setLoginPassword('12345');
  };

  return (
    <div className="w-full z-10 flex-grow flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md mx-auto text-center animate-fade-in">
        <div className="flex flex-col items-center gap-4">
          <h1 
            className="text-4xl font-bold tracking-wider text-gray-100 sm:text-5xl"
            style={{ fontFamily: "'Cinzel', serif", textShadow: '0 0 15px rgba(217, 119, 6, 0.5)' }}
          >
            AI TATTOO STUDIO
          </h1>
        </div>
        
        <div className="mt-8 bg-gray-800/50 border border-gray-700/50 rounded-lg backdrop-blur-sm">
            <div className="flex border-b border-gray-700/50">
                <button 
                    onClick={() => setActiveTab('login')}
                    className={`flex-1 py-3 font-semibold transition-colors ${activeTab === 'login' ? 'text-amber-400 bg-black/20' : 'text-gray-400 hover:bg-black/10'}`}
                >
                    Sign In
                </button>
                <button 
                    onClick={() => setActiveTab('signup')}
                    className={`flex-1 py-3 font-semibold transition-colors ${activeTab === 'signup' ? 'text-amber-400 bg-black/20' : 'text-gray-400 hover:bg-black/10'}`}
                >
                    Create Account
                </button>
            </div>
            
            <div className="p-6">
                {activeTab === 'login' ? (
                    <form onSubmit={handleLoginSubmit} className="space-y-6">
                        <div>
                            <input
                                type="text"
                                value={loginEmail}
                                onChange={(e) => setLoginEmail(e.target.value)}
                                placeholder="Email Address"
                                className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                required
                            />
                        </div>
                         <div>
                            <input
                                type="password"
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                placeholder="Password"
                                className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                                required
                            />
                        </div>
                        
                        {error && (
                            <p className="text-red-400 bg-red-500/10 p-3 rounded-md">{error}</p>
                        )}

                        <button
                          type="submit"
                          className="w-full flex items-center justify-center gap-4 bg-gradient-to-br from-amber-500 to-yellow-500 text-gray-900 font-bold py-3 px-10 text-xl rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-amber-500/20 hover:shadow-2xl hover:shadow-amber-500/40 hover:-translate-y-1 active:scale-95 active:shadow-inner"
                        >
                          Sign In
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleSignUpSubmit} className="space-y-4">
                        <input
                            type="text"
                            value={signUpName}
                            onChange={(e) => setSignUpName(e.target.value)}
                            placeholder="Full Name"
                            className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            required
                        />
                        <input
                            type="email"
                            value={signUpEmail}
                            onChange={(e) => setSignUpEmail(e.target.value)}
                            placeholder="Email Address"
                            className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            required
                        />
                        <input
                            type="password"
                            value={signUpPassword}
                            onChange={(e) => setSignUpPassword(e.target.value)}
                            placeholder="Password"
                            className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            required
                        />
                        <input
                            type="password"
                            value={signUpConfirmPassword}
                            onChange={(e) => setSignUpConfirmPassword(e.target.value)}
                            placeholder="Confirm Password"
                            className="w-full bg-gray-900/70 border border-gray-600/50 text-gray-200 rounded-lg p-3 text-lg focus:ring-2 focus:ring-amber-500 focus:outline-none transition"
                            required
                        />
                         <div className="flex items-center justify-center gap-3 pt-2">
                            <label htmlFor="isArtist" className="font-semibold text-gray-300">Are you an artist?</label>
                            <button
                                type="button"
                                onClick={() => setIsArtist(!isArtist)}
                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isArtist ? 'bg-amber-500' : 'bg-gray-600'}`}
                            >
                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isArtist ? 'translate-x-6' : 'translate-x-1'}`}/>
                            </button>
                        </div>
                        <button
                          type="submit"
                          className="w-full flex items-center justify-center gap-4 bg-gradient-to-br from-green-600 to-teal-500 text-white font-bold py-3 px-10 text-xl rounded-lg transition-all duration-300 ease-in-out shadow-lg shadow-green-500/20 hover:shadow-2xl hover:shadow-green-500/40 hover:-translate-y-1 active:scale-95 active:shadow-inner"
                        >
                          Create Account
                        </button>
                    </form>
                )}
            </div>
        </div>
        
        <div className="mt-6 p-4">
            <h3 className="text-sm font-semibold text-gray-400">Quick Demo Logins (pass: 12345)</h3>
            <div className="mt-3 flex justify-center gap-3">
                <button onClick={() => handleQuickLogin('admin@inkgenius.ai')} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-1 px-3 rounded-full">Login as Admin</button>
                <button onClick={() => handleQuickLogin('artist@inkgenius.ai')} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-1 px-3 rounded-full">Login as Artist</button>
                <button onClick={() => handleQuickLogin('client@inkgenius.ai')} className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-1 px-3 rounded-full">Login as Client</button>
            </div>
        </div>

        <div className="mt-2 p-4 w-full">
            <h3 className="text-sm font-semibold text-gray-400 border-t border-gray-700/50 pt-4 mt-4">Developer Quick Navigation</h3>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <button onClick={() => onDevNavigate('start', 'client')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Start</button>
                <button onClick={() => onDevNavigate('designer', 'client')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Designer</button>
                <button onClick={() => onDevNavigate('gallery', 'client')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Gallery</button>
                <button onClick={() => onDevNavigate('finder', 'client')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Finder</button>
                <button onClick={() => onDevNavigate('dashboard', 'artist')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Artist Dashboard</button>
                <button onClick={() => onDevNavigate('admin', 'admin')} className="text-sm w-full bg-gray-700 hover:bg-gray-600 text-gray-200 font-semibold py-2 px-3 rounded-lg transition-colors">Admin Panel</button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;