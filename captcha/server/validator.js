import { 
  verifyAnswerHash, 
  generateVerificationToken, 
  verifyProofOfWork 
} from './crypto.js';
import { 
  getChallenge, 
  incrementAttempts, 
  markChallengeUsed, 
  deleteChallenge,
  recordIpFailure,
  resetIpFailures,
  isIpLocked,
  getConfig
} from './storage.js';

const MIN_SOLVE_TIME_MS = 2000;
const MAX_SOLVE_TIME_MS = 300000;

export function validateChallengeResponse(challengeId, answer, ipAddress, metadata = {}) {
  if (isIpLocked(ipAddress)) {
    return {
      success: false,
      error: 'IP_LOCKED',
      message: 'Too many failed attempts. Please try again later.',
      retryAfter: getConfig().lockoutDuration / 1000
    };
  }
  
  const challenge = getChallenge(challengeId);
  
  if (!challenge) {
    recordIpFailure(ipAddress);
    return {
      success: false,
      error: 'CHALLENGE_NOT_FOUND',
      message: 'Challenge expired or not found. Please request a new challenge.'
    };
  }
  
  if (challenge.used) {
    recordIpFailure(ipAddress);
    return {
      success: false,
      error: 'CHALLENGE_USED',
      message: 'This challenge has already been used. Please request a new challenge.'
    };
  }
  
  if (challenge.ipAddress !== ipAddress) {
    recordIpFailure(ipAddress);
    return {
      success: false,
      error: 'IP_MISMATCH',
      message: 'Security validation failed. Please request a new challenge.'
    };
  }
  
  const solveTime = Date.now() - challenge.createdAt;
  
  if (solveTime < MIN_SOLVE_TIME_MS) {
    recordIpFailure(ipAddress);
    markChallengeUsed(challengeId);
    return {
      success: false,
      error: 'TOO_FAST',
      message: 'Response submitted too quickly. Please try again.'
    };
  }
  
  if (solveTime > MAX_SOLVE_TIME_MS) {
    deleteChallenge(challengeId);
    return {
      success: false,
      error: 'CHALLENGE_EXPIRED',
      message: 'Challenge has expired. Please request a new challenge.'
    };
  }
  
  if (challenge.requiresProofOfWork && metadata.proofOfWork) {
    const { prefix, nonce, difficulty } = metadata.proofOfWork;
    
    if (!verifyProofOfWork(prefix, nonce, difficulty)) {
      recordIpFailure(ipAddress);
      return {
        success: false,
        error: 'INVALID_PROOF_OF_WORK',
        message: 'Proof of work validation failed.'
      };
    }
  }
  
  incrementAttempts(challengeId);
  
  const isCorrect = verifyAnswerHash(answer, challenge.answerHash);
  
  if (!isCorrect) {
    recordIpFailure(ipAddress);
    
    const updatedChallenge = getChallenge(challengeId);
    const remainingAttempts = updatedChallenge 
      ? getConfig().maxAttempts - updatedChallenge.attempts 
      : 0;
    
    return {
      success: false,
      error: 'INCORRECT_ANSWER',
      message: 'Incorrect answer. Please try again.',
      remainingAttempts,
      needsNewChallenge: remainingAttempts <= 0
    };
  }
  
  markChallengeUsed(challengeId);
  resetIpFailures(ipAddress);
  
  const verificationToken = generateVerificationToken(challengeId, ipAddress);
  
  return {
    success: true,
    verificationToken,
    expiresIn: 300
  };
}

export function validateImageSelectionResponse(challengeId, selectedIndices, ipAddress, metadata = {}) {
  const sortedIndices = [...selectedIndices].sort((a, b) => a - b).join(',');
  return validateChallengeResponse(challengeId, sortedIndices, ipAddress, metadata);
}
