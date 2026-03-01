'use client';

import { useState, useEffect } from 'react';
import '../styles/cipher.css';

const API = 'http://localhost:3001/api';

type InterceptedMessage = { id: string; ciphertext: string; iv: string; createdAt: string };

export default function CipherFlow() {
  const [encMessage, setEncMessage] = useState('');
  const [encKey, setEncKey] = useState('');
  const [decCiphertext, setDecCiphertext] = useState('');
  const [decIv, setDecIv] = useState('');
  const [decKey, setDecKey] = useState('');
  const [result, setResult] = useState<{
    action?: 'encrypt' | 'decrypt';
    original?: string;
    ciphertext?: string;
    iv?: string;
    decrypted?: string;
    failed?: boolean;
  } | null>(null);
  const [loading, setLoading] = useState('');
  const [interceptedList, setInterceptedList] = useState<InterceptedMessage[]>([]);
  const [attackerGuessKey, setAttackerGuessKey] = useState('');
  const [attackerResult, setAttackerResult] = useState<{ failed?: boolean; decrypted?: string } | null>(null);
  const [loadingIntercepted, setLoadingIntercepted] = useState(false);

  useEffect(() => {
    loadIntercepted();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadIntercepted = async () => {
    setLoadingIntercepted(true);
    try {
      const res = await fetch(`${API}/intercepted`);
      const data = await res.json();
      if (data.success && Array.isArray(data.messages)) {
        setInterceptedList(data.messages);
      } else {
        setInterceptedList([]);
      }
    } catch {
      setInterceptedList([]);
    }
    setLoadingIntercepted(false);
  };

  const encrypt = async () => {
    if (!encMessage.trim() || !encKey.trim()) {
      alert('Enter message and key');
      return;
    }
    setLoading('encrypt');
    try {
      const res = await fetch(`${API}/encrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: encMessage, key: encKey }),
      });
      const data = await res.json();
      if (data.success) {
        setResult(data);
        setDecCiphertext(data.ciphertext);
        setDecIv(data.iv);
        setDecKey(encKey);
        loadIntercepted();
      } else alert(data.error);
    } catch (e) {
      alert('Request failed');
    }
    setLoading('');
  };

  const decrypt = async () => {
    if (!decCiphertext.trim() || !decKey.trim() || !decIv.trim()) {
      alert('Fill ciphertext, IV, and key');
      return;
    }
    setLoading('decrypt');
    try {
      const res = await fetch(`${API}/decrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext: decCiphertext, key: decKey, iv: decIv }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      alert('Request failed');
    }
    setLoading('');
  };

  const selectIntercepted = (msg: InterceptedMessage) => {
    setDecCiphertext(msg.ciphertext);
    setDecIv(msg.iv);
    setAttackerResult(null);
  };

  const tryDecryptAsAttacker = async () => {
    if (!decCiphertext.trim() || !decIv.trim() || !attackerGuessKey.trim()) {
      alert('Select an intercepted message and enter a guessed key.');
      return;
    }
    setLoading('attacker');
    setAttackerResult(null);
    try {
      const res = await fetch(`${API}/decrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ciphertext: decCiphertext, key: attackerGuessKey, iv: decIv }),
      });
      const data = await res.json();
      setAttackerResult({ failed: data.failed, decrypted: data.decrypted ?? undefined });
    } catch {
      setAttackerResult({ failed: true });
    }
    setLoading('');
  };

  const copy = (text: string) => navigator.clipboard.writeText(text);

  return (
    <div className="cipher-container">
      <header className="cipher-header">
        <h1>De<span>Code</span></h1>
        <span className="badge">ITEC 100</span>
      </header>

      <main className="cipher-main">
        <div className="steps-banner">
          {['Create Message', 'Set Secret Key', 'Encrypt Message', 'Transmit Ciphertext', 'Decrypt Message', 'Original Recovered'].map((label, i) => (
            <div key={i} className="step">
              <div className="step-num">{i + 1}</div>
              <div className="step-label">{label}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title">Encrypt Message</div>
          <div>
            <label>Your Message (Plaintext)</label>
            <textarea
              value={encMessage}
              onChange={(e) => setEncMessage(e.target.value)}
              placeholder="Type your secret message here..."
            />
          </div>
          <div>
            <label>Secret Key</label>
            <input
              type="text"
              value={encKey}
              onChange={(e) => setEncKey(e.target.value)}
              placeholder="Enter a secret key (e.g. MyKey2026!)"
            />
          </div>
          <div className="btn-row">
            <button className="btn-encrypt" onClick={encrypt} disabled={loading === 'encrypt'}>
              <span>🔒</span> {loading === 'encrypt' ? 'Encrypting...' : 'Encrypt'}
            </button>
            <button className="btn-clear" onClick={() => { setEncMessage(''); setEncKey(''); }}>Clear</button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Decrypt Message</div>
          <div>
            <label>Ciphertext (paste encrypted text)</label>
            <textarea
              value={decCiphertext}
              onChange={(e) => setDecCiphertext(e.target.value)}
              placeholder="Paste the encrypted ciphertext here..."
            />
          </div>
          <div>
            <label>Initialization Vector (IV)</label>
            <input
              type="text"
              value={decIv}
              onChange={(e) => setDecIv(e.target.value)}
              placeholder="Paste the IV here..."
            />
          </div>
          <div>
            <label>Secret Key</label>
            <input
              type="text"
              value={decKey}
              onChange={(e) => setDecKey(e.target.value)}
              placeholder="Enter the same secret key..."
            />
          </div>
          <div className="btn-row">
            <button className="btn-decrypt" onClick={decrypt} disabled={loading === 'decrypt'}>
              <span>🔓</span> {loading === 'decrypt' ? 'Decrypting...' : 'Decrypt'}
            </button>
            <button className="btn-clear" onClick={() => { setDecCiphertext(''); setDecIv(''); setDecKey(''); }}>Clear</button>
          </div>
        </div>

        <div className="card card-attacker">
          <div className="card-title attacker-title">
            <span className="attacker-icon">⚠️</span> Attacker — Interception (Database / Insecure Channel)
          </div>
          <p className="attacker-desc">
            Messages sent by the sender are stored in the channel database. The attacker can read ciphertext and IV from the DB but never the secret key or plaintext.
          </p>
          {loadingIntercepted && <p className="attacker-desc">Loading intercepted messages…</p>}
          {interceptedList.length > 0 && (
            <div className="intercepted-list">
              <label>Intercepted messages ({interceptedList.length})</label>
              <ul>
                {interceptedList.map((msg) => (
                  <li key={msg.id}>
                    <button
                      type="button"
                      className="intercepted-item"
                      onClick={() => selectIntercepted(msg)}
                    >
                      <span className="intercepted-id">{msg.id}</span>
                      <span className="intercepted-preview">{msg.ciphertext.slice(0, 40)}…</span>
                      <span className="intercepted-time">{new Date(msg.createdAt).toLocaleString()}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <label>Selected ciphertext (from DB)</label>
            <textarea readOnly value={decCiphertext} className="readonly-field" placeholder="Select a message above or paste here" />
          </div>
          <div>
            <label>IV (from DB)</label>
            <input readOnly type="text" value={decIv} className="readonly-field" placeholder="IV from intercepted message" />
          </div>
          <div>
            <label>Guess the secret key (attacker doesn&apos;t have it)</label>
            <input
              type="text"
              value={attackerGuessKey}
              onChange={(e) => setAttackerGuessKey(e.target.value)}
              placeholder="Try a wrong key..."
            />
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn-attacker"
              onClick={tryDecryptAsAttacker}
              disabled={loading === 'attacker' || !decCiphertext || !decIv}
            >
              {loading === 'attacker' ? 'Trying...' : 'Try to decrypt'}
            </button>
            <button type="button" className="btn-clear" onClick={() => { setAttackerGuessKey(''); setAttackerResult(null); }}>Clear</button>
          </div>
          {attackerResult && (
            <div className={`attacker-outcome ${attackerResult.failed ? 'attacker-fail' : 'attacker-success'}`}>
              {attackerResult.failed ? (
                <>❌ Cannot read message without the secret key. Decryption failed.</>
              ) : (
                <>✅ If you had the key, you would see: {attackerResult.decrypted}</>
              )}
            </div>
          )}
        </div>

        {result && (
          <div className="result-panel visible">
            <div className="card-title">Process Flow Result</div>
            <div className="flow-track">
              {result.action === 'encrypt' && (
                <>
                  <div className="flow-step">
                    <div className="flow-step-label">Original Message</div>
                    <div className="flow-step-value cyan">{result.original}</div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-step-label">Encrypted (Ciphertext)</div>
                    <div className="flow-step-value pink">{result.ciphertext}</div>
                    <button className="copy-btn" onClick={() => result.ciphertext && copy(result.ciphertext)}>Copy</button>
                  </div>
                  <div className="flow-step">
                    <div className="flow-step-label">Initialization Vector (IV)</div>
                    <div className="flow-step-value yellow">{result.iv}</div>
                    <button className="copy-btn" onClick={() => result.iv && copy(result.iv)}>Copy</button>
                  </div>
                </>
              )}
              {result.action === 'decrypt' && (
                <>
                  <div className="flow-step">
                    <div className="flow-step-label">Ciphertext Received</div>
                    <div className="flow-step-value pink">{result.ciphertext}</div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-step-label">Applied Secret Key</div>
                    <div className="flow-step-value yellow">🔑 Key used to decrypt</div>
                  </div>
                  <div className="flow-step">
                    <div className="flow-step-label">Recovered Message</div>
                    <div className={`flow-step-value ${result.failed ? 'red' : 'green'}`}>
                      {result.failed ? '❌ Decryption failed — wrong key or IV!' : result.decrypted}
                    </div>
                  </div>
                </>
              )}
           
            </div>
          </div>
        )}


      </main>
    </div>
  );
}
