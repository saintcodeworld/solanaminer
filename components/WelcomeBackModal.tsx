
import React from 'react';

interface WelcomeBackModalProps {
  amount: number;
  onClaim: () => void;
}

const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ amount, onClaim }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md animate-in fade-in duration-500" />

      {/* Modal Content */}
      <div className="relative bg-zinc-900 border border-zinc-800 rounded-3xl p-8 max-w-md w-full shadow-[0_20px_50px_rgba(139,92,246,0.15)] animate-in zoom-in slide-in-from-bottom-8 duration-500">
        <div className="text-center mt-10">
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
            Welcome Back
          </h2>
          <p className="text-white text-sm mb-8 leading-relaxed px-4">
            While your terminal was offline, your <span className="text-white font-bold">Signal Extractor</span> gathered rewards in the background.
          </p>

          <div className="bg-zinc-950 rounded-2xl p-6 border border-zinc-800 mb-8">
            <p className="text-[10px] text-white font-bold uppercase tracking-widest mb-1">Total Harvested</p>
            <div className="text-4xl font-black text-white mono mb-1">
              {amount.toFixed(6)} <span className="text-white text-xl">SOL</span>
            </div>
            <p className="text-[9px] text-white uppercase font-medium">Automatic background accumulation complete</p>
          </div>

          <button
            onClick={onClaim}
            className="neo-btn neo-btn-wide"
          >
            Claim & Sync Session
          </button>

          <p className="mt-4 text-[10px] text-zinc-700 font-bold uppercase tracking-widest">
            SolBridge v2.1 // Secure Signal Path
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomeBackModal;
