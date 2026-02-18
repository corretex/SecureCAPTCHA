import { useState, useCallback, useEffect } from 'react';
import { CaptchaModal } from './components/CaptchaModal';
import { CodeBlock } from './components/CodeBlock';

type ChallengeType = 'text' | 'math' | 'image_selection';

interface FormData {
  name: string;
  email: string;
  message: string;
}

export function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [challengeType, setChallengeType] = useState<ChallengeType>('text');
  const [difficulty, setDifficulty] = useState(3);
  const [formData, setFormData] = useState<FormData>({ name: '', email: '', message: '' });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [activeTab, setActiveTab] = useState<'demo' | 'docs' | 'api'>('demo');

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleCaptchaSuccess = useCallback((token: string) => {
    setCaptchaToken(token);
    setIsModalOpen(false);
  }, []);

  const handleCaptchaClose = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaToken) {
      setIsModalOpen(true);
      return;
    }
    setFormSubmitted(true);
    setTimeout(() => {
      setFormSubmitted(false);
      setCaptchaToken(null);
      setFormData({ name: '', email: '', message: '' });
    }, 3000);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-50 via-white to-blue-50'}`}>
      <header className={`border-b ${theme === 'dark' ? 'border-gray-800 bg-gray-900/80' : 'border-gray-200 bg-white/80'} backdrop-blur-sm sticky top-0 z-50`}>
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>SecureCAPTCHA</h1>
              <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Production-Ready CAPTCHA System</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex items-center gap-1">
              {(['demo', 'docs', 'api'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-900'
                      : theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
            
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className={`p-2 rounded-lg transition-colors ${
                theme === 'dark' ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'demo' && (
          <div className="space-y-8">
            <section className="text-center py-12">
              <h2 className={`text-4xl font-bold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Secure Your Forms with CAPTCHA
              </h2>
              <p className={`text-lg max-w-2xl mx-auto ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                A production-ready CAPTCHA system with server-side validation, cryptographic tokens, and multiple challenge types.
              </p>
            </section>

            <div className="grid lg:grid-cols-2 gap-8">
              <div className={`rounded-2xl p-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Configuration
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Challenge Type
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['text', 'math', 'image_selection'] as const).map(type => (
                        <button
                          key={type}
                          onClick={() => setChallengeType(type)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            challengeType === type
                              ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                              : theme === 'dark'
                                ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {type === 'image_selection' ? 'Image' : type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Difficulty Level: {difficulty}
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={difficulty}
                      onChange={e => setDifficulty(parseInt(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between text-xs mt-1">
                      <span className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>Easy</span>
                      <span className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>Hard</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 transition-all transform hover:-translate-y-0.5"
                  >
                    Open CAPTCHA Demo
                  </button>

                  {captchaToken && (
                    <div className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-green-900/30 border border-green-800' : 'bg-green-50 border border-green-200'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className={`font-medium ${theme === 'dark' ? 'text-green-400' : 'text-green-700'}`}>
                          Verified Successfully
                        </span>
                      </div>
                      <p className={`text-xs font-mono break-all ${theme === 'dark' ? 'text-green-300/70' : 'text-green-600/70'}`}>
                        Token: {captchaToken.substring(0, 50)}...
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className={`rounded-2xl p-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Protected Form Example
                </h3>
                
                {formSubmitted ? (
                  <div className={`p-6 rounded-xl text-center ${theme === 'dark' ? 'bg-green-900/30' : 'bg-green-50'}`}>
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500 flex items-center justify-center">
                      <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h4 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      Form Submitted Successfully!
                    </h4>
                    <p className={`mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      Your message has been sent.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                        Name
                      </label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                          theme === 'dark'
                            ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                        } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                        placeholder="John Doe"
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                        Email
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        className={`w-full px-4 py-2 rounded-lg border transition-colors ${
                          theme === 'dark'
                            ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                        } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                        placeholder="john@example.com"
                      />
                    </div>
                    
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                        Message
                      </label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        required
                        rows={3}
                        className={`w-full px-4 py-2 rounded-lg border transition-colors resize-none ${
                          theme === 'dark'
                            ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500'
                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                        } focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
                        placeholder="Your message..."
                      />
                    </div>

                    <input type="text" name="_hp_field" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />

                    <button
                      type="submit"
                      className={`w-full py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                        captchaToken
                          ? 'bg-green-500 text-white hover:bg-green-600'
                          : 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40'
                      }`}
                    >
                      {captchaToken ? (
                        <>
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Submit (Verified)
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                          </svg>
                          Submit (Requires CAPTCHA)
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <section className={`rounded-2xl p-8 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
              <h3 className={`text-2xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Features
              </h3>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { icon: '🔐', title: 'Server-Side Validation', desc: 'Zero client-side verification. All answers validated securely on the server.' },
                  { icon: '🔑', title: 'Cryptographic Tokens', desc: 'HMAC-SHA256 signed tokens with timing-safe comparison.' },
                  { icon: '⏱️', title: 'Expiration Control', desc: 'Configurable TTL with automatic token invalidation.' },
                  { icon: '🚫', title: 'Rate Limiting', desc: 'Per-IP rate limiting to prevent brute force attacks.' },
                  { icon: '🤖', title: 'Bot Detection', desc: 'Multi-layered bot detection with fingerprinting.' },
                  { icon: '♿', title: 'Accessibility', desc: 'ARIA labels, keyboard navigation, and audio challenges.' },
                  { icon: '🎨', title: 'Customizable', desc: 'CSS variables for complete theme customization.' },
                  { icon: '📱', title: 'Responsive', desc: 'Mobile-first design that works on all devices.' },
                  { icon: '⚡', title: 'Progressive Difficulty', desc: 'Difficulty scales based on failed attempts.' },
                ].map((feature, i) => (
                  <div key={i} className={`p-4 rounded-xl ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                    <div className="text-2xl mb-2">{feature.icon}</div>
                    <h4 className={`font-semibold mb-1 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{feature.title}</h4>
                    <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{feature.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'docs' && (
          <div className="space-y-8">
            <section>
              <h2 className={`text-3xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Documentation
              </h2>
              
              <div className={`rounded-2xl p-6 space-y-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
                <div>
                  <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Installation
                  </h3>
                  <CodeBlock theme={theme} code="npm install @secure-captcha/core" />
                </div>

                <div>
                  <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Server Setup
                  </h3>
                  <CodeBlock
                    theme={theme}
                    code={`import { createCaptchaServer } from '@secure-captcha/core';

const captcha = createCaptchaServer({
  port: 3001,
  corsOrigins: ['http://localhost:3000'],
  defaultDifficulty: 3,
  challengeTTL: 120000,
  maxAttempts: 3
});

captcha.start();`}
                  />
                </div>

                <div>
                  <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Client Usage
                  </h3>
                  <CodeBlock
                    theme={theme}
                    code={`import { SecureCaptchaModal } from '@secure-captcha/core/client';

const modal = new SecureCaptchaModal({
  apiUrl: 'http://localhost:3001/captcha',
  theme: 'auto',
  challengeType: 'text',
  difficulty: 3,
  onSuccess: (token) => {
    console.log('Verification token:', token);
  }
});

modal.open();`}
                  />
                </div>

                <div>
                  <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Protecting Forms
                  </h3>
                  <CodeBlock
                    theme={theme}
                    code={`import { protectForm } from '@secure-captcha/core/client';

protectForm('#contact-form', {
  apiUrl: 'http://localhost:3001/captcha',
  onSuccess: (token) => {
    // Form will be submitted automatically
  }
});`}
                  />
                </div>

                <div>
                  <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                    Backend Middleware
                  </h3>
                  <CodeBlock
                    theme={theme}
                    code={`import express from 'express';
import { verifyCaptchaToken } from '@secure-captcha/core';

const app = express();

app.post('/api/submit', verifyCaptchaToken(), (req, res) => {
  // Request is verified
  res.json({ success: true });
});`}
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-8">
            <section>
              <h2 className={`text-3xl font-bold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                API Reference
              </h2>
              
              <div className="space-y-6">
                {[
                  {
                    method: 'POST',
                    endpoint: '/captcha/generate',
                    description: 'Generate a new challenge',
                    request: '{\n  "type": "text",\n  "difficulty": 3\n}',
                    response: '{\n  "success": true,\n  "challengeId": "abc123...",\n  "type": "text",\n  "fingerprint": "xyz789...",\n  "expiresIn": 120\n}'
                  },
                  {
                    method: 'POST',
                    endpoint: '/captcha/verify',
                    description: 'Validate user response',
                    request: '{\n  "challengeId": "abc123...",\n  "answer": "XYZABC",\n  "fingerprint": "xyz789..."\n}',
                    response: '{\n  "success": true,\n  "verificationToken": "eyJ...",\n  "expiresIn": 300\n}'
                  },
                  {
                    method: 'GET',
                    endpoint: '/captcha/image/:id',
                    description: 'Serve challenge image',
                    request: 'Query: ?grid=0 (optional for image selection)',
                    response: 'image/png'
                  }
                ].map((api, i) => (
                  <div key={i} className={`rounded-2xl p-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
                    <div className="flex items-center gap-3 mb-4">
                      <span className={`px-3 py-1 rounded-lg text-sm font-bold ${
                        api.method === 'POST' 
                          ? 'bg-green-500/20 text-green-500' 
                          : 'bg-blue-500/20 text-blue-500'
                      }`}>
                        {api.method}
                      </span>
                      <code className={`text-lg font-mono ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {api.endpoint}
                      </code>
                    </div>
                    <p className={`mb-4 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {api.description}
                    </p>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                          Request
                        </h4>
                        <CodeBlock theme={theme} code={api.request} />
                      </div>
                      <div>
                        <h4 className={`text-sm font-medium mb-2 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                          Response
                        </h4>
                        <CodeBlock theme={theme} code={api.response} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className={`rounded-2xl p-6 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white shadow-xl shadow-gray-200/50'}`}>
              <h3 className={`text-xl font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                Error Codes
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className={theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}>
                      <th className={`px-4 py-2 text-left text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Code</th>
                      <th className={`px-4 py-2 text-left text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Description</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
                    {[
                      ['CHALLENGE_NOT_FOUND', 'Challenge expired or doesn\'t exist'],
                      ['CHALLENGE_USED', 'Challenge already used'],
                      ['INCORRECT_ANSWER', 'Wrong answer provided'],
                      ['TOO_FAST', 'Response submitted too quickly'],
                      ['IP_LOCKED', 'IP is temporarily locked'],
                      ['RATE_LIMIT_EXCEEDED', 'Too many requests'],
                      ['BOT_DETECTED', 'Automated request blocked'],
                      ['TOKEN_EXPIRED', 'Verification token expired'],
                    ].map(([code, desc]) => (
                      <tr key={code}>
                        <td className={`px-4 py-2 font-mono text-sm ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>{code}</td>
                        <td className={`px-4 py-2 text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className={`border-t mt-12 ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
          <p className={`text-sm ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
            SecureCAPTCHA - Open Source CAPTCHA System
          </p>
          <div className="flex items-center gap-4">
            <a href="#" className={`text-sm ${theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}>
              GitHub
            </a>
            <a href="#" className={`text-sm ${theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}>
              License
            </a>
          </div>
        </div>
      </footer>

      <CaptchaModal
        isOpen={isModalOpen}
        onClose={handleCaptchaClose}
        onSuccess={handleCaptchaSuccess}
        theme={theme}
        challengeType={challengeType}
        difficulty={difficulty}
      />
    </div>
  );
}
