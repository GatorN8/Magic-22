const fs = require('fs');
const path = require('path');

function copyFile(source, destination) {
  if (!fs.existsSync(source)) {
    throw new Error(`Missing required file: ${source}`);
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

fs.mkdirSync('pages/api', { recursive: true });
fs.mkdirSync('styles', { recursive: true });

copyFile('index.js', 'pages/index.js');
copyFile('_app.js', 'pages/_app.js');
copyFile('product-info.js', 'pages/api/product-info.js');
copyFile('globals.css', 'styles/globals.css');

console.log('Magic HQ prepare complete: created pages/, pages/api/, and styles/ for Next.js.');
