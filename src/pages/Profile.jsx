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
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    if (!confirm('Delete your account and lists?')) return;
    setDeleting(true);
    try { await deleteAccount(); } finally { setDeleting(false); }
  };
  if (!isAccount(me)) {
    return <main className="narrow"><div className="panel"><h2>Profile</h2><p>You’re not signed in.</p><SignIn /></div></main>;
  }
  return (
    <main className="narrow">
      <p><a className="backlink" href="#/">← My wishlists</a></p>
      <div className="panel">
        <h1>Profile</h1>
        <div className="identity tinted"><Avatar name={current || me} size={64} /><p><small>Email address</small><br />{email}</p></div>
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(setName, me, name); }}>
          <label className="field inline">Name
            <input required maxLength="30" value={name} onChange={(e) => setValue(e.target.value)} />
          </label>
          <button className="solid">Save</button>
        </form>
        <div className="account"><button onClick={signOut}>Log out</button>
        <button className="danger" disabled={deleting} onClick={remove}>Delete account</button></div>
      </div>
      {deleting && <div className="backdrop"><div className="dialog" role="alertdialog" aria-label="Deleting your account"><div className="spinner" /><h2>Deleting your account…</h2><p>Please wait while we delete your account.</p></div></div>}
    </main>
  );
}
