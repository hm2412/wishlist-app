import { useSyncExternalStore } from 'react';
import { useStore, signOut } from './data/store.js';
import { isAccount } from './domain/rules.js';
import SignIn from './components/SignIn.jsx';
import Home from './pages/Home.jsx';
import Editor from './pages/Editor.jsx';
import Friend from './pages/Friend.jsx';

const onHash = (f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };

// Routes: #/  |  #/list/:id  |  #/s/:token
export default function App() {
  const hash = useSyncExternalStore(onHash, () => location.hash);
  const { db, me } = useStore();
  const [, route, key] = hash.split('/');
  const lists = Object.values(db.lists);

  let page = <Home db={db} me={me} />;
  if (route === 'list') {
    const list = lists.find((l) => l.id === key && l.ownerId === me);
    page = list ? <Editor key={key} db={db} me={me} list={list} /> : <main><a href="#/">Not found. Go home</a></main>;
  } else if (route === 's') {
    const list = lists.find((l) => l.token === key);
    const Page = list?.ownerId === me ? Editor : Friend; // owners never get the friend view
    page = list ? <Page key={list.id + me} db={db} me={me} list={list} /> : <main>This link no longer works.</main>;
  }

  return <>
    <header>
      <a className="logo" href="#/" aria-label="wishlist home">w<span>i</span>shlist</a>
      {isAccount(me) ? <button onClick={signOut}>Log out</button> : !route && <SignIn />}
    </header>
    {page}
  </>;
}
