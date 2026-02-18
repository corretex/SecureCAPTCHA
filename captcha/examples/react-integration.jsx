import { useState, useCallback, useEffect, useRef } from 'react';

const CAPTCHA_API_URL = 'http://localhost:3001/captcha';

function useCaptcha(options = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [token, setToken] = useState(null);
  const [isVerified, setIsVerified] = useState(false);
  const resolveRef = useRef(null);
  const rejectRef = useRef(null);

  const open = useCallback(() => {
    return new Promise((resolve, reject) => {
      resolveRef.current = resolve;
      rejectRef.current = reject;
      setIsOpen(true);
    });
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    if (rejectRef.current) {
      rejectRef.current(new Error('CAPTCHA cancelled'));
    }
  }, []);

  const handleSuccess = useCallback((verificationToken) => {
    setToken(verificationToken);
    setIsVerified(true);
    setIsOpen(false);
    if (resolveRef.current) {
      resolveRef.current(verificationToken);
    }
  }, []);

  const handleError = useCallback((error) => {
    console.error('CAPTCHA error:', error);
  }, []);

  const reset = useCallback(() => {
    setToken(null);
    setIsVerified(false);
  }, []);

  const verify = useCallback(async () => {
    if (isVerified && token) {
      return token;
    }
    return open();
  }, [isVerified, token, open]);

  return {
    isOpen,
    token,
    isVerified,
    open,
    close,
    handleSuccess,
    handleError,
    reset,
    verify,
    CaptchaModal: isOpen ? (
      <CaptchaModal
        onClose={close}
        onSuccess={handleSuccess}
        onError={handleError}
        apiUrl={options.apiUrl || CAPTCHA_API_URL}
        challengeType={options.challengeType || 'text'}
        difficulty={options.difficulty || 3}
      />
    ) : null
  };
}

function CaptchaModal({
  onClose,
  onSuccess,
  onError,
  apiUrl = CAPTCHA_API_URL,
  challengeType = 'text',
  difficulty = 3
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [selectedIndices, setSelectedIndices] = useState([]);
  const inputRef = useRef(null);

  const loadChallenge = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setAnswer('');
    setSelectedIndices([]);

    try {
      const response = await fetch(`${apiUrl}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: challengeType, difficulty }),
        credentials: 'include'
      });

      const data = await response.json();

      if (data.success) {
        setChallenge(data);
      } else {
        setError(data.message || 'Failed to load challenge');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [apiUrl, challengeType, difficulty]);

  useEffect(() => {
    loadChallenge();
  }, [loadChallenge]);

  useEffect(() => {
    if (!isLoading && inputRef.current && challengeType !== 'image_selection') {
      inputRef.current.focus();
    }
  }, [isLoading, challengeType]);

  const handleSubmit = async () => {
    if (!challenge) return;

    setIsLoading(true);
    setError('');

    try {
      const body = {
        challengeId: challenge.challengeId,
        fingerprint: challenge.fingerprint
      };

      if (challengeType === 'image_selection') {
        body.selectedIndices = selectedIndices;
      } else {
        body.answer = answer;
      }

      const response = await fetch(`${apiUrl}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'include'
      });

      const data = await response.json();

      if (data.success) {
        onSuccess(data.verificationToken);
      } else {
        setError(data.message || 'Verification failed');
        if (data.needsNewChallenge) {
          loadChallenge();
        } else {
          setAnswer('');
          setSelectedIndices([]);
        }
        onError?.(data.error);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      onError?.(err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelection = (index) => {
    setSelectedIndices(prev =>
      prev.includes(index)
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: 12,
          padding: 20,
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Security Verification</h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: 24,
              cursor: 'pointer',
              padding: 0
            }}
          >
            ×
          </button>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            Loading...
          </div>
        ) : (
          <>
            {challengeType !== 'image_selection' && challenge && (
              <img
                src={`${apiUrl}/image/${challenge.challengeId}`}
                alt="CAPTCHA"
                style={{ width: '100%', marginBottom: 16, borderRadius: 8 }}
              />
            )}

            {challengeType === 'image_selection' && challenge && (
              <>
                <p style={{ marginBottom: 12 }}>
                  Select all images containing {challenge.category}:
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {Array.from({ length: challenge.gridSize || 9 }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => toggleSelection(i)}
                      style={{
                        aspectRatio: '1',
                        border: selectedIndices.includes(i) ? '3px solid #2563eb' : '2px solid #ccc',
                        borderRadius: 8,
                        padding: 0,
                        cursor: 'pointer',
                        overflow: 'hidden'
                      }}
                    >
                      <img
                        src={`${apiUrl}/image/${challenge.challengeId}?grid=${i}`}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}

            {challengeType !== 'image_selection' && (
              <input
                ref={inputRef}
                type="text"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                placeholder="Enter answer"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  fontSize: 16,
                  border: '2px solid #e0e0e0',
                  borderRadius: 8,
                  marginBottom: 12,
                  boxSizing: 'border-box'
                }}
              />
            )}

            {error && (
              <div style={{
                padding: '12px 16px',
                backgroundColor: '#fee',
                color: '#c00',
                borderRadius: 8,
                marginBottom: 12,
                fontSize: 14
              }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={loadChallenge}
                disabled={isLoading}
                style={{
                  padding: '12px 16px',
                  backgroundColor: '#f0f0f0',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer'
                }}
              >
                ↻
              </button>
              <button
                onClick={handleSubmit}
                disabled={isLoading}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {isLoading ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ContactForm() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const captcha = useCaptcha({
    apiUrl: 'http://localhost:3001/captcha',
    challengeType: 'text',
    difficulty: 3
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const token = await captcha.verify();

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Captcha-Token': token
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      setResult(data);

      if (data.success) {
        setFormData({ name: '', email: '', message: '' });
        captcha.reset();
      }
    } catch (error) {
      setResult({ success: false, message: 'Submission cancelled' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div style={{ maxWidth: 400, margin: '40px auto', padding: 20 }}>
      <h1>Contact Us</h1>

      {result && (
        <div style={{
          padding: '12px 16px',
          backgroundColor: result.success ? '#d4edda' : '#f8d7da',
          color: result.success ? '#155724' : '#721c24',
          borderRadius: 8,
          marginBottom: 16
        }}>
          {result.message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <label>Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            style={{ width: '100%', padding: 12, marginTop: 4 }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            style={{ width: '100%', padding: 12, marginTop: 4 }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label>Message</label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            required
            rows={4}
            style={{ width: '100%', padding: 12, marginTop: 4 }}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            width: '100%',
            padding: 14,
            backgroundColor: captcha.isVerified ? '#28a745' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          {isSubmitting ? 'Submitting...' : captcha.isVerified ? 'Submit (Verified)' : 'Submit'}
        </button>
      </form>

      {captcha.CaptchaModal}
    </div>
  );
}

export { useCaptcha, CaptchaModal, ContactForm };
