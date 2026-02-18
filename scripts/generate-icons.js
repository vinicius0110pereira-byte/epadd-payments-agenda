/**
 * EPAD - Icon Generator Script
 *
 * Este script gera ícones placeholder para PWA e Tauri.
 * Para produção, substitua por ícones profissionalmente desenhados.
 *
 * Requisitos: npm install canvas
 * Uso: node scripts/generate-icons.js
 */

const fs = require('fs');
const path = require('path');

// Tenta usar canvas, se disponível
let createCanvas;
try {
  createCanvas = require('canvas').createCanvas;
} catch (e) {
  console.log('Canvas não disponível. Criando arquivos placeholder...');
  createCanvas = null;
}

const sizes = {
  pwa: [192, 512],
  tauri: [32, 128, 256],
};

const outputDirs = {
  pwa: path.join(__dirname, '..', 'apps', 'web', 'public'),
  tauri: path.join(__dirname, '..', 'apps', 'desktop', 'src-tauri', 'icons'),
};

function generateIcon(size) {
  if (!createCanvas) {
    // Retorna um PNG 1x1 transparente placeholder
    return Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
  }

  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#1e40af');
  gradient.addColorStop(1, '#3b82f6');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Rounded corners (simulate)
  ctx.fillStyle = 'white';
  ctx.font = `bold ${size * 0.35}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EP', size / 2, size / 2 - size * 0.1);

  ctx.font = `${size * 0.12}px Arial`;
  ctx.fillText('PAGAMENTOS', size / 2, size / 2 + size * 0.2);

  return canvas.toBuffer('image/png');
}

// Ensure directories exist
Object.values(outputDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Generate PWA icons
console.log('Generating PWA icons...');
sizes.pwa.forEach(size => {
  const buffer = generateIcon(size);
  const filename = `pwa-${size}x${size}.png`;
  fs.writeFileSync(path.join(outputDirs.pwa, filename), buffer);
  console.log(`  Created: ${filename}`);
});

// Generate Tauri icons
console.log('Generating Tauri icons...');
sizes.tauri.forEach(size => {
  const buffer = generateIcon(size);
  const filename = size === 32 ? '32x32.png' :
                   size === 128 ? '128x128.png' : '128x128@2x.png';
  fs.writeFileSync(path.join(outputDirs.tauri, filename), buffer);
  console.log(`  Created: ${filename}`);
});

// Copy 128x128 for icon.icns and icon.ico placeholders
const icon128 = generateIcon(128);
fs.writeFileSync(path.join(outputDirs.tauri, 'icon.icns'), icon128);
fs.writeFileSync(path.join(outputDirs.tauri, 'icon.ico'), icon128);
console.log('  Created: icon.icns (placeholder)');
console.log('  Created: icon.ico (placeholder)');

console.log('\\nDone! For production, replace these with professionally designed icons.');
console.log('\\nAlternatively, open apps/web/public/generate-icons.html in a browser');
console.log('and download the icons manually.');
