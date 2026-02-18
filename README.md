# SecureCAPTCHA

A production-ready CAPTCHA modal system with full server-side validation, cryptographically signed tokens, and multiple challenge types.

## Features

- Full server-side validation with zero client-side verification
- Cryptographically signed challenge tokens using HMAC-SHA256
- Challenge expiration mechanism with configurable TTL
- One-time use tokens that invalidate after verification attempt
- Rate limiting per IP (configurable)
- Request fingerprinting
- Timing-safe comparison for verification
- Challenge difficulty scaling based on failed attempts
- Proof-of-work requirement for suspicious requests
- CSRF protection
- Secure HTTP headers
- Accessible design (ARIA labels, keyboard navigation)
- Dark/light theme support
- Responsive mobile-first layout

## Installation

```bash
npm install @secure-captcha/core
```

## Quick Start

### Server Setup

```javascript
import { createCaptchaServer } from '@secure-captcha/core';

const captcha = createCaptchaServer({
  port: 3001,
  corsOrigins: ['http://localhost:3000'],
  defaultDifficulty: 3,
  challengeTTL: 120000,
  maxAttempts: 3
});

captcha.start();
```

### Client Setup

```html
<link rel="stylesheet" href="node_modules/@secure-captcha/core/client/captcha-modal.css">
<script type="module">
  import { SecureCaptchaModal, protectForm } from '@secure-captcha/core/client/captcha-modal.js';
  
  protectForm('#my-form', {
    apiUrl: 'http://localhost:3001/captcha',
    onSuccess: (token) => console.log('Verified:', token),
    onError: (error) => console.error('Error:', error)
  });
</script>
```

## API Reference

### Server Endpoints

#### POST /captcha/generate

Generates a new challenge.

**Request Body:**
```json
{
  "type": "text",
  "difficulty": 3
}
```

**Response:**
```json
{
  "success": true,
  "challengeId": "a1b2c3d4e5f6...",
  "type": "text",
  "fingerprint": "abc123...",
  "expiresIn": 120
}
```

#### POST /captcha/verify

Validates user response.

**Request Body:**
```json
{
  "challengeId": "a1b2c3d4e5f6...",
  "answer": "ABC123",
  "fingerprint": "abc123...",
  "mouseMovements": [{"x": 100, "y": 200, "t": 1500}]
}
```

**Response (Success):**
```json
{
  "success": true,
  "verificationToken": "eyJ...",
  "expiresIn": 300
}
```

**Response (Failure):**
```json
{
  "success": false,
  "error": "INCORRECT_ANSWER",
  "message": "Incorrect answer. Please try again.",
  "remainingAttempts": 2
}
```

#### GET /captcha/image/:id

Serves the challenge image.

**Query Parameters:**
- `grid` (optional): Grid index for image selection challenges

#### GET /captcha/audio/:id

Serves audio challenge data.

### Challenge Types

#### Text Challenge

6 alphanumeric characters with:
- Random rotation per character
- Variable font sizes and families
- Noise lines and dots overlay
- Color gradients
- Wave distortion effect

```javascript
const challenge = generateChallenge('text', 3);
```

#### Math Challenge

Arithmetic problems with:
- Operations: addition, subtraction, multiplication
- Number ranges producing results between 1-100
- Visual rendering with distortion

```javascript
const challenge = generateChallenge('math', 3);
```

#### Image Selection Challenge

3x3 grid of images where user must select images matching a category.

```javascript
const challenge = generateChallenge('image_selection', 3);
```

### Middleware

#### verifyCaptchaToken

Protects routes by requiring valid CAPTCHA tokens.

```javascript
import express from 'express';
import { createCaptchaServer, verifyCaptchaToken } from '@secure-captcha/core';

const app = express();

app.post('/submit', verifyCaptchaToken(), (req, res) => {
  res.json({ success: true, message: 'Form submitted successfully' });
});
```

**Options:**
```javascript
verifyCaptchaToken({
  tokenHeader: 'x-captcha-token',
  tokenBody: 'captchaToken',
  maxAgeMs: 300000
});
```

#### createCaptchaMiddleware

Creates a set of security middlewares.

```javascript
import { createCaptchaMiddleware } from '@secure-captcha/core';

const middlewares = createCaptchaMiddleware({
  securityHeaders: true,
  botDetection: true,
  fingerprint: true,
  ipLockout: true,
  rateLimit: true,
  rateLimitMax: 10,
  rateLimitWindow: 60000,
  honeypot: true,
  honeypotField: '_hp_field'
});

app.use('/api', ...middlewares);
```

### Client API

#### SecureCaptchaModal

```javascript
import { SecureCaptchaModal } from '@secure-captcha/core/client/captcha-modal.js';

const modal = new SecureCaptchaModal({
  apiUrl: 'http://localhost:3001/captcha',
  theme: 'auto',
  challengeType: 'text',
  difficulty: 3,
  onSuccess: (token) => {
    console.log('Verification token:', token);
  },
  onError: (error) => {
    console.error('Verification failed:', error);
  },
  onClose: () => {
    console.log('Modal closed');
  }
});

modal.open();
```

**Methods:**
- `open()` - Opens the modal and loads a challenge
- `close()` - Closes the modal
- `refresh()` - Loads a new challenge
- `switchToAudio()` - Switches to audio challenge
- `submit()` - Submits the answer
- `destroy()` - Removes the modal from DOM

#### initCaptcha

Initialize CAPTCHA on click triggers.

```javascript
import { initCaptcha } from '@secure-captcha/core/client/captcha-modal.js';

const modal = initCaptcha('.captcha-trigger', {
  apiUrl: 'http://localhost:3001/captcha',
  onSuccess: (token) => console.log(token)
});
```

#### protectForm

Automatically protect a form with CAPTCHA verification.

```javascript
import { protectForm } from '@secure-captcha/core/client/captcha-modal.js';

protectForm('#contact-form', {
  apiUrl: 'http://localhost:3001/captcha',
  onSuccess: (token) => {
    // Form will be submitted automatically
  }
});
```

## Configuration Options

### Server Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `port` | number | 3001 | Server port |
| `corsOrigins` | string[] | ['http://localhost:3000'] | Allowed CORS origins |
| `defaultDifficulty` | number | 3 | Default challenge difficulty (1-5) |
| `challengeTTL` | number | 120000 | Challenge time-to-live in ms |
| `maxAttempts` | number | 3 | Maximum attempts per challenge |
| `proofOfWorkThreshold` | number | 5 | Failures before requiring PoW |
| `lockoutDuration` | number | 900000 | IP lockout duration in ms |
| `maxFailuresBeforeLockout` | number | 10 | Failures before IP lockout |

### Client Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `apiUrl` | string | '/captcha' | CAPTCHA API base URL |
| `theme` | string | 'auto' | Theme: 'light', 'dark', 'auto' |
| `challengeType` | string | 'text' | Default challenge type |
| `difficulty` | number | 3 | Challenge difficulty (1-5) |
| `honeypotField` | string | '_hp_field' | Honeypot field name |
| `onSuccess` | function | - | Success callback |
| `onError` | function | - | Error callback |
| `onClose` | function | - | Close callback |

## CSS Customization

Override CSS variables to customize the appearance:

```css
:root {
  --captcha-primary: #2563eb;
  --captcha-primary-hover: #1d4ed8;
  --captcha-primary-text: #ffffff;
  --captcha-bg: #ffffff;
  --captcha-bg-secondary: #f3f4f6;
  --captcha-border: #e5e7eb;
  --captcha-text: #111827;
  --captcha-text-secondary: #6b7280;
  --captcha-error: #dc2626;
  --captcha-error-bg: #fef2f2;
  --captcha-success: #16a34a;
  --captcha-overlay: rgba(0, 0, 0, 0.5);
  --captcha-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  --captcha-radius: 12px;
  --captcha-radius-sm: 8px;
}
```

## Security Features

### Rate Limiting

Limits requests per IP to prevent brute force attacks.

### Bot Detection

Blocks requests from known bot user agents.

### Fingerprinting

Creates a browser fingerprint to detect suspicious patterns.

### Proof of Work

Requires computational work from suspicious clients.

### Timing Analysis

Rejects submissions that are too fast (< 2 seconds).

### IP Lockout

Locks out IPs after repeated failures.

### Honeypot Fields

Detects automated form submissions.

### Mouse Movement Tracking

Analyzes mouse movements to detect bots.

### CSRF Protection

Validates request origin headers.

## Integration Example

### Express.js Form Protection

```javascript
import express from 'express';
import { createCaptchaServer, verifyCaptchaToken } from '@secure-captcha/core';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const captcha = createCaptchaServer({
  port: 3001,
  corsOrigins: ['http://localhost:3000']
});

captcha.start();

app.post('/api/contact', verifyCaptchaToken(), (req, res) => {
  const { name, email, message } = req.body;
  
  res.json({
    success: true,
    message: 'Your message has been sent!'
  });
});

app.listen(3000);
```

### HTML Form

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="captcha-modal.css">
</head>
<body>
  <form id="contact-form" action="/api/contact" method="POST">
    <input type="text" name="name" placeholder="Name" required>
    <input type="email" name="email" placeholder="Email" required>
    <textarea name="message" placeholder="Message" required></textarea>
    <button type="submit">Send Message</button>
  </form>

  <script type="module">
    import { protectForm } from './captcha-modal.js';
    
    protectForm('#contact-form', {
      apiUrl: 'http://localhost:3001/captcha'
    });
  </script>
</body>
</html>
```

## Error Codes

| Code | Description |
|------|-------------|
| `CHALLENGE_NOT_FOUND` | Challenge expired or doesn't exist |
| `CHALLENGE_USED` | Challenge already used |
| `CHALLENGE_EXPIRED` | Challenge TTL exceeded |
| `INCORRECT_ANSWER` | Wrong answer provided |
| `TOO_FAST` | Response submitted too quickly |
| `IP_MISMATCH` | IP address doesn't match |
| `IP_LOCKED` | IP is temporarily locked |
| `RATE_LIMIT_EXCEEDED` | Too many requests |
| `BOT_DETECTED` | Automated request blocked |
| `INVALID_PROOF_OF_WORK` | PoW verification failed |
| `CAPTCHA_TOKEN_REQUIRED` | Token missing in request |
| `TOKEN_ALREADY_USED` | Token was already used |
| `TOKEN_EXPIRED` | Token has expired |
| `INVALID_SIGNATURE` | Token signature invalid |

## License

MIT
