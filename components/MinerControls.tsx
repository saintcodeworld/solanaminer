
import React, { useState, useCallback } from 'react';
import { MinerStatus, MinerConfig, CaptchaDifficulty, PayoutRecord } from '../types';
import CaptchaChallenge from './CaptchaChallenge';
import TransactionHistory from './TransactionHistory';

interface WithdrawalResult {
  success: boolean;
  error?: string;
  txHash?: string;
}

interface MinerControlsProps {
  status: MinerStatus;
  config: MinerConfig;
  onToggle: () => void;
  onToggleTab: () => void;
  onConfigChange: (config: MinerConfig) => void;
  onVerify: (solution: string, expected: string) => Promise<{ success: boolean; error?: string }>;
  onSuccess: (difficulty: CaptchaDifficulty) => void;
  currentBalance: number;
  onRequestWithdrawal: () => Promise<WithdrawalResult>;
  history: PayoutRecord[];
}

const MinerControls: React.FC<MinerControlsProps> = ({
  status, config, onToggle, onToggleTab, onConfigChange, onVerify, onSuccess, currentBalance, onRequestWithdrawal, history
}) => {
  const [showWithdrawSettings, setShowWithdrawSettings] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);

  const isCaptchaActive = status === MinerStatus.MINING || status === MinerStatus.DUAL_MINING;
  const isTabActive = status === MinerStatus.TAB_MINING || status === MinerStatus.DUAL_MINING;
  const isDual = status === MinerStatus.DUAL_MINING;
  const canWithdraw = currentBalance >= 0.15 && !isWithdrawing;

  const handleWithdraw = useCallback(async () => {
    setIsWithdrawing(true);
    setWithdrawError(null);
    setWithdrawSuccess(null);

    try {
      const result = await onRequestWithdrawal();

      if (result.success && result.txHash) {
        setWithdrawSuccess(`Transaction sent! TX: ${result.txHash.substring(0, 16)}...`);
        setTimeout(() => setWithdrawSuccess(null), 10000);
      } else if (!result.success && result.error) {
        setWithdrawError(result.error);
        setTimeout(() => setWithdrawError(null), 5000);
      }
    } catch (err) {
      setWithdrawError('Unexpected error occurred');
      setTimeout(() => setWithdrawError(null), 5000);
    } finally {
      setIsWithdrawing(false);
    }
  }, [onRequestWithdrawal]);

  return (
    <div className={`bg-zinc-900/50 border rounded-2xl p-6 overflow-hidden relative group transition-all duration-500 ${isDual ? 'border-white/40 shadow-[0_0_40px_rgba(255,255,255,0.1)]' : 'border-zinc-800'
      }`}>
      {/* Background Pulse Layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
        {isTabActive && (
          <div className="absolute inset-0 bg-blue-500/5 animate-pulse" />
        )}
        {isCaptchaActive && (
          <div className={`absolute inset-0 bg-white/5 ${isTabActive ? 'mix-blend-overlay' : ''} animate-[pulse_3s_infinite]`} />
        )}
        {isDual && (
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white to-transparent animate-[shimmer_2s_infinite]" />
        )}
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            Mining Console
            {isDual && (
              <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[8px] font-black uppercase text-white animate-pulse">
                Dual Core Sync
              </span>
            )}
          </h3>
          <div className="flex items-center gap-2 relative">
            {isDual && (
              <div className="absolute right-full mr-2 w-12 h-[2px] bg-gradient-to-r from-blue-500 to-white animate-[pulse_1s_infinite]" />
            )}
            <div className="flex gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${isTabActive ? 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.6)]' : 'bg-zinc-800'}`} />
              <div className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${isCaptchaActive ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]' : 'bg-zinc-800'}`} />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={onToggle}
              className={`neo-btn neo-btn-sm ${isCaptchaActive ? 'neo-btn-primary' : ''}`}
              style={{ flex: 1 }}
            >
              {isCaptchaActive ? (
                <>
                  <svg className="w-3 h-3 mr-2 text-white animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                  Kill Breach
                </>
              ) : 'Start Captcha'}
            </button>

            <button
              onClick={onToggleTab}
              className={`neo-btn neo-btn-sm ${isTabActive ? 'neo-btn-primary' : ''}`}
              style={{ flex: 1 }}
            >
              {isTabActive ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping mr-2" />
                  Stop Tab
                </>
              ) : 'Start Tab'}
            </button>
          </div>

          {/* Automated Withdrawal Window */}
          <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-5 space-y-4 shadow-inner">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[9px] font-black text-white uppercase tracking-widest">Available for Extraction</p>
                <p className="text-2xl font-black text-white mono">{currentBalance.toFixed(6)} <span className="text-white text-sm">SOL</span></p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black text-white uppercase tracking-widest">Network Fee</p>
                <p className="text-xs font-bold text-green-500 uppercase">Treasury Paid</p>
              </div>
            </div>

            {/* Withdrawal Settings Panel */}
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showWithdrawSettings ? 'max-h-48 opacity-100 mt-4' : 'max-h-0 opacity-0'}`}>
              <div className="bg-zinc-900/50 rounded-lg p-3 space-y-3 border border-zinc-800">
                <div>
                  <label className="text-[10px] uppercase text-zinc-400 font-bold block mb-1">Destination Wallet</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={config.payoutAddress || "Loading..."}
                      className="w-full bg-black/40 border border-zinc-700 rounded px-2 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] uppercase text-zinc-400 font-bold block mb-1">withdrawal Amount</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${currentBalance.toFixed(6)} SOL`}
                      className="w-full bg-black/40 border border-zinc-700 rounded px-2 py-1.5 text-xs text-white font-mono"
                    />
                    <span className="text-[10px] text-zinc-500 font-bold">MAX</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowWithdrawSettings(!showWithdrawSettings)}
                className="neo-btn neo-btn-sm aspect-square flex items-center justify-center"
                title="Withdrawal Settings"
              >
                <svg className={`w-4 h-4 text-zinc-400 transition-transform duration-300 ${showWithdrawSettings ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M10.5 10a.5.5 0 0 0 0 1h2a.5.5 0 0 0 0-1zM1 5.5A2.5 2.5 0 0 1 3.5 3h9A2.5 2.5 0 0 1 15 5.5v5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 1 10.5zM14 6v-.5A1.5 1.5 0 0 0 12.5 4h-9A1.5 1.5 0 0 0 2 5.5V6zM2 7v3.5A1.5 1.5 0 0 0 3.5 12h9a1.5 1.5 0 0 0 1.5-1.5V7z" />
                </svg>
              </button>
              <button
                onClick={handleWithdraw}
                disabled={!canWithdraw}
                className={`neo-btn neo-btn-wide flex-1 ${canWithdraw ? 'neo-btn-primary' : ''} ${isWithdrawing ? 'opacity-70 cursor-wait' : ''}`}
              >
                {isWithdrawing ? (
                  <>
                    <svg className="w-4 h-4 mr-2 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : canWithdraw ? (
                  <>
                    <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" style={{ opacity: 1 }}>
                      <g fill="none" fillRule="evenodd" clipRule="evenodd">
                        <path fill="#020202" d="M21.825 13.15a4.06 4.06 0 0 0-2.5-2.53a4 4 0 0 0-1.66-.22c0-.08-.07-5.881-.45-6.641a1.17 1.17 0 0 0-.84-.69c-3.8-.81-5.47-.06-7.871.35c-1.15.19-2.75.47-2.81 1.6q.19 1.494.22 3a91 91 0 0 0 .16 10.361a6 6 0 0 0 .66 3c.63.85 1.95.54 2.9.48l2.88-.19a.35.35 0 0 0 0-.7l-2 .05c.07-1.93-1.09-2.51-2.85-3.42c-.07 0-.36-.26-.46-.2a.3.3 0 0 0-.14-.08c-.11-3.06 0-6.38 0-8.83c0-.54 1.46-.22 2.64-2.401a3.28 3.28 0 0 0 .45-2.19a7.6 7.6 0 0 1 3.1-.44a5.24 5.24 0 0 0 1.2 2.63a4 4 0 0 0 2 1v.71c0 .25.49 1.91.58 2.94c-.7.95.26 3.62 0 6a8.06 8.06 0 0 0-3-2.33c-1.32-.33-2.67.74-1.57 2.6a41 41 0 0 0 3.27 3.861c.34.41.37.52.32 1.53c.014.36-.036.719-.15 1.06a.31.31 0 0 0 .52.34a5.8 5.8 0 0 0 .24-2.78c-.27-1-4.38-4.81-3.58-5.55s2.78 1.59 3.64 2.54c.215.166.48.255.75.25c1.58-.24.25-5.63.52-6.76a3 3 0 0 1 2 .75a6.07 6.07 0 0 1 1.391 2.79a7.7 7.7 0 0 1 .09 3.73c-.11.49-1.08 1.81-1 2.33c.044.893.168 1.78.37 2.65a.352.352 0 0 0 .66-.24a15 15 0 0 1-.21-2.49c.07 0 .07-.2.15-.35c.18-.35.46-.81.65-1.16c.9-1.61.46-4.78-.27-6.36M7.994 19.02c1.2 1 1.53 1 1.75 2h-.14c-.5 0-1.84.22-2.13-.2a6 6 0 0 1-.37-2.69zm1-13.791a17 17 0 0 1-1.38 1.6c-.78.92-.56.5-.65-.43c-.19-1.67-.21-1.51.34-1.73a18 17 0 0 1 2.16-.58c-.07.41-.23.8-.47 1.14m6.4.13c-.12-.12-2.11-2.1-1.2-1.87a15 15 0 0 0 2 .58c.135.674.189 1.363.16 2.05a4.3 4.3 0 0 1-.95-.76z" />
                        <path fill="#0c6fff" d="M23.995 4.099c0-.72 0-3-.58-3.43s-3.68-.65-7.21-.65c-3.86 0-8.291.2-10.461.44q-1.779.254-3.52.69c-.51.12-1.25 0-1.77.55s-.39 1.67-.38 2.4c0 .54-.241 2.19.15 2.6c.442.324.98.49 1.53.47a7.9 7.9 0 0 0 3.24-.06a.31.31 0 0 0-.16-.6a8.64 8.64 0 0 1-4.04-.34c.35-4.87-.1-3.69 1.65-4c2.77-.55 3.42-.69 9.44-.88c1.2 0 9.811-.3 10.901.18c.199.872.296 1.765.29 2.66c0 .11-.18.87 0 1c-.26.06-.92 0-1.19.09q-1.389.186-2.79.22a.35.35 0 0 0 0 .7q1.453.026 2.9-.12c.33 0 .8 0 1.17-.05c1.11-.19.77-.95.83-1.87" />
                        <path fill="#020202" d="M10.554 10.63a.353.353 0 0 0-.15-.69c-.54.09-.92.45-1 1.25c-.35-.17-1.28.19-1.27.57s.94.69 1.35.4c.094.444.281.863.55 1.23a1 1 0 0 0 1.26.21c.93-.5 1-2.18 1.48-2.59c.24-.22.35-.31.62 0c.5.61.37 1.23.25 1.27a.32.32 0 0 0-.21.39c.13.43.91.25 1-.74a1 1 0 0 0 1.25-.58a.91.91 0 0 0-1.33-.27c-.36-1.19-1.26-1.53-1.87-1.27a3 3 0 0 0-.45.3c-.77.56-.76 1.54-1.14 2.17s-.06.53-.34.05s-.56-1.54 0-1.7" />
                      </g>
                    </svg>
                    Withdraw
                  </>
                ) : (
                  `Threshold: 0.15 SOL`
                )}
              </button>
            </div>

            {/* Withdrawal Status Messages */}
            {withdrawError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2 mt-2">
                <p className="text-xs text-red-400 font-medium text-center">{withdrawError}</p>
              </div>
            )}
            {withdrawSuccess && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-2 mt-2">
                <p className="text-xs text-green-400 font-medium text-center">{withdrawSuccess}</p>
              </div>
            )}

            <p className="text-[8px] text-zinc-700 text-center font-bold uppercase tracking-tighter">
              Real Solana mainnet transactions • Powered by Helius RPC
            </p>
          </div>

          {/* Transaction History */}
          <TransactionHistory history={history} />

          {isCaptchaActive && (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
              <CaptchaChallenge onVerify={onVerify} onSuccess={onSuccess} />
            </div>
          )}

          {isTabActive && !isCaptchaActive && (
            <div className="bg-zinc-950/50 border border-blue-500/10 rounded-xl p-5 animate-in zoom-in duration-300">
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 flex items-center justify-center">
                  <svg className="w-6 h-6 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                </div>
                <div>
                  <p className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Background Extractor</p>
                  <p className="text-[9px] text-white font-bold uppercase mt-1">Collecting 0.000012 SOL / 1.5s</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-950 p-2 rounded border border-zinc-800 flex flex-col items-center">
              <span className="text-[8px] uppercase text-white font-black">Link Status</span>
              <span className="text-xs font-bold text-white mono">ENCRYPTED</span>
            </div>
            <div className="bg-zinc-950 p-2 rounded border border-zinc-800 flex flex-col items-center">
              <span className="text-[8px] uppercase text-white font-black">Signal Health</span>
              <span className="text-xs font-bold text-green-500 mono">OPTIMAL</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-4px); }
          40% { transform: translateX(4px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
    </div>
  );
};

export default MinerControls;
