const challenges = new Map();
const usedTokens = new Set();
const ipAttempts = new Map();
const ipFailures = new Map();

const DEFAULT_CONFIG = {
  challengeTTL: 120000,
  maxAttempts: 3,
  cleanupInterval: 60000,
  lockoutDuration: 900000,
  maxFailuresBeforeLockout: 10
};

let config = { ...DEFAULT_CONFIG };

export function configure(options) {
  config = { ...config, ...options };
}

export function getConfig() {
  return { ...config };
}

export function storeChallenge(challenge) {
  challenges.set(challenge.id, {
    ...challenge,
    createdAt: Date.now(),
    expiresAt: Date.now() + config.challengeTTL,
    attempts: 0,
    used: false
  });
}

export function getChallenge(id) {
  const challenge = challenges.get(id);
  
  if (!challenge) {
    return null;
  }
  
  if (Date.now() > challenge.expiresAt) {
    challenges.delete(id);
    return null;
  }
  
  return challenge;
}

export function incrementAttempts(id) {
  const challenge = challenges.get(id);
  
  if (challenge) {
    challenge.attempts += 1;
    
    if (challenge.attempts >= config.maxAttempts) {
      challenge.used = true;
    }
  }
}

export function markChallengeUsed(id) {
  const challenge = challenges.get(id);
  
  if (challenge) {
    challenge.used = true;
  }
}

export function deleteChallenge(id) {
  challenges.delete(id);
}

export function addUsedToken(token) {
  usedTokens.add(token);
}

export function isTokenUsed(token) {
  return usedTokens.has(token);
}

export function recordIpAttempt(ipAddress) {
  const now = Date.now();
  const attempts = ipAttempts.get(ipAddress) || [];
  
  attempts.push(now);
  
  const recentAttempts = attempts.filter(t => now - t < 60000);
  ipAttempts.set(ipAddress, recentAttempts);
  
  return recentAttempts.length;
}

export function getIpAttemptCount(ipAddress) {
  const now = Date.now();
  const attempts = ipAttempts.get(ipAddress) || [];
  return attempts.filter(t => now - t < 60000).length;
}

export function recordIpFailure(ipAddress) {
  const now = Date.now();
  const failures = ipFailures.get(ipAddress) || { count: 0, firstFailure: now };
  
  failures.count += 1;
  ipFailures.set(ipAddress, failures);
  
  return failures.count;
}

export function getIpFailureCount(ipAddress) {
  const failures = ipFailures.get(ipAddress);
  
  if (!failures) {
    return 0;
  }
  
  if (Date.now() - failures.firstFailure > config.lockoutDuration) {
    ipFailures.delete(ipAddress);
    return 0;
  }
  
  return failures.count;
}

export function isIpLocked(ipAddress) {
  return getIpFailureCount(ipAddress) >= config.maxFailuresBeforeLockout;
}

export function resetIpFailures(ipAddress) {
  ipFailures.delete(ipAddress);
}

export function getStats() {
  return {
    activeChallenges: challenges.size,
    usedTokens: usedTokens.size,
    trackedIps: ipAttempts.size,
    lockedIps: Array.from(ipFailures.entries())
      .filter(([ip]) => isIpLocked(ip)).length
  };
}

function cleanup() {
  const now = Date.now();
  
  for (const [id, challenge] of challenges) {
    if (now > challenge.expiresAt || challenge.used) {
      challenges.delete(id);
    }
  }
  
  for (const [ip, attempts] of ipAttempts) {
    const recent = attempts.filter(t => now - t < 60000);
    
    if (recent.length === 0) {
      ipAttempts.delete(ip);
    } else {
      ipAttempts.set(ip, recent);
    }
  }
  
  for (const [ip, failures] of ipFailures) {
    if (now - failures.firstFailure > config.lockoutDuration) {
      ipFailures.delete(ip);
    }
  }
  
  if (usedTokens.size > 10000) {
    usedTokens.clear();
  }
}

setInterval(cleanup, config.cleanupInterval);

export function clearAll() {
  challenges.clear();
  usedTokens.clear();
  ipAttempts.clear();
  ipFailures.clear();
}
