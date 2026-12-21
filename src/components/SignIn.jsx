import { useState } from 'react';
import { signIn } from '../data/store.js';

export default function SignIn({ title }) {
  const [email, setEmail] = useState('');
  return (
    <div className={title ? 'box' : undefined}>
      {title && <h2>{title}</h2>}
      <div className="signin">
        <form onSubmit={(e) => { e.preventDefault(); signIn(email); }}>
          <input type="email" required aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button>Sign in</button>
        </form>
        <button className="google" onClick={() => signIn('google.user@example.com')}>Continue with Google</button>
      </div>
    </div>
  );
}
