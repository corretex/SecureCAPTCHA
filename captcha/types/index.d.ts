declare module '@secure-captcha/core' {
  import { Application, RequestHandler } from 'express';
  
  export interface ChallengeConfig {
    challengeTTL?: number;
    maxAttempts?: number;
    cleanupInterval?: number;
    lockoutDuration?: number;
    maxFailuresBeforeLockout?: number;
  }
  
  export interface ServerConfig extends ChallengeConfig {
    port?: number;
    corsOrigins?: string[];
    defaultDifficulty?: number;
    proofOfWorkThreshold?: number;
  }
  
  export interface Challenge {
    id: string;
    type: 'text' | 'math' | 'image_selection' | 'audio';
    answerHash: string;
    imageData?: Buffer;
    gridImages?: Array<{ index: number; imageData: Buffer }>;
    category?: string;
    digits?: number[];
    difficulty: number;
    createdAt: number;
    expiresAt?: number;
    attempts?: number;
    used?: boolean;
    ipAddress?: string;
    requiresProofOfWork?: boolean;
  }
  
  export interface StoredChallenge extends Challenge {
    expiresAt: number;
    attempts: number;
    used: boolean;
    ipAddress: string;
  }
  
  export interface ValidationResult {
    success: boolean;
    error?: string;
    message?: string;
    verificationToken?: string;
    expiresIn?: number;
    remainingAttempts?: number;
    needsNewChallenge?: boolean;
    retryAfter?: number;
  }
  
  export interface TokenVerificationResult {
    valid: boolean;
    error?: string;
    payload?: {
      challengeId: string;
      ipAddress: string;
      timestamp: number;
      nonce: string;
    };
  }
  
  export interface ProofOfWorkChallenge {
    prefix: string;
    difficulty: number;
    target: string;
  }
  
  export interface StorageStats {
    activeChallenges: number;
    usedTokens: number;
    trackedIps: number;
    lockedIps: number;
  }
  
  export interface CaptchaServer {
    app: Application;
    start: (port?: number) => Promise<import('http').Server>;
    verifyCaptchaToken: typeof verifyCaptchaToken;
  }
  
  export function createCaptchaServer(config?: ServerConfig): CaptchaServer;
  
  export function generateChallenge(
    type?: 'text' | 'math' | 'image_selection' | 'audio',
    difficulty?: number
  ): Challenge;
  
  export function validateChallengeResponse(
    challengeId: string,
    answer: string,
    ipAddress: string,
    metadata?: {
      fingerprint?: string;
      mouseMovements?: Array<{ x: number; y: number; t: number }>;
      proofOfWork?: { prefix: string; nonce: number; difficulty: number };
    }
  ): ValidationResult;
  
  export function verifyCaptchaToken(options?: {
    tokenHeader?: string;
    tokenBody?: string;
    maxAgeMs?: number;
  }): RequestHandler;
  
  export function configure(options: ChallengeConfig): void;
  
  export function getStats(): StorageStats;
  
  export function generateId(): string;
  
  export function hashAnswer(answer: string): string;
  
  export function verifyAnswerHash(answer: string, storedHash: string): boolean;
  
  export function generateVerificationToken(challengeId: string, ipAddress: string): string;
  
  export function verifyToken(token: string, ipAddress: string, maxAgeMs?: number): TokenVerificationResult;
  
  export function generateFingerprint(req: import('express').Request): string;
  
  export function generateProofOfWorkChallenge(difficulty?: number): ProofOfWorkChallenge;
  
  export function verifyProofOfWork(prefix: string, nonce: number, difficulty: number): boolean;
  
  export function storeChallenge(challenge: Challenge): void;
  
  export function getChallenge(id: string): StoredChallenge | null;
  
  export function incrementAttempts(id: string): void;
  
  export function markChallengeUsed(id: string): void;
  
  export function deleteChallenge(id: string): void;
  
  export function addUsedToken(token: string): void;
  
  export function isTokenUsed(token: string): boolean;
  
  export function recordIpAttempt(ipAddress: string): number;
  
  export function getIpAttemptCount(ipAddress: string): number;
  
  export function recordIpFailure(ipAddress: string): number;
  
  export function getIpFailureCount(ipAddress: string): number;
  
  export function isIpLocked(ipAddress: string): boolean;
  
  export function resetIpFailures(ipAddress: string): void;
  
  export function clearAll(): void;
  
  export function getClientIp(req: import('express').Request): string;
  
  export function botDetectionMiddleware: RequestHandler;
  
  export function ipLockoutMiddleware: RequestHandler;
  
  export function rateLimitMiddleware(maxRequests?: number, windowMs?: number): RequestHandler;
  
  export function honeypotMiddleware(honeypotField?: string): RequestHandler;
  
  export function fingerprintMiddleware: RequestHandler;
  
  export function csrfProtectionMiddleware: RequestHandler;
  
  export function securityHeadersMiddleware: RequestHandler;
  
  export function createCaptchaMiddleware(options?: {
    securityHeaders?: boolean;
    botDetection?: boolean;
    fingerprint?: boolean;
    ipLockout?: boolean;
    rateLimit?: boolean;
    rateLimitMax?: number;
    rateLimitWindow?: number;
    honeypot?: boolean;
    honeypotField?: string;
  }): RequestHandler[];
}

declare module '@secure-captcha/core/client' {
  export interface CaptchaModalOptions {
    apiUrl?: string;
    theme?: 'light' | 'dark' | 'auto';
    challengeType?: 'text' | 'math' | 'image_selection' | 'audio';
    difficulty?: number;
    onSuccess?: (token: string) => void;
    onError?: (error: string) => void;
    onClose?: () => void;
    honeypotField?: string;
    stylesUrl?: string;
  }
  
  export interface CaptchaModalState {
    isOpen: boolean;
    isLoading: boolean;
    challengeId: string | null;
    challengeType: string | null;
    category: string | null;
    selectedIndices: number[];
    fingerprint: string | null;
    proofOfWork: { prefix: string; difficulty: number; target: string } | null;
    mouseMovements: Array<{ x: number; y: number; t: number }>;
    startTime: number | null;
    error: string | null;
  }
  
  export class SecureCaptchaModal {
    constructor(options?: CaptchaModalOptions);
    
    options: Required<CaptchaModalOptions>;
    state: CaptchaModalState;
    elements: Record<string, HTMLElement>;
    
    open(): Promise<void>;
    close(): void;
    refresh(): Promise<void>;
    switchToAudio(): Promise<void>;
    submit(): Promise<void>;
    destroy(): void;
    
    protected injectStyles(): void;
    protected createModal(): void;
    protected attachEventListeners(): void;
    protected handleKeydown(e: KeyboardEvent): void;
    protected trapFocus(e: KeyboardEvent): void;
    protected trackMouseMovement(e: MouseEvent): void;
    protected resetState(): void;
    protected loadChallenge(type?: string): Promise<void>;
    protected renderChallenge(data: Record<string, unknown>): void;
    protected renderImageGrid(data: { gridSize: number; challengeId: string }): void;
    protected toggleGridItem(index: number, button: HTMLButtonElement): void;
    protected loadAudioChallenge(): Promise<void>;
    protected speakDigits(digits: number[]): void;
    protected solveProofOfWork(challenge: { prefix: string; difficulty: number; target: string }): Promise<{ prefix: string; nonce: number; difficulty: number }>;
    protected computeHash(input: string): Promise<string>;
    protected setLoading(isLoading: boolean): void;
    protected showError(message: string): void;
  }
  
  export function initCaptcha(triggerSelector: string, options?: CaptchaModalOptions): SecureCaptchaModal;
  
  export function protectForm(formSelector: string, options?: CaptchaModalOptions): SecureCaptchaModal | null;
}

declare global {
  interface Window {
    SecureCaptchaModal: typeof import('@secure-captcha/core/client').SecureCaptchaModal;
    initCaptcha: typeof import('@secure-captcha/core/client').initCaptcha;
    protectForm: typeof import('@secure-captcha/core/client').protectForm;
  }
}

export {};
