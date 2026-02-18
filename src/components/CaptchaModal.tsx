import { useState, useEffect, useRef, useCallback } from 'react';

type ChallengeType = 'text' | 'math' | 'image_selection';

interface CaptchaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string) => void;
  theme?: 'light' | 'dark';
  challengeType?: ChallengeType;
  difficulty?: number;
}

interface MouseMovement {
  x: number;
  y: number;
  t: number;
}

const DEMO_CHALLENGES = {
  text: ['ABC123', 'XYZ789', 'QWE456', 'RTY321', 'UIO654'],
  math: [
    { expression: '7 + 5', answer: '12' },
    { expression: '15 - 8', answer: '7' },
    { expression: '6 × 4', answer: '24' },
    { expression: '9 + 3', answer: '12' },
    { expression: '18 - 9', answer: '9' },
  ],
  image_categories: ['cars', 'trees', 'houses', 'animals']
};

export function CaptchaModal({
  isOpen,
  onClose,
  onSuccess,
  theme = 'light',
  challengeType = 'text',
  difficulty = 3
}: CaptchaModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState<{ id: string; type: ChallengeType; data: unknown } | null>(null);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [mouseMovements, setMouseMovements] = useState<MouseMovement[]>([]);
  const [startTime, setStartTime] = useState(0);
  
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const generateChallenge = useCallback(() => {
    setIsLoading(true);
    setError('');
    setAnswer('');
    setSelectedIndices([]);
    
    setTimeout(() => {
      const id = Math.random().toString(36).substring(2, 18);
      let data: unknown;
      
      switch (challengeType) {
        case 'math':
          data = DEMO_CHALLENGES.math[Math.floor(Math.random() * DEMO_CHALLENGES.math.length)];
          break;
        case 'image_selection':
          const category = DEMO_CHALLENGES.image_categories[Math.floor(Math.random() * DEMO_CHALLENGES.image_categories.length)];
          const correctIndices = Array.from({ length: 9 }, (_, i) => i)
            .sort(() => Math.random() - 0.5)
            .slice(0, Math.floor(Math.random() * 3) + 2);
          data = { category, correctIndices, gridSize: 9 };
          break;
        default:
          data = DEMO_CHALLENGES.text[Math.floor(Math.random() * DEMO_CHALLENGES.text.length)];
      }
      
      setChallenge({ id, type: challengeType, data });
      setIsLoading(false);
      setStartTime(Date.now());
    }, 500);
  }, [challengeType]);

  useEffect(() => {
    if (isOpen) {
      generateChallenge();
      setMouseMovements([]);
    }
  }, [isOpen, generateChallenge]);

  useEffect(() => {
    if (isOpen && inputRef.current && challengeType !== 'image_selection') {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, isLoading, challengeType]);

  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeydown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeydown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const trackMouseMovement = useCallback((e: React.MouseEvent) => {
    if (mouseMovements.length < 100 && startTime) {
      setMouseMovements(prev => [...prev, {
        x: e.clientX,
        y: e.clientY,
        t: Date.now() - startTime
      }]);
    }
  }, [mouseMovements.length, startTime]);

  const handleSubmit = useCallback(async () => {
    if (!challenge) return;
    
    setIsLoading(true);
    setError('');

    const solveTime = Date.now() - startTime;
    
    if (solveTime < 1000) {
      setTimeout(() => {
        setError('Please take your time to solve the challenge');
        setIsLoading(false);
      }, 500);
      return;
    }

    setTimeout(() => {
      let isCorrect = false;
      
      switch (challenge.type) {
        case 'text':
          isCorrect = answer.toUpperCase() === (challenge.data as string);
          break;
        case 'math':
          isCorrect = answer === (challenge.data as { answer: string }).answer;
          break;
        case 'image_selection':
          const { correctIndices } = challenge.data as { correctIndices: number[] };
          isCorrect = selectedIndices.length === correctIndices.length &&
            selectedIndices.every(i => correctIndices.includes(i));
          break;
      }

      if (isCorrect) {
        const token = btoa(JSON.stringify({
          challengeId: challenge.id,
          timestamp: Date.now(),
          fingerprint: Math.random().toString(36).substring(2)
        }));
        onSuccess(token);
      } else {
        setError('Incorrect answer. Please try again.');
        setAnswer('');
        setSelectedIndices([]);
      }
      
      setIsLoading(false);
    }, 800);
  }, [challenge, answer, selectedIndices, startTime, onSuccess]);

  const toggleImageSelection = (index: number) => {
    setSelectedIndices(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const renderChallengeImage = () => {
    if (!challenge) return null;

    const colors = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a'];
    
    switch (challenge.type) {
      case 'text':
        const text = challenge.data as string;
        return (
          <svg width="280" height="80" viewBox="0 0 280 80" className="rounded-lg">
            <defs>
              <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={theme === 'dark' ? '#374151' : '#f3f4f6'} />
                <stop offset="100%" stopColor={theme === 'dark' ? '#1f2937' : '#e5e7eb'} />
              </linearGradient>
            </defs>
            <rect width="280" height="80" fill="url(#bgGrad)" />
            {Array.from({ length: 8 * difficulty }).map((_, i) => (
              <line
                key={`line-${i}`}
                x1={Math.random() * 280}
                y1={Math.random() * 80}
                x2={Math.random() * 280}
                y2={Math.random() * 80}
                stroke={colors[Math.floor(Math.random() * colors.length)]}
                strokeWidth={1}
                opacity={0.3}
              />
            ))}
            {text.split('').map((char, i) => (
              <text
                key={i}
                x={30 + i * 40}
                y={50 + Math.sin(i) * 5 * (difficulty / 3)}
                fontSize={28 + Math.random() * 8}
                fontWeight="bold"
                fill={colors[i % colors.length]}
                transform={`rotate(${(Math.random() - 0.5) * 20 * (difficulty / 3)}, ${30 + i * 40}, 50)`}
                fontFamily="Arial, sans-serif"
              >
                {char}
              </text>
            ))}
            {Array.from({ length: 20 * difficulty }).map((_, i) => (
              <circle
                key={`dot-${i}`}
                cx={Math.random() * 280}
                cy={Math.random() * 80}
                r={Math.random() * 2 + 1}
                fill={colors[Math.floor(Math.random() * colors.length)]}
                opacity={0.4}
              />
            ))}
          </svg>
        );
      
      case 'math':
        const { expression } = challenge.data as { expression: string };
        return (
          <svg width="280" height="80" viewBox="0 0 280 80" className="rounded-lg">
            <defs>
              <linearGradient id="mathBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={theme === 'dark' ? '#374151' : '#f3f4f6'} />
                <stop offset="100%" stopColor={theme === 'dark' ? '#1f2937' : '#e5e7eb'} />
              </linearGradient>
            </defs>
            <rect width="280" height="80" fill="url(#mathBgGrad)" />
            {Array.from({ length: 5 * difficulty }).map((_, i) => (
              <line
                key={`line-${i}`}
                x1={Math.random() * 280}
                y1={Math.random() * 80}
                x2={Math.random() * 280}
                y2={Math.random() * 80}
                stroke={colors[Math.floor(Math.random() * colors.length)]}
                strokeWidth={1}
                opacity={0.3}
              />
            ))}
            <text
              x="140"
              y="50"
              fontSize="32"
              fontWeight="bold"
              fill={colors[0]}
              textAnchor="middle"
              fontFamily="Arial, sans-serif"
            >
              {expression} = ?
            </text>
          </svg>
        );
      
      default:
        return null;
    }
  };

  const renderImageGrid = () => {
    if (challenge?.type !== 'image_selection') return null;
    
    const { category, correctIndices } = challenge.data as { category: string; correctIndices: number[]; gridSize: number };
    
    return (
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }).map((_, i) => {
          const isTarget = correctIndices.includes(i);
          const isSelected = selectedIndices.includes(i);
          const hue = isTarget ? 200 + Math.random() * 40 : Math.random() * 60;
          
          return (
            <button
              key={i}
              onClick={() => toggleImageSelection(i)}
              className={`aspect-square rounded-lg overflow-hidden border-3 transition-all ${
                isSelected 
                  ? 'border-blue-500 ring-2 ring-blue-500/30 scale-[0.97]' 
                  : theme === 'dark' ? 'border-gray-600 hover:border-gray-500' : 'border-gray-300 hover:border-gray-400'
              }`}
              style={{
                backgroundColor: `hsl(${hue}, 60%, ${theme === 'dark' ? '30%' : '70%'})`
              }}
            >
              <div className="w-full h-full flex items-center justify-center">
                <span className={`text-xs font-bold ${theme === 'dark' ? 'text-white/50' : 'text-gray-600/50'}`}>
                  {isTarget ? category.toUpperCase() : 'OTHER'}
                </span>
              </div>
              {isSelected && (
                <div className="absolute top-1 right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onMouseMove={trackMouseMovement}
    >
      <div
        ref={modalRef}
        className={`w-full max-w-md rounded-2xl shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 ${
          theme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="captcha-title"
      >
        <div className={`flex items-center justify-between p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
          <h2 id="captcha-title" className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            Security Verification
          </h2>
          <button
            onClick={onClose}
            className={`p-2 rounded-lg transition-colors ${
              theme === 'dark' ? 'hover:bg-gray-700 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'
            }`}
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="p-5">
          <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {challengeType === 'text' && 'Enter the characters shown in the image below:'}
            {challengeType === 'math' && 'Solve the math problem shown below:'}
            {challengeType === 'image_selection' && challenge && `Select all images that contain ${(challenge.data as { category: string }).category}:`}
          </p>

          <div className={`rounded-xl p-3 mb-4 ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className={`mt-3 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  Loading challenge...
                </span>
              </div>
            ) : challengeType === 'image_selection' ? (
              renderImageGrid()
            ) : (
              <div className="flex justify-center">
                {renderChallengeImage()}
              </div>
            )}
          </div>

          {challengeType !== 'image_selection' && (
            <div className="mb-4">
              <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                {challengeType === 'math' ? 'Enter the answer:' : 'Enter the characters:'}
              </label>
              <input
                ref={inputRef}
                type="text"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                disabled={isLoading}
                className={`w-full px-4 py-3 rounded-xl border-2 text-lg tracking-wider transition-colors ${
                  theme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-500 focus:border-blue-500'
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                } focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50`}
                placeholder={challengeType === 'math' ? '?' : '• • • • • •'}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
              />
            </div>
          )}

          {error && (
            <div className={`mb-4 p-3 rounded-xl text-sm ${
              theme === 'dark' ? 'bg-red-900/30 text-red-400' : 'bg-red-50 text-red-600'
            } animate-in shake duration-300`}>
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={generateChallenge}
              disabled={isLoading}
              className={`p-3 rounded-xl transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50'
              }`}
              aria-label="Refresh challenge"
            >
              <svg className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
            
            <button
              onClick={() => {
                setError('Audio challenges are available in production mode');
              }}
              disabled={isLoading}
              className={`p-3 rounded-xl transition-colors ${
                theme === 'dark'
                  ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 disabled:opacity-50'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50'
              }`}
              aria-label="Audio challenge"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>
            
            <button
              onClick={handleSubmit}
              disabled={isLoading || (challengeType !== 'image_selection' && !answer) || (challengeType === 'image_selection' && selectedIndices.length === 0)}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
            >
              {isLoading ? 'Verifying...' : 'Verify'}
            </button>
          </div>
        </div>

        <div className={`flex items-center justify-between px-5 py-3 border-t ${theme === 'dark' ? 'border-gray-700 bg-gray-800/50' : 'border-gray-100 bg-gray-50'}`}>
          <span className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
            Protected by SecureCAPTCHA
          </span>
          <button className={`text-xs ${theme === 'dark' ? 'text-blue-400 hover:text-blue-300' : 'text-blue-500 hover:text-blue-600'}`}>
            Help
          </button>
        </div>
      </div>
    </div>
  );
}
