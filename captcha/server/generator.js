import { createCanvas } from 'canvas';
import { generateId, hashAnswer } from './crypto.js';

const FONTS = ['Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Courier New'];
const COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2'];

const IMAGE_CATEGORIES = {
  cars: { label: 'cars', images: generatePlaceholderImages('car', 9) },
  trees: { label: 'trees', images: generatePlaceholderImages('tree', 9) },
  houses: { label: 'houses', images: generatePlaceholderImages('house', 9) },
  animals: { label: 'animals', images: generatePlaceholderImages('animal', 9) }
};

function generatePlaceholderImages(category, count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `${category}_${i}`,
    category,
    isTarget: i < 4
  }));
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max) {
  return Math.random() * (max - min) + min;
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray(arr) {
  const shuffled = [...arr];
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  return shuffled;
}

function generateRandomString(length) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length }, () => randomChoice(chars.split(''))).join('');
}

function applyWaveDistortion(ctx, width, height, amplitude, frequency) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const tempCanvas = createCanvas(width, height);
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.putImageData(imageData, 0, 0);
  
  ctx.clearRect(0, 0, width, height);
  
  for (let y = 0; y < height; y++) {
    const offset = Math.sin(y * frequency) * amplitude;
    ctx.drawImage(tempCanvas, 0, y, width, 1, offset, y, width, 1);
  }
}

function drawNoiseLines(ctx, width, height, count, difficulty) {
  for (let i = 0; i < count * difficulty; i++) {
    ctx.beginPath();
    ctx.strokeStyle = `rgba(${randomInt(0, 255)}, ${randomInt(0, 255)}, ${randomInt(0, 255)}, ${randomFloat(0.3, 0.7)})`;
    ctx.lineWidth = randomFloat(1, 2);
    
    const startX = randomInt(0, width);
    const startY = randomInt(0, height);
    const endX = randomInt(0, width);
    const endY = randomInt(0, height);
    
    ctx.moveTo(startX, startY);
    
    if (Math.random() > 0.5) {
      const cpX = randomInt(0, width);
      const cpY = randomInt(0, height);
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
    } else {
      ctx.lineTo(endX, endY);
    }
    
    ctx.stroke();
  }
}

function drawNoiseDots(ctx, width, height, count, difficulty) {
  for (let i = 0; i < count * difficulty; i++) {
    ctx.beginPath();
    ctx.fillStyle = `rgba(${randomInt(0, 255)}, ${randomInt(0, 255)}, ${randomInt(0, 255)}, ${randomFloat(0.3, 0.8)})`;
    ctx.arc(randomInt(0, width), randomInt(0, height), randomFloat(1, 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function createGradientBackground(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, `hsl(${randomInt(0, 360)}, 20%, 95%)`);
  gradient.addColorStop(1, `hsl(${randomInt(0, 360)}, 20%, 90%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function generateTextChallenge(difficulty = 3) {
  const width = 280;
  const height = 80;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  createGradientBackground(ctx, width, height);
  
  const text = generateRandomString(6);
  const charWidth = width / (text.length + 1);
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const x = charWidth * (i + 0.5);
    const y = height / 2;
    
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(randomFloat(-0.4, 0.4) * difficulty / 3);
    
    const fontSize = randomInt(28, 38) + (difficulty * 2);
    const font = randomChoice(FONTS);
    ctx.font = `bold ${fontSize}px ${font}`;
    
    const gradient = ctx.createLinearGradient(-20, -20, 20, 20);
    gradient.addColorStop(0, randomChoice(COLORS));
    gradient.addColorStop(1, randomChoice(COLORS));
    ctx.fillStyle = gradient;
    
    ctx.fillText(char, -fontSize / 4, fontSize / 3);
    ctx.restore();
  }
  
  drawNoiseLines(ctx, width, height, 5, difficulty);
  drawNoiseDots(ctx, width, height, 30, difficulty);
  
  if (difficulty >= 3) {
    applyWaveDistortion(ctx, width, height, 3, 0.05);
  }
  
  const id = generateId();
  
  return {
    id,
    type: 'text',
    answerHash: hashAnswer(text),
    imageData: canvas.toBuffer('image/png'),
    difficulty,
    createdAt: Date.now()
  };
}

export function generateMathChallenge(difficulty = 3) {
  const width = 280;
  const height = 80;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  createGradientBackground(ctx, width, height);
  
  const operations = ['+', '-', '×'];
  const operation = randomChoice(operations);
  let num1, num2, answer;
  
  switch (operation) {
    case '+':
      num1 = randomInt(1, 50);
      num2 = randomInt(1, 50);
      answer = num1 + num2;
      break;
    case '-':
      num1 = randomInt(20, 100);
      num2 = randomInt(1, num1);
      answer = num1 - num2;
      break;
    case '×':
      num1 = randomInt(2, 12);
      num2 = randomInt(2, 9);
      answer = num1 * num2;
      break;
  }
  
  const expression = `${num1} ${operation} ${num2} = ?`;
  
  const fontSize = 32;
  ctx.font = `bold ${fontSize}px Arial`;
  const textWidth = ctx.measureText(expression).width;
  const startX = (width - textWidth) / 2;
  const y = height / 2 + fontSize / 3;
  
  for (let i = 0; i < expression.length; i++) {
    const char = expression[i];
    const charX = startX + ctx.measureText(expression.substring(0, i)).width;
    
    ctx.save();
    ctx.translate(charX, y);
    ctx.rotate(randomFloat(-0.15, 0.15) * difficulty / 3);
    
    const gradient = ctx.createLinearGradient(-10, -10, 10, 10);
    gradient.addColorStop(0, randomChoice(COLORS));
    gradient.addColorStop(1, randomChoice(COLORS));
    ctx.fillStyle = gradient;
    
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }
  
  drawNoiseLines(ctx, width, height, 4, difficulty);
  drawNoiseDots(ctx, width, height, 25, difficulty);
  
  if (difficulty >= 3) {
    applyWaveDistortion(ctx, width, height, 2, 0.04);
  }
  
  const id = generateId();
  
  return {
    id,
    type: 'math',
    answerHash: hashAnswer(answer.toString()),
    imageData: canvas.toBuffer('image/png'),
    difficulty,
    createdAt: Date.now()
  };
}

export function generateImageSelectionChallenge(difficulty = 3) {
  const categories = Object.keys(IMAGE_CATEGORIES);
  const targetCategory = randomChoice(categories);
  const categoryData = IMAGE_CATEGORIES[targetCategory];
  
  const targetImages = categoryData.images.filter(img => img.isTarget);
  const otherCategories = categories.filter(c => c !== targetCategory);
  const distractorImages = otherCategories.flatMap(c => 
    IMAGE_CATEGORIES[c].images.filter(img => !img.isTarget).slice(0, 2)
  );
  
  const selectedTargets = shuffleArray(targetImages).slice(0, randomInt(2, 4));
  const selectedDistractors = shuffleArray(distractorImages).slice(0, 9 - selectedTargets.length);
  
  const allImages = shuffleArray([...selectedTargets, ...selectedDistractors]);
  
  const gridImages = allImages.map((img, index) => {
    const canvas = createCanvas(100, 100);
    const ctx = canvas.getContext('2d');
    
    const hue = img.isTarget ? randomInt(180, 220) : randomInt(0, 60);
    ctx.fillStyle = `hsl(${hue}, 60%, 70%)`;
    ctx.fillRect(0, 0, 100, 100);
    
    ctx.fillStyle = `hsl(${hue}, 60%, 50%)`;
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(img.category.toUpperCase(), 50, 55);
    
    drawNoiseDots(ctx, 100, 100, 10, difficulty);
    
    return {
      index,
      imageData: canvas.toBuffer('image/png'),
      isTarget: img.isTarget
    };
  });
  
  const correctIndices = gridImages
    .filter(img => img.isTarget)
    .map(img => img.index)
    .sort((a, b) => a - b)
    .join(',');
  
  const id = generateId();
  
  return {
    id,
    type: 'image_selection',
    category: categoryData.label,
    answerHash: hashAnswer(correctIndices),
    gridImages: gridImages.map(img => ({
      index: img.index,
      imageData: img.imageData
    })),
    difficulty,
    createdAt: Date.now()
  };
}

export function generateAudioChallenge(difficulty = 3) {
  const digits = Array.from({ length: 5 }, () => randomInt(0, 9));
  const answer = digits.join('');
  
  const id = generateId();
  
  return {
    id,
    type: 'audio',
    answerHash: hashAnswer(answer),
    digits,
    difficulty,
    createdAt: Date.now()
  };
}

export function generateChallenge(type = 'text', difficulty = 3) {
  const normalizedDifficulty = Math.max(1, Math.min(5, difficulty));
  
  switch (type) {
    case 'math':
      return generateMathChallenge(normalizedDifficulty);
    case 'image_selection':
      return generateImageSelectionChallenge(normalizedDifficulty);
    case 'audio':
      return generateAudioChallenge(normalizedDifficulty);
    case 'text':
    default:
      return generateTextChallenge(normalizedDifficulty);
  }
}
