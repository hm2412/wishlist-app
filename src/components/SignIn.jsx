import { useState } from 'react';
import { requestEmailCode, verifyCode, signInGoogle } from '../data/store.js';
import { cleanCode, isCompleteCode } from '../data/otp.js';

export default function SignIn({ title, hint }) {
  const [email, setEmail] = useState('');
  const [type, setType] = useState(null); // set once a code has been sent
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e?.preventDefault();
    setBusy(true); setError('');
    const result = await requestEmailCode(email);
    setBusy(false);
    if (result.error) return setError(result.error);
    setType(result.type); setCode('');
  };
  const verify = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const message = await verifyCode(email, code, type);
    setBusy(false);
    if (message) setError(message);
  };
  const changeEmail = () => { setType(null); setCode(''); setError(''); };

  return (
    <div className={type ? 'verify' : title ? 'share' : undefined}>
      {type ? <h1>Check your email</h1> : title && <div><h2>{title}</h2>{hint && <p>{hint}</p>}</div>}
      <div className="signin">
        {!type ? <>
          <form onSubmit={send}>
            <input type="email" required aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="solid" disabled={busy}>Sign in</button>
          </form>
          <button className="google" onClick={signInGoogle}>Continue with Google</button>
        </> : (
          <form onSubmit={verify}>
            <p id="code-help">We emailed a sign-in code to <strong>{email}</strong>. Enter the 6-digit code below, or open the link in that email in this browser.</p>
            <input className="code" inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" aria-describedby="code-help"
              placeholder="000000" value={code} onChange={(e) => setCode(cleanCode(e.target.value))} />
            <button disabled={busy || !isCompleteCode(code)}>Verify</button>
            <button type="button" disabled={busy} onClick={send}>Resend code</button>
            <button type="button" onClick={changeEmail}>Use a different email</button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
