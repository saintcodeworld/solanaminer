'use client';
import React, { useState, useCallback } from 'react';
import LightRays from './LightRays';
import SignInModal from './SignInModal';
import { generateSolanaWallet, saveWalletToStorage, WalletData } from '../utils/solanaWallet';

interface SignupPageProps {
    onWalletGenerated: (wallet: WalletData) => void;
}

const SignupPage: React.FC<SignupPageProps> = ({ onWalletGenerated }) => {
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedWallet, setGeneratedWallet] = useState<WalletData | null>(null);
    const [showPrivateKey, setShowPrivateKey] = useState(false);
    const [copied, setCopied] = useState<'public' | 'private' | null>(null);
    const [hasBackedUp, setHasBackedUp] = useState(false);
    const [showSignInModal, setShowSignInModal] = useState(false);
    const [copiedCA, setCopiedCA] = useState(false);

    const handleGenerateWallet = useCallback(async () => {
        setIsGenerating(true);

        // Add a small delay for visual feedback
        await new Promise(resolve => setTimeout(resolve, 1500));

        try {
            const wallet = generateSolanaWallet();
            setGeneratedWallet(wallet);
            saveWalletToStorage(wallet);
        } catch (error) {
            console.error('Failed to generate wallet:', error);
        } finally {
            setIsGenerating(false);
        }
    }, []);

    const handleCopy = useCallback(async (type: 'public' | 'private') => {
        if (!generatedWallet) return;

        const text = type === 'public' ? generatedWallet.publicKey : generatedWallet.privateKey;
        await navigator.clipboard.writeText(text);
        setCopied(type);
        setTimeout(() => setCopied(null), 2000);
    }, [generatedWallet]);

    const handleContinue = useCallback(() => {
        if (generatedWallet) {
            onWalletGenerated(generatedWallet);
        }
    }, [generatedWallet, onWalletGenerated]);

    const handleSignIn = useCallback((wallet: WalletData) => {
        saveWalletToStorage(wallet);
        onWalletGenerated(wallet);
    }, [onWalletGenerated]);

    const handleCopyCA = useCallback(async () => {
        const caText = "12345678901234567890";
        await navigator.clipboard.writeText(caText);
        setCopiedCA(true);
        setTimeout(() => setCopiedCA(false), 2000);
    }, []);

    return (
        <div className="min-h-screen flex flex-col bg-zinc-950 text-white selection:bg-purple-500/30 relative">
            {/* Animated DotGrid Background */}
            {/* LightRays Background */}
            <div className="absolute inset-0 z-0">
                <LightRays
                    raysColor="#ffffff"
                    raysOrigin="top-center"
                    raysSpeed={1}
                    lightSpread={1}
                    rayLength={2}
                    pulsating={false}
                    fadeDistance={1}
                    saturation={1}
                    followMouse={true}
                    mouseInfluence={0.1}
                    noiseAmount={0}
                    distortion={0}
                />
            </div>

            {/* Content Layer */}
            <div className="relative z-10 flex items-center justify-center min-h-screen px-6">
                {!generatedWallet ? (
                    /* Initial State - Generate Wallet Button */
                    <div className="text-center max-w-lg">
                        {/* Logo/Brand */}
                        <div className="mb-8">
                            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[linear-gradient(145deg,#2e2d2d,#212121)] border border-[#404c5d] shadow-[-1px_-5px_15px_#41465b,5px_5px_15px_#41465b,inset_5px_5px_10px_#212121,inset_-5px_-5px_10px_#212121] mb-6">
                                <svg className="w-10 h-10 text-white" viewBox="0 0 512 512" fill="currentColor">
                                    <path d="M121.463 21c-36.285 0-67.305 60.93-80.048 147.316c9.697-12.629 21.681-20.122 34.516-20.122c7.145 0 13.778 2.538 20.122 6.756a41.8 41.8 0 0 0-9.84-1.175C50.159 153.775 21 199.577 21 256s29.159 102.225 65.213 102.225c3.38 0 6.6-.4 9.84-1.175c-6.326 4.2-13.003 6.61-20.122 6.61c-12.835 0-24.818-7.48-34.516-20.123C54.17 429.894 85.198 491 121.463 491c25.546 0 48.55-30.333 64.33-78.431c-15.723-12.195-29.449-28.36-40.39-47.441c26.397 37.577 66.134 61.54 110.597 61.54c44.159 0 83.612-23.672 110.01-60.806c-10.896 18.752-24.415 34.677-39.95 46.707C341.88 460.664 364.848 491 390.39 491c36.308 0 67.279-61.248 80.048-147.756c-9.748 12.795-21.598 20.415-34.516 20.415c-7.121 0-13.938-2.409-20.27-6.61a43 43 0 0 0 9.988 1.176c36.055 0 65.36-45.803 65.36-102.225s-29.305-102.225-65.36-102.225c-3.38 0-6.742.4-9.987 1.175c6.35-4.218 13.122-6.756 20.27-6.756c12.917 0 24.767 7.634 34.515 20.415C457.683 82.072 426.718 21 390.39 21c-25.542 0-48.51 30.268-64.33 78.284c15.722 12.158 29.438 28.249 40.39 47.294c-16.62-23.564-38.586-41.619-63.597-51.847c.047 1.55.146 3.13.146 4.7c0 36.897-12.497 68.274-30.11 80.782c12.392-11.813 20.857-36.02 20.857-64.185c0-39.734-16.862-71.969-37.747-71.969s-37.748 32.235-37.748 71.97c0 28.164 8.465 52.371 20.857 64.184c-17.613-12.508-30.11-43.885-30.11-80.782c0-1.62.1-3.249.146-4.847c-25.125 10.269-47.082 28.57-63.744 52.288c10.941-19.082 24.667-35.246 40.39-47.44C170.009 51.333 147.03 21 121.46 21zm27.906 162.738c-29.733 18.15-48.322 43.822-48.322 72.262s18.589 54.112 48.322 72.263c-34.1-17.58-55.666-43.413-55.666-72.263s21.566-54.682 55.666-72.262m213.262 0c34.1 17.58 55.666 43.412 55.666 72.262s-21.566 54.682-55.666 72.263c29.733-18.151 48.322-43.823 48.322-72.263s-18.589-54.111-48.322-72.262M256 231.03c60.62 0 109.715 21.91 109.715 48.91S316.621 328.85 256 328.85s-109.715-21.911-109.715-48.91S195.379 231.03 256 231.03" />
                                </svg>
                            </div>
                            <h1 className="text-4xl font-bold text-white mb-3">
                                SolBridge Miner
                            </h1>
                            <p className="text-white text-lg">
                                Create your Solana wallet to start mining
                            </p>
                        </div>

                        {/* Generate Wallet Button */}
                        <button
                            onClick={handleGenerateWallet}
                            disabled={isGenerating}
                            className="neo-btn neo-btn-secondary w-full"
                        >
                            {isGenerating ? (
                                <>
                                    <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    Generate Wallet
                                </>
                            )}
                        </button>

                        {/* Sign In Button */}
                        <button
                            onClick={() => setShowSignInModal(true)}
                            className="neo-btn neo-btn-secondary w-full"
                        >
                            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                            </svg>
                            Sign In
                        </button>

                        {/* CA Button */}
                        <button
                            onClick={handleCopyCA}
                            className="neo-btn neo-btn-secondary w-full"
                        >
                            {copiedCA ? (
                                <>
                                    <svg className="w-5 h-5 mr-2 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    CA Copied!
                                </>
                            ) : (
                                <>
                                    <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                    CA: 12345678901234567890
                                </>
                            )}
                        </button>
                    </div>
                ) : (
                    /* Wallet Generated State */
                    <div className="w-full max-w-2xl">
                        {/* Success Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/30 mb-4">
                                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-2">Wallet Generated!</h2>
                            <p className="text-white">Your unique Solana mainnet wallet has been created</p>
                        </div>

                        {/* Wallet Card */}
                        <div className="bg-zinc-900/80 backdrop-blur-xl rounded-3xl border border-zinc-800 p-6 shadow-2xl">
                            {/* Public Key */}
                            <div className="mb-6">
                                <label className="flex items-center gap-2 text-sm font-medium text-white mb-3">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    Public Key (Your Wallet Address)
                                </label>
                                <div className="flex items-center gap-2">
                                    <code className="flex-1 px-4 py-3 bg-zinc-800/50 rounded-xl text-green-400 font-mono text-sm break-all border border-zinc-700/50">
                                        {generatedWallet.publicKey}
                                    </code>
                                    <button
                                        onClick={() => handleCopy('public')}
                                        className="neo-btn neo-btn-sm neo-btn-icon"
                                        title="Copy public key"
                                    >
                                        {copied === 'public' ? (
                                            <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Private Key */}
                            <div className="mb-6">
                                <label className="flex items-center gap-2 text-sm font-medium text-white mb-3">
                                    <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                    Private Key (Keep Secret!)
                                </label>
                                <div className="flex items-center gap-2">
                                    <code className="flex-1 px-4 py-3 bg-zinc-800/50 rounded-xl text-orange-400 font-mono text-sm break-all border border-zinc-700/50">
                                        {showPrivateKey ? generatedWallet.privateKey : '•'.repeat(88)}
                                    </code>
                                    <button
                                        onClick={() => setShowPrivateKey(!showPrivateKey)}
                                        className="neo-btn neo-btn-sm neo-btn-icon"
                                        title={showPrivateKey ? 'Hide private key' : 'Show private key'}
                                    >
                                        {showPrivateKey ? (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                    <button
                                        onClick={() => handleCopy('private')}
                                        className="neo-btn neo-btn-sm neo-btn-icon"
                                        title="Copy private key"
                                    >
                                        {copied === 'private' ? (
                                            <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Warning */}
                            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 mb-6">
                                <div className="flex gap-3">
                                    <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                    <div>
                                        <p className="text-red-400 font-medium mb-1">Important Security Notice</p>
                                        <p className="text-red-300/80 text-sm">
                                            Save your private key in a secure location. It cannot be recovered if lost. Never share it with anyone.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Backup Confirmation */}
                            <label className="flex items-center gap-3 p-4 rounded-xl bg-zinc-800/50 border border-zinc-700/50 cursor-pointer hover:bg-zinc-800/50 mb-6">
                                <input
                                    type="checkbox"
                                    checked={hasBackedUp}
                                    onChange={(e) => setHasBackedUp(e.target.checked)}
                                    className="w-5 h-5 rounded border-zinc-600 bg-zinc-700 text-purple-500 focus:ring-purple-500 focus:ring-offset-0"
                                />
                                <span className="text-sm text-white">
                                    I have securely saved my private key and understand it cannot be recovered
                                </span>
                            </label>

                            {/* Continue Button */}
                            <button
                                onClick={handleContinue}
                                disabled={!hasBackedUp}
                                className="neo-btn neo-btn-primary neo-btn-wide"
                            >
                                Continue to Dashboard
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Gradient Animation Keyframes */}
            <style>{`
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-x {
          animation: gradient-x 3s ease infinite;
        }
      `}</style>

            {/* Sign In Modal */}
            <SignInModal
                isOpen={showSignInModal}
                onClose={() => setShowSignInModal(false)}
                onSignIn={handleSignIn}
            />
        </div>
    );
};

export default SignupPage;
