
import React, { useState, useEffect, useRef } from 'react';
import { CaptchaDifficulty } from '../types';

interface CaptchaChallengeProps {
  onVerify: (solution: string, expected: string) => Promise<{ success: boolean; error?: string }>;
  onSuccess: (difficulty: CaptchaDifficulty) => void;
}

const CaptchaChallenge: React.FC<CaptchaChallengeProps> = ({ onVerify, onSuccess }) => {
  const [difficulty, setDifficulty] = useState<CaptchaDifficulty>(CaptchaDifficulty.MEDIUM);
  const [captchaText, setCaptchaText] = useState('');
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isSuccessFlash, setIsSuccessFlash] = useState(false);
  const [overrideHistory, setOverrideHistory] = useState<number[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const generateCaptcha = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let length = 6;
    if (difficulty === CaptchaDifficulty.EASY) length = 4;
    if (difficulty === CaptchaDifficulty.HARD) length = 9;

    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaText(result);
    setUserInput('');
    setError(null);
  };

  useEffect(() => {
    generateCaptcha();
    const saved = localStorage.getItem('miner_overrides');
    if (saved) {
      const parsed = JSON.parse(saved).filter((t: number) => Date.now() - t < 3600000);
      setOverrideHistory(parsed);
    }
  }, [difficulty]);

  useEffect(() => {
    if (canvasRef.current && captchaText) {
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;

      const width = canvasRef.current.width;
      const height = canvasRef.current.height;

      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);

      const lineCount = difficulty === CaptchaDifficulty.EASY ? 4 : difficulty === CaptchaDifficulty.HARD ? 15 : 8;
      for (let i = 0; i < lineCount; i++) {
        ctx.strokeStyle = `rgba(139, 92, 246, ${Math.random() * 0.4})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, Math.random() * height);
        ctx.lineTo(width, Math.random() * height);
        ctx.stroke();
      }

      ctx.font = `bold ${difficulty === CaptchaDifficulty.HARD ? '20px' : '26px'} "JetBrains Mono"`;
      ctx.textBaseline = 'middle';

      const charWidth = width / (captchaText.length + 1);

      for (let i = 0; i < captchaText.length; i++) {
        const x = charWidth + i * charWidth;
        const y = height / 2 + (Math.random() - 0.5) * (difficulty === CaptchaDifficulty.HARD ? 20 : 12);
        const angle = (Math.random() - 0.5) * (difficulty === CaptchaDifficulty.HARD ? 0.7 : 0.3);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.3)';
        ctx.fillText(captchaText[i], 2, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(captchaText[i], 0, 0);
        ctx.restore();
      }

      const dotCount = difficulty === CaptchaDifficulty.EASY ? 20 : difficulty === CaptchaDifficulty.HARD ? 80 : 40;
      for (let i = 0; i < dotCount; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#3f3f46' : '#8b5cf633';
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [captchaText, difficulty]);

  const handleManualOverride = () => {
    const now = Date.now();
    const activeHistory = overrideHistory.filter(t => now - t < 3600000);
    if (activeHistory.length >= 3) {
      setError('⚠️ OVERRIDE BLOCKED');
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      return;
    }
    const newHistory = [...activeHistory, now];
    setOverrideHistory(newHistory);
    localStorage.setItem('miner_overrides', JSON.stringify(newHistory));
    generateCaptcha();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput || loading) return;

    setLoading(true);
    setError(null);

    const result = await onVerify(userInput, captchaText);

    if (result.success) {
      setIsSuccessFlash(true);
      setTimeout(() => {
        onSuccess(difficulty);
        setIsSuccessFlash(false);
        generateCaptcha();
      }, 500);
    } else {
      setError('⚠️ SIGNAL INTERRUPTED: RETRY');
      setIsShaking(true);
      setUserInput('');
      setTimeout(() => setIsShaking(false), 500);
    }
    setLoading(false);
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl relative overflow-hidden group">
      <div className="flex bg-zinc-900/50 p-1 rounded-lg border border-zinc-800 mb-5 gap-1 relative z-10">
        {(['easy', 'medium', 'hard'] as CaptchaDifficulty[]).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setDifficulty(level)}
            className={`neo-btn neo-btn-sm ${difficulty === level ? 'neo-btn-primary' : ''}`}
            style={{ flex: 1 }}
          >
            {level}
          </button>
        ))}
      </div>

      <div className="mb-5 relative">
        <canvas
          ref={canvasRef}
          width={360}
          height={100}
          className={`w-full h-24 rounded bg-zinc-900 border border-zinc-800 transition-all duration-300 ${isShaking ? 'border-red-500/50' : isSuccessFlash ? 'border-green-500/50 scale-[1.01]' : 'group-hover:border-purple-500/30'
            }`}
        />
        <div className="mt-2 flex justify-between items-center px-1">
          <span className="text-[9px] uppercase tracking-widest text-white font-bold">Encrypted Stream</span>
          <span className="text-[9px] uppercase tracking-widest text-white font-bold">{difficulty === 'easy' ? '0.002' : difficulty === 'hard' ? '0.012' : '0.005'} SOL</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className={`relative ${isShaking ? 'animate-shake' : ''}`}>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Validate Hash..."
            className={`w-full bg-zinc-900 border rounded-lg px-4 py-3 text-center text-xl font-bold tracking-[0.3em] text-white placeholder:text-zinc-700 focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all ${error ? 'border-red-500 text-red-400' : isSuccessFlash ? 'border-green-500' : 'border-zinc-800'
              }`}
            autoFocus
            autoComplete="off"
            disabled={isSuccessFlash}
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading || !userInput || isSuccessFlash}
            className="neo-btn neo-btn-primary"
            style={{ flex: 2 }}
          >
            {loading ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 'Broadcasting'}
          </button>
          <button
            type="button"
            onClick={handleManualOverride}
            className="neo-btn neo-btn-icon"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CaptchaChallenge;
