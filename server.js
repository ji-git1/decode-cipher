const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

const DATA_DIR = path.join(__dirname, 'data');
const CHANNEL_DB = path.join(DATA_DIR, 'channel.json');

app.use(cors());
app.use(express.json());

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CHANNEL_DB)) {
    fs.writeFileSync(CHANNEL_DB, JSON.stringify({ messages: [] }, null, 2));
  }
}

function readChannel() {
  ensureDataDir();
  const raw = fs.readFileSync(CHANNEL_DB, 'utf8');
  try {
    return JSON.parse(raw);
  } catch {
    return { messages: [] };
  }
}

function saveToChannel(ciphertext, iv) {
  const db = readChannel();
  const id = String(Date.now()) + '-' + Math.random().toString(36).slice(2, 9);
  db.messages.push({
    id,
    ciphertext,
    iv,
    createdAt: new Date().toISOString(),
  });
  fs.writeFileSync(CHANNEL_DB, JSON.stringify(db, null, 2));
  return id;
}

function getKeyBuffer(keyString) {
  return crypto.createHash('sha256').update(keyString, 'utf8').digest();
}

app.post('/api/encrypt', (req, res) => {
  try {
    const { message, key } = req.body || {};
    if (!message || !key) {
      return res.status(400).json({ success: false, error: 'Missing message or key' });
    }
    const keyBuf = getKeyBuffer(key);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', keyBuf, iv);
    let ciphertext = cipher.update(message, 'utf8', 'base64');
    ciphertext += cipher.final('base64');
    const ivBase64 = iv.toString('base64');

    saveToChannel(ciphertext, ivBase64);

    res.json({
      success: true,
      action: 'encrypt',
      original: message,
      ciphertext,
      iv: ivBase64,
    });
  } catch (err) {
    console.error('Encrypt error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/decrypt', (req, res) => {
  try {
    const { ciphertext, key, iv } = req.body || {};
    if (!ciphertext || !key || !iv) {
      return res.status(400).json({ success: false, error: 'Missing ciphertext, key, or iv' });
    }
    const keyBuf = getKeyBuffer(key);
    const ivBuf = Buffer.from(iv, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-cbc', keyBuf, ivBuf);
    let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    res.json({
      success: true,
      action: 'decrypt',
      ciphertext,
      decrypted,
      failed: false,
    });
  } catch (err) {
    res.json({
      success: false,
      action: 'decrypt',
      ciphertext: req.body?.ciphertext,
      decrypted: null,
      failed: true,
    });
  }
});

app.get('/api/intercepted', (req, res) => {
  try {
    const db = readChannel();
    const messages = (db.messages || []).map(({ id, ciphertext, iv, createdAt }) => ({
      id,
      ciphertext,
      iv,
      createdAt,
    }));
    res.json({ success: true, messages });
  } catch (err) {
    console.error('Intercepted error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

ensureDataDir();
app.listen(PORT, () => {
  console.log(`Cipher API + channel DB running at http://localhost:${PORT}`);
});
