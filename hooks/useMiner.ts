
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { MinerStatus, MinerConfig, MiningStats, PayoutRecord, CaptchaDifficulty } from '../types';

const HEARTBEAT_INTERVAL = 30000; // 30 seconds
const IDLE_REWARD_RATE = 0.000012; // SOL per 1.5 seconds (offline)
const TAB_MINING_REWARD = 0.000012;
const TAB_MINING_INTERVAL = 1500; // 1.5 seconds

const REWARDS = {
  [CaptchaDifficulty.EASY]: 0.002,
  [CaptchaDifficulty.MEDIUM]: 0.005,
  [CaptchaDifficulty.HARD]: 0.012
};

export const useMiner = (initialConfig: MinerConfig) => {
  const [isCaptchaMining, setIsCaptchaMining] = useState(false);
  const [isTabMining, setIsTabMining] = useState(false);
  const [idleReward, setIdleReward] = useState<number>(0);
  const [stats, setStats] = useState<MiningStats>(() => {
    const saved = localStorage.getItem('solbridge_stats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          hashRate: 0, // Reset hashrate on refresh
          uptime: 0    // Reset uptime on refresh
        };
      } catch (e) {
        console.error('Failed to load stats', e);
      }
    }
    return {
      hashRate: 0,
      totalHashes: 0,
      acceptedShares: 0,
      pendingXMR: 0,
      pendingSOL: 0,
      uptime: 0,
      solves: 0
    };
  });

  const [history, setHistory] = useState<PayoutRecord[]>(() => {
    const saved = localStorage.getItem('solbridge_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }
    return [];
  });
  const solveTimestamps = useRef<number[]>([]);
  const cooldownRef = useRef<boolean>(false);

  const status = useMemo(() => {
    if (isCaptchaMining && isTabMining) return MinerStatus.DUAL_MINING;
    if (isCaptchaMining) return MinerStatus.MINING;
    if (isTabMining) return MinerStatus.TAB_MINING;
    return MinerStatus.IDLE;
  }, [isCaptchaMining, isTabMining]);

  useEffect(() => {
    localStorage.setItem('solbridge_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('solbridge_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    const lastActive = localStorage.getItem('solbridge_last_active');
    if (lastActive) {
      const lastActiveTime = parseInt(lastActive, 10);
      const secondsPassed = (Date.now() - lastActiveTime) / 1000;
      if (secondsPassed > 5) {
        const calculatedRewards = Math.floor(secondsPassed / 1.5) * IDLE_REWARD_RATE;
        if (calculatedRewards > 0) {
          setIdleReward(calculatedRewards);
        }
      }
    }

    const updateHeartbeat = () => {
      localStorage.setItem('solbridge_last_active', Date.now().toString());
    };

    updateHeartbeat();
    const interval = setInterval(updateHeartbeat, HEARTBEAT_INTERVAL);

    const handleUnload = () => updateHeartbeat();
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, []);

  useEffect(() => {
    if (!isTabMining) {
      if (!isCaptchaMining) {
        setStats(prev => ({ ...prev, hashRate: 0 }));
      }
      return;
    }

    const ticker = setInterval(() => {
      setStats(prev => {
        const newSOL = prev.pendingSOL + TAB_MINING_REWARD;
        return {
          ...prev,
          pendingSOL: newSOL,
          pendingXMR: newSOL / 1.45,
          uptime: prev.uptime + 1.5,
          hashRate: prev.hashRate > 400 ? prev.hashRate : 450 + (Math.random() * 50),
          totalHashes: prev.totalHashes + 15
        };
      });
    }, TAB_MINING_INTERVAL);

    return () => clearInterval(ticker);
  }, [isTabMining, isCaptchaMining]);

  const claimIdleRewards = useCallback(() => {
    if (idleReward > 0) {
      setStats(prev => {
        const newSOL = prev.pendingSOL + idleReward;
        return {
          ...prev,
          pendingSOL: newSOL,
          pendingXMR: newSOL / 1.45
        };
      });
      setIdleReward(0);
    }
  }, [idleReward]);

  const verifyCaptcha = useCallback(async (solution: string, expected: string) => {
    if (cooldownRef.current) return { success: false, error: 'Rate limit exceeded (3s)' };

    return new Promise<{ success: boolean; error?: string }>((resolve) => {
      setTimeout(() => {
        if (solution.toLowerCase() === expected.toLowerCase()) {
          cooldownRef.current = true;
          setTimeout(() => { cooldownRef.current = false; }, 3000);
          resolve({ success: true });
        } else {
          resolve({ success: false, error: 'Invalid captcha' });
        }
      }, 400);
    });
  }, []);

  const onSolveSuccess = useCallback((difficulty: CaptchaDifficulty) => {
    const now = Date.now();
    solveTimestamps.current.push(now);
    solveTimestamps.current = solveTimestamps.current.filter(t => now - t < 10000);

    const reward = REWARDS[difficulty] || 0.005;
    const solvesPerSec = solveTimestamps.current.length / 10;
    const currentHashrate = (solvesPerSec * 1000) + (isTabMining ? 450 : 0);

    setStats(prev => {
      const newSOL = prev.pendingSOL + reward;
      return {
        ...prev,
        solves: prev.solves + 1,
        acceptedShares: prev.acceptedShares + 1,
        totalHashes: prev.totalHashes + 100,
        pendingSOL: newSOL,
        pendingXMR: newSOL / 1.45,
        hashRate: currentHashrate
      };
    });
  }, [isTabMining]);

  const requestWithdrawal = useCallback(async (): Promise<{ success: boolean; error?: string; txHash?: string }> => {
    if (stats.pendingSOL < 0.15) {
      return { success: false, error: 'Minimum withdrawal is 0.15 SOL' };
    }

    if (!initialConfig.payoutAddress) {
      return { success: false, error: 'No payout address configured' };
    }

    const amountToWithdraw = stats.pendingSOL;

    // Create pending payout record
    const pendingPayout: PayoutRecord = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      amountSOL: amountToWithdraw,
      status: 'pending',
      txHash: '',
      address: initialConfig.payoutAddress
    };

    setHistory(prev => [pendingPayout, ...prev]);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';

      const response = await fetch(`${apiUrl}/api/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientAddress: initialConfig.payoutAddress,
          amountSOL: amountToWithdraw,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        // Update payout record to failed
        setHistory(prev => prev.map(p =>
          p.id === pendingPayout.id
            ? { ...p, status: 'failed' as const }
            : p
        ));
        return { success: false, error: data.error || 'Withdrawal failed' };
      }

      // Update payout record with real transaction hash
      setHistory(prev => prev.map(p =>
        p.id === pendingPayout.id
          ? { ...p, status: 'completed' as const, txHash: data.txHash }
          : p
      ));

      // Reset pending balance only on success
      setStats(prev => ({ ...prev, pendingSOL: 0, pendingXMR: 0 }));

      return { success: true, txHash: data.txHash };
    } catch (error) {
      console.error('Withdrawal error:', error);

      // Update payout record to failed
      setHistory(prev => prev.map(p =>
        p.id === pendingPayout.id
          ? { ...p, status: 'failed' as const }
          : p
      ));

      return { success: false, error: 'Network error. Please try again.' };
    }
  }, [stats.pendingSOL, initialConfig.payoutAddress]);

  const toggleMining = useCallback(() => {
    setIsCaptchaMining(prev => !prev);
  }, []);

  const toggleTabMining = useCallback(() => {
    setIsTabMining(prev => !prev);
  }, []);

  return {
    status,
    isCaptchaMining,
    isTabMining,
    stats,
    history,
    idleReward,
    claimIdleRewards,
    verifyCaptcha,
    onSolveSuccess,
    toggleMining,
    toggleTabMining,
    requestWithdrawal,
    setHistory
  };
};
