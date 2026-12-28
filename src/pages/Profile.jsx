import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import SignIn from '../components/SignIn.jsx';
import { run, signOut, deleteAccount, useStore } from '../data/store.js';
import { setName } from '../data/api.js';
import { isAccount } from '../domain/rules.js';

export default function Profile({ db, me }) {
  const current = db.users[me]?.name || '';
  const { email } = useStore();
  const [name, setValue] = useState(current);
  if (!isAccount(me)) {
    return <main><div className="panel"><h2>Profile</h2><p>You’re not signed in.</p><SignIn /></div></main>;
  }
  return (
    <main>
      <div className="panel big">
        <h2>Profile</h2>
        <p><Avatar name={current || me} size={80} /></p>
        <p>{email}</p>
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(setName, me, name); }}>
          <label className="field inline">Name
            <input required maxLength="30" value={name} onChange={(e) => setValue(e.target.value)} />
          </label>
          <button>Save</button>
        </form>
        <p><a href="#/">← My wishlists</a></p>
        <button onClick={signOut}>Log out</button>{' '}
        <button onClick={() => confirm('Delete your account and lists?') && deleteAccount()}>Delete account</button>
      </div>
    </main>
  );
}
