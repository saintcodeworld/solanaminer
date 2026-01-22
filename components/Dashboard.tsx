
import React from 'react';
import StatsCard from './StatsCard';
import HashChart from './HashChart';
import MinerControls from './MinerControls';
import { MinerStatus, MiningStats, MinerConfig, PayoutRecord, CaptchaDifficulty } from '../types';

interface DashboardProps {
  status: MinerStatus;
  stats: MiningStats;
  config: MinerConfig;
  history: PayoutRecord[];
  onToggle: () => void;
  onToggleTab: () => void;
  onConfigChange: (config: MinerConfig) => void;
  onVerify: (solution: string, expected: string) => Promise<{ success: boolean; error?: string }>;
  onSuccess: (difficulty: CaptchaDifficulty) => void;
  onRequestWithdrawal: () => Promise<{ success: boolean; error?: string; txHash?: string }>;
}

const Dashboard: React.FC<DashboardProps> = ({
  status, stats, config, history, onToggle, onToggleTab, onConfigChange, onVerify, onSuccess, onRequestWithdrawal
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold text-white tracking-tight">Mining Dashboard</h2>
        <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
          <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">Automated Treasury Linked</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Work Power"
          value={`${stats.hashRate.toFixed(0)} H/s`}
          subValue={status === MinerStatus.TAB_MINING ? "Tab mining active" : "Based on solve speed"}
          icon={<svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}
        />
        <StatsCard
          title="Verified Shares"
          value={stats.acceptedShares.toLocaleString()}
          subValue={`${stats.solves} total human-proofs`}
          icon={<svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="m10.95 12.7l-1.4-1.4q-.3-.3-.7-.3t-.7.3t-.3.713t.3.712l2.1 2.125q.3.3.7.3t.7-.3l4.25-4.25q.3-.3.3-.712t-.3-.713t-.712-.3t-.713.3zM12 21.9q-.175 0-.325-.025t-.3-.075Q8 20.675 6 17.638T4 11.1V6.375q0-.625.363-1.125t.937-.725l6-2.25q.35-.125.7-.125t.7.125l6 2.25q.575.225.938.725T20 6.375V11.1q0 3.5-2 6.538T12.625 21.8q-.15.05-.3.075T12 21.9m0-2q2.6-.825 4.3-3.3t1.7-5.5V6.375l-6-2.25l-6 2.25V11.1q0 3.025 1.7 5.5t4.3 3.3m0-7.9" /></svg>}
        />
        <StatsCard
          title="Earned Balance"
          value={`${stats.pendingSOL.toFixed(6)} SOL`}
          subValue={`Threshold: 0.15 SOL`}
          icon={
            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style={{ opacity: 1 }}>
              <g fill="none">
                <path fill="url(#SVGzrxqqeia)" d="M18.413 7.902a.62.62 0 0 1-.411.163H3.58c-.512 0-.77-.585-.416-.928l2.369-2.284a.6.6 0 0 1 .41-.169H20.42c.517 0 .77.59.41.935z" />
                <path fill="url(#SVGjVQeOkmE)" d="M18.413 19.158a.62.62 0 0 1-.411.158H3.58c-.512 0-.77-.58-.416-.923l2.369-2.29a.6.6 0 0 1 .41-.163H20.42c.517 0 .77.586.41.928z" />
                <path fill="url(#SVGRPwOObRg)" d="M18.413 10.473a.62.62 0 0 0-.411-.158H3.58c-.512 0-.77.58-.416.923l2.369 2.29c.111.103.257.16.41.163H20.42c.517 0 .77-.586.41-.928z" />
                <defs>
                  <linearGradient id="SVGzrxqqeia" x1="3.001" x2="21.459" y1="55.041" y2="54.871" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#599db0" />
                    <stop offset="1" stopColor="#47f8c3" />
                  </linearGradient>
                  <linearGradient id="SVGjVQeOkmE" x1="3.001" x2="21.341" y1="9.168" y2="9.027" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#c44fe2" />
                    <stop offset="1" stopColor="#73b0d0" />
                  </linearGradient>
                  <linearGradient id="SVGRPwOObRg" x1="4.036" x2="20.303" y1="12.003" y2="12.003" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#778cbf" />
                    <stop offset="1" stopColor="#5dcdc9" />
                  </linearGradient>
                </defs>
              </g>
            </svg>
          }
        />
        <StatsCard
          title="Network Status"
          value="SYNCED"
          subValue="Auto-Bridge active"
          icon={<svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" /></svg>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <HashChart hashRate={stats.hashRate} isMining={status !== MinerStatus.IDLE} />
        </div>
        <div className="space-y-6">
          <MinerControls
            status={status}
            config={config}
            onToggle={onToggle}
            onToggleTab={onToggleTab}
            onConfigChange={onConfigChange}
            onVerify={onVerify}
            onSuccess={onSuccess}
            currentBalance={stats.pendingSOL}
            onRequestWithdrawal={onRequestWithdrawal}
            history={history}
          />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
