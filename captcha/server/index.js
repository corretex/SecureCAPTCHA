import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { generateChallenge } from './generator.js';
import { validateChallengeResponse, validateImageSelectionResponse } from './validator.js';
import { storeChallenge, getChallenge, configure, getStats, getIpFailureCount } from './storage.js';
import { generateFingerprint, generateProofOfWorkChallenge } from './crypto.js';
import { 
  createCaptchaMiddleware, 
  getClientIp, 
  verifyCaptchaToken 
} from './middleware.js';

const DEFAULT_CONFIG = {
  port: process.env.CAPTCHA_PORT || 3001,
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  defaultDifficulty: 3,
  challengeTTL: 120000,
  maxAttempts: 3,
  proofOfWorkThreshold: 5
};

export function createCaptchaServer(userConfig = {}) {
  const config = { ...DEFAULT_CONFIG, ...userConfig };
  
  configure({
    challengeTTL: config.challengeTTL,
    maxAttempts: config.maxAttempts
  });
  
  const app = express();
  
  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));
  
  app.use(cors({
    origin: config.corsOrigins,
    credentials: true
  }));
  
  app.use(express.json());
  
  app.set('trust proxy', true);
  
  const captchaMiddleware = createCaptchaMiddleware({
    rateLimitMax: 10,
    rateLimitWindow: 60000
  });
  
  app.post('/captcha/generate', ...captchaMiddleware, (req, res) => {
    const ipAddress = getClientIp(req);
    const { type = 'text', difficulty } = req.body;
    
    const failureCount = getIpFailureCount(ipAddress);
    const scaledDifficulty = Math.min(5, (difficulty || config.defaultDifficulty) + Math.floor(failureCount / 3));
    
    const challenge = generateChallenge(type, scaledDifficulty);
    
    const requiresProofOfWork = failureCount >= config.proofOfWorkThreshold;
    let proofOfWorkChallenge = null;
    
    if (requiresProofOfWork) {
      proofOfWorkChallenge = generateProofOfWorkChallenge(Math.min(6, 3 + Math.floor(failureCount / 5)));
    }
    
    storeChallenge({
      ...challenge,
      ipAddress,
      requiresProofOfWork
    });
    
    const fingerprint = generateFingerprint(req);
    
    const response = {
      success: true,
      challengeId: challenge.id,
      type: challenge.type,
      fingerprint,
      expiresIn: config.challengeTTL / 1000
    };
    
    if (proofOfWorkChallenge) {
      response.proofOfWork = proofOfWorkChallenge;
    }
    
    if (challenge.type === 'image_selection') {
      response.category = challenge.category;
      response.gridSize = 9;
    }
    
    res.json(response);
  });
  
  app.get('/captcha/image/:id', (req, res) => {
    const { id } = req.params;
    const { grid } = req.query;
    
    const challenge = getChallenge(id);
    
    if (!challenge) {
      return res.status(404).json({
        success: false,
        error: 'CHALLENGE_NOT_FOUND',
        message: 'Challenge not found or expired.'
      });
    }
    
    if (challenge.type === 'image_selection' && grid !== undefined) {
      const gridIndex = parseInt(grid, 10);
      
      if (isNaN(gridIndex) || gridIndex < 0 || gridIndex >= challenge.gridImages.length) {
        return res.status(400).json({
          success: false,
          error: 'INVALID_GRID_INDEX'
        });
      }
      
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(challenge.gridImages[gridIndex].imageData);
    } else if (challenge.imageData) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(challenge.imageData);
    } else {
      res.status(400).json({
        success: false,
        error: 'NO_IMAGE_DATA'
      });
    }
  });
  
  app.post('/captcha/verify', ...captchaMiddleware, (req, res) => {
    const ipAddress = getClientIp(req);
    const { 
      challengeId, 
      answer, 
      selectedIndices, 
      fingerprint, 
      mouseMovements,
      proofOfWork 
    } = req.body;
    
    if (!challengeId) {
      return res.status(400).json({
        success: false,
        error: 'MISSING_CHALLENGE_ID',
        message: 'Challenge ID is required.'
      });
    }
    
    const challenge = getChallenge(challengeId);
    
    if (!challenge) {
      return res.status(400).json({
        success: false,
        error: 'CHALLENGE_NOT_FOUND',
        message: 'Challenge not found or expired.'
      });
    }
    
    const metadata = {
      fingerprint,
      mouseMovements,
      proofOfWork
    };
    
    let result;
    
    if (challenge.type === 'image_selection' && Array.isArray(selectedIndices)) {
      result = validateImageSelectionResponse(challengeId, selectedIndices, ipAddress, metadata);
    } else if (answer !== undefined) {
      result = validateChallengeResponse(challengeId, answer.toString(), ipAddress, metadata);
    } else {
      return res.status(400).json({
        success: false,
        error: 'MISSING_ANSWER',
        message: 'Answer is required.'
      });
    }
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  });
  
  app.get('/captcha/audio/:id', (req, res) => {
    const { id } = req.params;
    const challenge = getChallenge(id);
    
    if (!challenge || challenge.type !== 'audio') {
      return res.status(404).json({
        success: false,
        error: 'AUDIO_CHALLENGE_NOT_FOUND'
      });
    }
    
    res.json({
      success: true,
      digits: challenge.digits,
      instruction: 'Enter the digits you hear'
    });
  });
  
  app.get('/captcha/stats', (req, res) => {
    res.json({
      success: true,
      stats: getStats()
    });
  });
  
  app.get('/captcha/health', (req, res) => {
    res.json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  });
  
  return {
    app,
    start: (port = config.port) => {
      return new Promise((resolve) => {
        const server = app.listen(port, () => {
          console.log(`CAPTCHA server running on port ${port}`);
          resolve(server);
        });
      });
    },
    verifyCaptchaToken
  };
}

export { verifyCaptchaToken } from './middleware.js';
export { generateChallenge } from './generator.js';
export { validateChallengeResponse } from './validator.js';
export { configure, getStats } from './storage.js';

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createCaptchaServer();
  server.start();
}
