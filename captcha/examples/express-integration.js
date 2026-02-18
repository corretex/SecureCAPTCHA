import express from 'express';
import { createCaptchaServer, verifyCaptchaToken } from '../server/index.js';

const API_PORT = 3000;
const CAPTCHA_PORT = 3001;

const captcha = createCaptchaServer({
  port: CAPTCHA_PORT,
  corsOrigins: [`http://localhost:${API_PORT}`],
  defaultDifficulty: 3,
  challengeTTL: 120000,
  maxAttempts: 3,
  proofOfWorkThreshold: 5
});

captcha.start().then(() => {
  console.log(`CAPTCHA server running on port ${CAPTCHA_PORT}`);
});

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.post('/api/contact', verifyCaptchaToken({
  tokenHeader: 'x-captcha-token',
  tokenBody: 'captchaToken',
  maxAgeMs: 300000
}), (req, res) => {
  const { name, email, message } = req.body;
  
  console.log('Contact form submission:', { name, email, message });
  
  res.json({
    success: true,
    message: 'Your message has been sent successfully!'
  });
});

app.post('/api/register', verifyCaptchaToken(), (req, res) => {
  const { username, email, password } = req.body;
  
  console.log('User registration:', { username, email });
  
  res.json({
    success: true,
    message: 'Account created successfully!'
  });
});

app.post('/api/login', verifyCaptchaToken(), (req, res) => {
  const { email, password } = req.body;
  
  console.log('Login attempt:', { email });
  
  res.json({
    success: true,
    message: 'Login successful!'
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred'
  });
});

app.listen(API_PORT, () => {
  console.log(`API server running on port ${API_PORT}`);
});
