#!/usr/bin/env node
// Génère le hash (à mettre dans `hash:`) et la version base64 (pour dec('...')) d'un flag.
// Usage : node tools/flag.js "BREACH{mon_flag}"
const crypto = require('crypto');
const flag = process.argv[2];
if (!flag) { console.error('Usage: node tools/flag.js "BREACH{mon_flag}"'); process.exit(1); }
console.log('sha256 :', crypto.createHash('sha256').update(flag).digest('hex'));
console.log('base64 :', Buffer.from(flag).toString('base64'));
