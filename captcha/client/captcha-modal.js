class SecureCaptchaModal {
  constructor(options = {}) {
    this.options = {
      apiUrl: options.apiUrl || '/captcha',
      theme: options.theme || 'auto',
      challengeType: options.challengeType || 'text',
      difficulty: options.difficulty || 3,
      onSuccess: options.onSuccess || (() => {}),
      onError: options.onError || (() => {}),
      onClose: options.onClose || (() => {}),
      honeypotField: options.honeypotField || '_hp_field',
      ...options
    };
    
    this.state = {
      isOpen: false,
      isLoading: false,
      challengeId: null,
      challengeType: null,
      category: null,
      selectedIndices: [],
      fingerprint: null,
      proofOfWork: null,
      mouseMovements: [],
      startTime: null,
      error: null
    };
    
    this.elements = {};
    this.boundHandleKeydown = this.handleKeydown.bind(this);
    this.boundTrackMouseMovement = this.trackMouseMovement.bind(this);
    
    this.injectStyles();
    this.createModal();
    this.attachEventListeners();
  }
  
  injectStyles() {
    if (document.getElementById('secure-captcha-styles')) {
      return;
    }
    
    const link = document.createElement('link');
    link.id = 'secure-captcha-styles';
    link.rel = 'stylesheet';
    link.href = this.options.stylesUrl || 'captcha-modal.css';
    document.head.appendChild(link);
  }
  
  createModal() {
    const modal = document.createElement('div');
    modal.className = 'captcha-modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'captcha-title');
    modal.setAttribute('aria-hidden', 'true');
    
    modal.innerHTML = `
      <div class="captcha-modal">
        <div class="captcha-modal-header">
          <h2 id="captcha-title" class="captcha-modal-title">Security Verification</h2>
          <button type="button" class="captcha-modal-close" aria-label="Close verification">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"/>
            </svg>
          </button>
        </div>
        
        <div class="captcha-modal-body">
          <div class="captcha-instructions" aria-live="polite"></div>
          
          <div class="captcha-challenge-container">
            <div class="captcha-loading" aria-hidden="true">
              <div class="captcha-spinner"></div>
              <span>Loading challenge...</span>
            </div>
            
            <div class="captcha-image-container" aria-hidden="true">
              <img class="captcha-image" alt="CAPTCHA challenge image" />
            </div>
            
            <div class="captcha-grid-container" aria-hidden="true"></div>
          </div>
          
          <div class="captcha-input-container">
            <label for="captcha-input" class="captcha-input-label">Enter the characters shown above:</label>
            <input 
              type="text" 
              id="captcha-input" 
              class="captcha-input" 
              autocomplete="off" 
              autocorrect="off" 
              autocapitalize="off" 
              spellcheck="false"
              aria-describedby="captcha-error"
            />
            <input type="text" class="captcha-honeypot" tabindex="-1" autocomplete="off" aria-hidden="true" />
          </div>
          
          <div class="captcha-error" id="captcha-error" role="alert" aria-hidden="true"></div>
          
          <div class="captcha-actions">
            <button type="button" class="captcha-btn captcha-btn-refresh" aria-label="Get a new challenge">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 3a5 5 0 00-4.546 2.914.5.5 0 01-.908-.418A6 6 0 0114 8a6 6 0 01-6 6 6 6 0 01-5.454-3.496.5.5 0 01.908-.418A5 5 0 108 3z"/>
                <path d="M8 4a.5.5 0 01.5.5v3h3a.5.5 0 010 1h-3.5a.5.5 0 01-.5-.5v-3.5A.5.5 0 018 4z"/>
              </svg>
              Refresh
            </button>
            <button type="button" class="captcha-btn captcha-btn-audio" aria-label="Switch to audio challenge">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1a.5.5 0 01.5.5v13a.5.5 0 01-1 0v-13A.5.5 0 018 1zm-4 4a.5.5 0 01.5.5v5a.5.5 0 01-1 0v-5A.5.5 0 014 5zm8 0a.5.5 0 01.5.5v5a.5.5 0 01-1 0v-5a.5.5 0 01.5-.5zm-6 2a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1a.5.5 0 01.5-.5zm4 0a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1a.5.5 0 01.5-.5z"/>
              </svg>
              Audio
            </button>
            <button type="button" class="captcha-btn captcha-btn-submit captcha-btn-primary" aria-label="Verify">
              Verify
            </button>
          </div>
        </div>
        
        <div class="captcha-modal-footer">
          <span class="captcha-branding">Protected by SecureCAPTCHA</span>
          <a href="#" class="captcha-help-link" aria-label="Get help with verification">Help</a>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    this.elements = {
      overlay: modal,
      modal: modal.querySelector('.captcha-modal'),
      closeBtn: modal.querySelector('.captcha-modal-close'),
      instructions: modal.querySelector('.captcha-instructions'),
      loading: modal.querySelector('.captcha-loading'),
      imageContainer: modal.querySelector('.captcha-image-container'),
      image: modal.querySelector('.captcha-image'),
      gridContainer: modal.querySelector('.captcha-grid-container'),
      inputContainer: modal.querySelector('.captcha-input-container'),
      inputLabel: modal.querySelector('.captcha-input-label'),
      input: modal.querySelector('.captcha-input'),
      honeypot: modal.querySelector('.captcha-honeypot'),
      error: modal.querySelector('.captcha-error'),
      refreshBtn: modal.querySelector('.captcha-btn-refresh'),
      audioBtn: modal.querySelector('.captcha-btn-audio'),
      submitBtn: modal.querySelector('.captcha-btn-submit')
    };
    
    this.elements.honeypot.name = this.options.honeypotField;
  }
  
  attachEventListeners() {
    this.elements.overlay.addEventListener('click', (e) => {
      if (e.target === this.elements.overlay) {
        this.close();
      }
    });
    
    this.elements.closeBtn.addEventListener('click', () => this.close());
    this.elements.refreshBtn.addEventListener('click', () => this.refresh());
    this.elements.audioBtn.addEventListener('click', () => this.switchToAudio());
    this.elements.submitBtn.addEventListener('click', () => this.submit());
    
    this.elements.input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        this.submit();
      }
    });
  }
  
  handleKeydown(e) {
    if (e.key === 'Escape') {
      this.close();
    }
    
    if (e.key === 'Tab') {
      this.trapFocus(e);
    }
  }
  
  trapFocus(e) {
    const focusableElements = this.elements.modal.querySelectorAll(
      'button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), a[href]'
    );
    
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    
    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }
  
  trackMouseMovement(e) {
    if (this.state.mouseMovements.length < 100) {
      this.state.mouseMovements.push({
        x: e.clientX,
        y: e.clientY,
        t: Date.now() - this.state.startTime
      });
    }
  }
  
  async open() {
    this.state.isOpen = true;
    this.state.startTime = Date.now();
    this.state.mouseMovements = [];
    this.state.error = null;
    
    this.elements.overlay.setAttribute('aria-hidden', 'false');
    this.elements.overlay.classList.add('captcha-modal-visible');
    
    document.addEventListener('keydown', this.boundHandleKeydown);
    this.elements.modal.addEventListener('mousemove', this.boundTrackMouseMovement);
    
    document.body.style.overflow = 'hidden';
    
    await this.loadChallenge();
    
    this.elements.input.focus();
  }
  
  close() {
    this.state.isOpen = false;
    
    this.elements.overlay.setAttribute('aria-hidden', 'true');
    this.elements.overlay.classList.remove('captcha-modal-visible');
    
    document.removeEventListener('keydown', this.boundHandleKeydown);
    this.elements.modal.removeEventListener('mousemove', this.boundTrackMouseMovement);
    
    document.body.style.overflow = '';
    
    this.resetState();
    this.options.onClose();
  }
  
  resetState() {
    this.state.challengeId = null;
    this.state.selectedIndices = [];
    this.state.error = null;
    this.elements.input.value = '';
    this.elements.error.textContent = '';
    this.elements.error.setAttribute('aria-hidden', 'true');
  }
  
  async loadChallenge(type = this.options.challengeType) {
    this.setLoading(true);
    
    try {
      const response = await fetch(`${this.options.apiUrl}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type,
          difficulty: this.options.difficulty
        }),
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.message || 'Failed to load challenge');
      }
      
      this.state.challengeId = data.challengeId;
      this.state.challengeType = data.type;
      this.state.fingerprint = data.fingerprint;
      this.state.proofOfWork = data.proofOfWork;
      this.state.category = data.category;
      this.state.selectedIndices = [];
      
      this.renderChallenge(data);
    } catch (error) {
      this.showError(error.message);
    } finally {
      this.setLoading(false);
    }
  }
  
  renderChallenge(data) {
    this.elements.imageContainer.setAttribute('aria-hidden', 'true');
    this.elements.gridContainer.setAttribute('aria-hidden', 'true');
    this.elements.inputContainer.style.display = 'block';
    
    switch (data.type) {
      case 'text':
        this.elements.instructions.textContent = 'Enter the characters shown in the image below:';
        this.elements.inputLabel.textContent = 'Enter the characters:';
        this.elements.image.src = `${this.options.apiUrl}/image/${data.challengeId}`;
        this.elements.imageContainer.setAttribute('aria-hidden', 'false');
        break;
        
      case 'math':
        this.elements.instructions.textContent = 'Solve the math problem shown below:';
        this.elements.inputLabel.textContent = 'Enter the answer:';
        this.elements.image.src = `${this.options.apiUrl}/image/${data.challengeId}`;
        this.elements.imageContainer.setAttribute('aria-hidden', 'false');
        break;
        
      case 'image_selection':
        this.elements.instructions.textContent = `Select all images that contain ${data.category}:`;
        this.elements.inputContainer.style.display = 'none';
        this.renderImageGrid(data);
        break;
        
      case 'audio':
        this.elements.instructions.textContent = 'Enter the digits you hear:';
        this.elements.inputLabel.textContent = 'Enter the digits:';
        this.elements.imageContainer.setAttribute('aria-hidden', 'true');
        this.loadAudioChallenge();
        break;
    }
  }
  
  renderImageGrid(data) {
    this.elements.gridContainer.innerHTML = '';
    this.elements.gridContainer.setAttribute('aria-hidden', 'false');
    
    for (let i = 0; i < data.gridSize; i++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'captcha-grid-item';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `Image ${i + 1}`);
      button.dataset.index = i;
      
      const img = document.createElement('img');
      img.src = `${this.options.apiUrl}/image/${data.challengeId}?grid=${i}`;
      img.alt = '';
      
      button.appendChild(img);
      
      button.addEventListener('click', () => this.toggleGridItem(i, button));
      
      this.elements.gridContainer.appendChild(button);
    }
  }
  
  toggleGridItem(index, button) {
    const isSelected = this.state.selectedIndices.includes(index);
    
    if (isSelected) {
      this.state.selectedIndices = this.state.selectedIndices.filter(i => i !== index);
      button.classList.remove('captcha-grid-item-selected');
      button.setAttribute('aria-pressed', 'false');
    } else {
      this.state.selectedIndices.push(index);
      button.classList.add('captcha-grid-item-selected');
      button.setAttribute('aria-pressed', 'true');
    }
  }
  
  async loadAudioChallenge() {
    try {
      const response = await fetch(`${this.options.apiUrl}/audio/${this.state.challengeId}`);
      const data = await response.json();
      
      if (data.success) {
        this.speakDigits(data.digits);
      }
    } catch (error) {
      this.showError('Failed to load audio challenge');
    }
  }
  
  speakDigits(digits) {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(digits.join(' ... '));
      utterance.rate = 0.7;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  }
  
  async refresh() {
    this.resetState();
    await this.loadChallenge();
    this.elements.input.focus();
  }
  
  async switchToAudio() {
    this.resetState();
    await this.loadChallenge('audio');
    this.elements.input.focus();
  }
  
  async solveProofOfWork(challenge) {
    if (!challenge) {
      return null;
    }
    
    const { prefix, difficulty, target } = challenge;
    let nonce = 0;
    
    while (nonce < 10000000) {
      const hash = await this.computeHash(`${prefix}${nonce}`);
      
      if (hash.startsWith(target)) {
        return { prefix, nonce, difficulty };
      }
      
      nonce++;
      
      if (nonce % 10000 === 0) {
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    
    throw new Error('Proof of work computation failed');
  }
  
  async computeHash(input) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  async submit() {
    if (this.state.isLoading) {
      return;
    }
    
    if (this.elements.honeypot.value) {
      this.showError('Validation failed');
      return;
    }
    
    const answer = this.elements.input.value.trim();
    
    if (this.state.challengeType !== 'image_selection' && !answer) {
      this.showError('Please enter an answer');
      this.elements.input.focus();
      return;
    }
    
    if (this.state.challengeType === 'image_selection' && this.state.selectedIndices.length === 0) {
      this.showError('Please select at least one image');
      return;
    }
    
    this.setLoading(true);
    
    try {
      let proofOfWorkResult = null;
      
      if (this.state.proofOfWork) {
        proofOfWorkResult = await this.solveProofOfWork(this.state.proofOfWork);
      }
      
      const body = {
        challengeId: this.state.challengeId,
        fingerprint: this.state.fingerprint,
        mouseMovements: this.state.mouseMovements.slice(0, 50),
        proofOfWork: proofOfWorkResult
      };
      
      if (this.state.challengeType === 'image_selection') {
        body.selectedIndices = this.state.selectedIndices;
      } else {
        body.answer = answer;
      }
      
      const response = await fetch(`${this.options.apiUrl}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (data.success) {
        this.close();
        this.options.onSuccess(data.verificationToken);
      } else {
        this.showError(data.message);
        
        if (data.needsNewChallenge) {
          await this.refresh();
        } else {
          this.elements.input.value = '';
          this.elements.input.focus();
        }
        
        this.options.onError(data.error);
      }
    } catch (error) {
      this.showError('Verification failed. Please try again.');
      this.options.onError(error);
    } finally {
      this.setLoading(false);
    }
  }
  
  setLoading(isLoading) {
    this.state.isLoading = isLoading;
    
    this.elements.loading.setAttribute('aria-hidden', isLoading ? 'false' : 'true');
    this.elements.submitBtn.disabled = isLoading;
    this.elements.refreshBtn.disabled = isLoading;
    this.elements.audioBtn.disabled = isLoading;
    
    if (isLoading) {
      this.elements.submitBtn.textContent = 'Verifying...';
    } else {
      this.elements.submitBtn.textContent = 'Verify';
    }
  }
  
  showError(message) {
    this.state.error = message;
    this.elements.error.textContent = message;
    this.elements.error.setAttribute('aria-hidden', 'false');
    
    setTimeout(() => {
      if (this.state.error === message) {
        this.elements.error.setAttribute('aria-hidden', 'true');
      }
    }, 5000);
  }
  
  destroy() {
    document.removeEventListener('keydown', this.boundHandleKeydown);
    this.elements.overlay.remove();
  }
}

function initCaptcha(triggerSelector, options = {}) {
  const triggers = document.querySelectorAll(triggerSelector);
  const modal = new SecureCaptchaModal(options);
  
  triggers.forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      modal.open();
    });
  });
  
  return modal;
}

function protectForm(formSelector, options = {}) {
  const form = document.querySelector(formSelector);
  
  if (!form) {
    return null;
  }
  
  let captchaToken = null;
  const modal = new SecureCaptchaModal({
    ...options,
    onSuccess: (token) => {
      captchaToken = token;
      
      let tokenInput = form.querySelector('input[name="captchaToken"]');
      
      if (!tokenInput) {
        tokenInput = document.createElement('input');
        tokenInput.type = 'hidden';
        tokenInput.name = 'captchaToken';
        form.appendChild(tokenInput);
      }
      
      tokenInput.value = token;
      form.submit();
    }
  });
  
  form.addEventListener('submit', (e) => {
    if (!captchaToken) {
      e.preventDefault();
      modal.open();
    }
  });
  
  return modal;
}

export { SecureCaptchaModal, initCaptcha, protectForm };

if (typeof window !== 'undefined') {
  window.SecureCaptchaModal = SecureCaptchaModal;
  window.initCaptcha = initCaptcha;
  window.protectForm = protectForm;
}
