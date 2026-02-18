import { verifyToken } from './crypto.js';
import { isTokenUsed, addUsedToken, isIpLocked, recordIpAttempt, getIpAttemptCount } from './storage.js';

const BOT_USER_AGENTS = [
  'bot', 'crawler', 'spider', 'scraper', 'curl', 'wget', 'python-requests',
  'httpie', 'postman', 'insomnia', 'axios', 'node-fetch', 'go-http-client'
];

export function getClientIp(req) {
  const forwardedFor = req.headers['x-forwarded-for'];
  
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  
  return req.ip || req.connection?.remoteAddress || 'unknown';
}

export function botDetectionMiddleware(req, res, next) {
  const userAgent = (req.headers['user-agent'] || '').toLowerCase();
  
  const isBot = BOT_USER_AGENTS.some(bot => userAgent.includes(bot));
  
  if (isBot) {
    return res.status(403).json({
      success: false,
      error: 'BOT_DETECTED',
      message: 'Automated requests are not allowed.'
    });
  }
  
  next();
}

export function ipLockoutMiddleware(req, res, next) {
  const ipAddress = getClientIp(req);
  
  if (isIpLocked(ipAddress)) {
    return res.status(429).json({
      success: false,
      error: 'IP_LOCKED',
      message: 'Too many failed attempts. Please try again later.',
      retryAfter: 900
    });
  }
  
  next();
}

export function rateLimitMiddleware(maxRequests = 10, windowMs = 60000) {
  return (req, res, next) => {
    const ipAddress = getClientIp(req);
    const attemptCount = recordIpAttempt(ipAddress);
    
    if (attemptCount > maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
    
    next();
  };
}

export function honeypotMiddleware(honeypotField = '_hp_field') {
  return (req, res, next) => {
    if (req.body && req.body[honeypotField]) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_FAILED',
        message: 'Form validation failed.'
      });
    }
    
    next();
  };
}

export function fingerprintMiddleware(req, res, next) {
  const requiredHeaders = ['user-agent', 'accept-language'];
  const hasRequiredHeaders = requiredHeaders.every(header => req.headers[header]);
  
  if (!hasRequiredHeaders) {
    return res.status(400).json({
      success: false,
      error: 'INVALID_REQUEST',
      message: 'Invalid request headers.'
    });
  }
  
  next();
}

export function csrfProtectionMiddleware(req, res, next) {
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    const origin = req.headers.origin;
    const referer = req.headers.referer;
    const host = req.headers.host;
    
    if (origin) {
      const originHost = new URL(origin).host;
      
      if (originHost !== host) {
        return res.status(403).json({
          success: false,
          error: 'CSRF_VALIDATION_FAILED',
          message: 'Cross-origin request blocked.'
        });
      }
    }
  }
  
  next();
}

export function verifyCaptchaToken(options = {}) {
  const tokenHeader = options.tokenHeader || 'x-captcha-token';
  const tokenBody = options.tokenBody || 'captchaToken';
  const maxAgeMs = options.maxAgeMs || 300000;
  
  return (req, res, next) => {
    const ipAddress = getClientIp(req);
    const token = req.headers[tokenHeader] || req.body?.[tokenBody];
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'CAPTCHA_TOKEN_REQUIRED',
        message: 'CAPTCHA verification required.'
      });
    }
    
    if (isTokenUsed(token)) {
      return res.status(401).json({
        success: false,
        error: 'TOKEN_ALREADY_USED',
        message: 'CAPTCHA token has already been used.'
      });
    }
    
    const result = verifyToken(token, ipAddress, maxAgeMs);
    
    if (!result.valid) {
      return res.status(401).json({
        success: false,
        error: result.error,
        message: 'CAPTCHA verification failed.'
      });
    }
    
    addUsedToken(token);
    req.captchaVerified = true;
    req.captchaPayload = result.payload;
    
    next();
  };
}

export function securityHeadersMiddleware(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  
  next();
}

export function createCaptchaMiddleware(options = {}) {
  const middlewares = [];
  
  if (options.securityHeaders !== false) {
    middlewares.push(securityHeadersMiddleware);
  }
  
  if (options.botDetection !== false) {
    middlewares.push(botDetectionMiddleware);
  }
  
  if (options.fingerprint !== false) {
    middlewares.push(fingerprintMiddleware);
  }
  
  if (options.ipLockout !== false) {
    middlewares.push(ipLockoutMiddleware);
  }
  
  if (options.rateLimit !== false) {
    const maxRequests = options.rateLimitMax || 10;
    const windowMs = options.rateLimitWindow || 60000;
    middlewares.push(rateLimitMiddleware(maxRequests, windowMs));
  }
  
  if (options.honeypot) {
    middlewares.push(honeypotMiddleware(options.honeypotField));
  }
  
  return middlewares;
}
