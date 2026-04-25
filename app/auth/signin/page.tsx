'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';

type Mode = 'signin' | 'signup' | 'otp';
type OtpStep = 'send' | 'verify';

export default function SignIn() {
    const router = useRouter();
    const [mode, setMode] = useState<Mode>('signin');
    const [otpStep, setOtpStep] = useState<OtpStep>('send');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [otp, setOtp] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

    const clearMessage = () => setMessage(null);

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        clearMessage();
        const { error } = await authClient.signIn.email({ email, password });
        if (error) {
            setMessage({ text: error.message ?? 'Sign in failed', isError: true });
        } else {
            router.push('/');
            router.refresh();
        }
        setIsLoading(false);
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        clearMessage();
        const { error } = await authClient.signUp.email({ email, password, name });
        if (error) {
            setMessage({ text: error.message ?? 'Sign up failed', isError: true });
        } else {
            setMessage({ text: 'Account created! Check your email to verify, then sign in.', isError: false });
        }
        setIsLoading(false);
    };

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        clearMessage();
        const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
        if (error) {
            setMessage({ text: error.message ?? 'Failed to send code', isError: true });
        } else {
            setOtpStep('verify');
            setMessage({ text: `Code sent to ${email}`, isError: false });
        }
        setIsLoading(false);
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        clearMessage();
        const { error } = await authClient.signIn.emailOtp({ email, otp });
        if (error) {
            setMessage({ text: error.message ?? 'Invalid code', isError: true });
        } else {
            router.push('/');
            router.refresh();
        }
        setIsLoading(false);
    };

    const tabs: { id: Mode; label: string }[] = [
        { id: 'signin', label: 'Sign In' },
        { id: 'signup', label: 'Sign Up' },
        { id: 'otp', label: 'Magic Code' },
    ];

    return (
        <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#1a1a1a] rounded-2xl border border-gray-800 p-8 shadow-2xl">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent mb-2">
                        Welcome to Aurora
                    </h1>
                    <p className="text-gray-400">Sign in to sync your universes across devices</p>
                </div>

                {/* Tabs */}
                <div className="flex rounded-xl bg-[#111] border border-gray-800 p-1 mb-6">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => { setMode(tab.id); setOtpStep('send'); clearMessage(); }}
                            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                                mode === tab.id
                                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                                    : 'text-gray-400 hover:text-gray-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Message */}
                {message && (
                    <div className={`mb-4 p-3 rounded-xl text-sm ${
                        message.isError
                            ? 'bg-red-900/30 border border-red-800 text-red-300'
                            : 'bg-green-900/30 border border-green-800 text-green-300'
                    }`}>
                        {message.text}
                    </div>
                )}

                {/* Sign In */}
                {mode === 'signin' && (
                    <form onSubmit={handleSignIn} className="space-y-4">
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <Spinner /> : 'Sign In'}
                        </button>
                    </form>
                )}

                {/* Sign Up */}
                {mode === 'signup' && (
                    <form onSubmit={handleSignUp} className="space-y-4">
                        <input
                            type="text"
                            placeholder="Name (optional)"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <input
                            type="password"
                            placeholder="Password (min 8 characters)"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={8}
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <Spinner /> : 'Create Account'}
                        </button>
                    </form>
                )}

                {/* Magic Code (OTP) */}
                {mode === 'otp' && otpStep === 'send' && (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        <p className="text-gray-400 text-sm">Enter your email and we&apos;ll send a one-time code — no password needed.</p>
                        <input
                            type="email"
                            placeholder="Email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <Spinner /> : 'Send Code'}
                        </button>
                    </form>
                )}

                {mode === 'otp' && otpStep === 'verify' && (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <p className="text-gray-400 text-sm">Enter the 6-digit code sent to <span className="text-blue-400">{email}</span>.</p>
                        <input
                            type="text"
                            placeholder="123456"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            required
                            maxLength={6}
                            className="w-full bg-[#111] border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition tracking-widest text-center text-xl"
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium py-3 px-4 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? <Spinner /> : 'Verify & Sign In'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setOtpStep('send'); clearMessage(); }}
                            className="w-full text-gray-500 hover:text-gray-300 text-sm transition"
                        >
                            Back
                        </button>
                    </form>
                )}

                <p className="mt-8 text-center text-xs text-gray-600">
                    By continuing, you agree to our Terms of Service and Privacy Policy.
                </p>
            </div>
        </div>
    );
}

function Spinner() {
    return (
        <div className="flex justify-center">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
    );
}
