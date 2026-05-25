// scripts/copy-templates.js
const fs = require('fs');
const path = require('path');

// Crear directorios
const techDir = path.join(__dirname, '../dist/templates/tech');
const userDir = path.join(__dirname, '../dist/templates/user');

fs.mkdirSync(techDir, { recursive: true });
fs.mkdirSync(userDir, { recursive: true });

// Copiar archivos
fs.copyFileSync(
    path.join(__dirname, '../src/templates/tech/index.html'),
    path.join(techDir, 'index.html')
);

fs.copyFileSync(
    path.join(__dirname, '../src/templates/user/index.html'),
    path.join(userDir, 'index.html')
);

console.log('✅ Plantillas copiadas a dist/templates/');