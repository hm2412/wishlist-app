import { useSyncExternalStore } from "react";
import { useStore } from "./data/store.js";
import { isAccount } from "./domain/rules.js";
import Avatar from "./components/Avatar.jsx";
import SignIn from "./components/SignIn.jsx";
import Home from "./pages/Home.jsx";
import Editor from "./pages/Editor.jsx";
import Friend from "./pages/Friend.jsx";
import Profile from "./pages/Profile.jsx";

const onHash = (f) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};

// Routes: #/  |  #/list/:id  |  #/s/:token  |  #/profile
export default function App() {
  const hash = useSyncExternalStore(onHash, () => location.hash);
  const { db, me, email, ready, error } = useStore();
  const [, route, key] = hash.split("/");
  const lists = Object.values(db.lists);
  const sharedList = route === "s" ? lists.find((l) => l.token === key) : null;
  const guestName = sharedList?.members[me];
  const accountName = db.users[me]?.name || email;

  const logo = (extra) => (
    <a className="logo" href="#/" aria-label="wishlist home">w<span>i</span>shlist{extra}</a>
  );
  if (error || !ready)
    return (
      <>
        <header>{logo(" builder")}</header>
        <main className="loading">
          {error ? <p role="alert">{error}</p> : <>
            <p role="status">Load<span>i</span>ng...</p>
            <div className="progress"><div /></div>
          </>}
        </main>
      </>
    );

  let page = <Home db={db} me={me} />;
  if (route === "profile") {
    page = <Profile db={db} me={me} />;
  } else if (route === "list") {
    const list = lists.find((l) => l.id === key && l.ownerId === me);
    page = list ? (
      <Editor key={key} db={db} me={me} list={list} />
    ) : (
      <main>
        <a href="#/">Not found. Go home</a>
      </main>
    );
  } else if (route === "s") {
    const Page = sharedList?.ownerId === me ? Editor : Friend; // owners never get the friend view
    page = sharedList ? (
      <Page key={sharedList.id + me} db={db} me={me} list={sharedList} />
    ) : (
      <main>This link no longer works.</main>
    );
  }

  return (
    <>
      <header>
        {logo(!route && !isAccount(me) ? " builder" : "")}
        <div className="nav">
        {route === "list" && <span className="chip">▦ Wishlist studio</span>}
        {route === "s" && <span className="chip mint">🎁 Shared wishlist</span>}
        {isAccount(me) ? (
          <a className="profile" href="#/profile">
            <Avatar name={accountName} size={40} />
            {accountName}
          </a>
        ) : guestName ? (
          <p>Viewing as guest. Display name: {guestName}</p>
        ) : (
          !route && <SignIn />
        )}
        </div>
      </header>
      {page}
    </>
  );
}
