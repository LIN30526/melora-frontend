const fs = require('fs');

function fixEncoding(filePath) {
  try {
    const buffer = fs.readFileSync(filePath);
    let str = "";
    // Detect UTF-16LE
    if (buffer.length >= 2 && buffer[0] === 0xFF && buffer[1] === 0xFE) {
      str = buffer.toString('utf16le');
    } else {
      str = buffer.toString('utf8');
    }
    
    // Remove BOM if present
    if (str.charCodeAt(0) === 0xFEFF) {
      str = str.slice(1);
    }
    
    fs.writeFileSync(filePath, str, 'utf8');
    console.log(`Fixed encoding for ${filePath}`);
  } catch (e) {
    console.error(`Error fixing ${filePath}:`, e);
  }
}

fixEncoding('./src/views/Immersive.vue');
fixEncoding('./src/components/FilterTray.vue');
