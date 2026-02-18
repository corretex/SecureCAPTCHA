import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

const SECRET_KEY = process.env.CAPTCHA_SECRET || randomBytes(32).toString('hex');
const TOKEN_SECRET = process.env.TOKEN_SECRET || randomBytes(32).toString('hex');

export function generateId() {
  return randomBytes(16).toString('hex');
}

export function hashAnswer(answer) {
  return createHmac('sha256', SECRET_KEY)
    .update(answer.toLowerCase().trim())
    .digest('hex');
}

export function verifyAnswerHash(answer, storedHash) {
  const answerHash = hashAnswer(answer);
  const answerBuffer = Buffer.from(answerHash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');
  
  if (answerBuffer.length !== storedBuffer.length) {
    return false;
  }
  
  return timingSafeEqual(answerBuffer, storedBuffer);
}

export function generateVerificationToken(challengeId, ipAddress) {
  const payload = {
    challengeId,
    ipAddress,
    timestamp: Date.now(),
    nonce: randomBytes(8).toString('hex')
  };
  
  const payloadString = JSON.stringify(payload);
  const payloadBase64 = Buffer.from(payloadString).toString('base64url');
  
  const signature = createHmac('sha256', TOKEN_SECRET)
    .update(payloadBase64)
    .digest('base64url');
  
  return `${payloadBase64}.${signature}`;
}

export function verifyToken(token, ipAddress, maxAgeMs = 300000) {
  try {
    const [payloadBase64, signature] = token.split('.');
    
    if (!payloadBase64 || !signature) {
      return { valid: false, error: 'INVALID_FORMAT' };
    }
    
    const expectedSignature = createHmac('sha256', TOKEN_SECRET)
      .update(payloadBase64)
      .digest('base64url');
    
    const sigBuffer = Buffer.from(signature, 'base64url');
    const expectedBuffer = Buffer.from(expectedSignature, 'base64url');
    
    if (sigBuffer.length !== expectedBuffer.length || !timingSafeEqual(sigBuffer, expectedBuffer)) {
      return { valid: false, error: 'INVALID_SIGNATURE' };
    }
    
    const payloadString = Buffer.from(payloadBase64, 'base64url').toString();
    const payload = JSON.parse(payloadString);
    
    if (Date.now() - payload.timestamp > maxAgeMs) {
      return { valid: false, error: 'TOKEN_EXPIRED' };
    }
    
    if (payload.ipAddress !== ipAddress) {
      return { valid: false, error: 'IP_MISMATCH' };
    }
    
    return { valid: true, payload };
  } catch (error) {
    return { valid: false, error: 'PARSE_ERROR' };
  }
}

export function generateFingerprint(req) {
  const components = [
    req.headers['user-agent'] || '',
    req.headers['accept-language'] || '',
    req.headers['accept-encoding'] || '',
    req.ip || req.connection?.remoteAddress || ''
  ];
  
  return createHmac('sha256', SECRET_KEY)
    .update(components.join('|'))
    .digest('hex')
    .substring(0, 16);
}

export function generateProofOfWorkChallenge(difficulty = 4) {
  const prefix = randomBytes(8).toString('hex');
  return {
    prefix,
    difficulty,
    target: '0'.repeat(difficulty)
  };
}

export function verifyProofOfWork(prefix, nonce, difficulty) {
  const hash = createHmac('sha256', SECRET_KEY)
    .update(`${prefix}${nonce}`)
    .digest('hex');
  
  return hash.startsWith('0'.repeat(difficulty));
}
