import { useState } from 'react';
import ItemList from '../components/ItemList.jsx';
import OwnItemActions from '../components/OwnItemActions.jsx';
import Activity from '../components/Activity.jsx';
import SignIn from '../components/SignIn.jsx';
import { run } from '../data/store.js';
import * as act from '../domain/actions.js';
import { friendItems, isAccount, todayString } from '../domain/rules.js';

export default function Friend({ db, me, list }) {
  const [name, setName] = useState('');
  const today = todayString();
  const joined = list.members[me];
  const owner = db.users[list.ownerId]?.name;
  const heading = <div><p>{owner}’s wishlist</p><h1>{list.title}</h1><p>{list.caption}</p></div>;

  if (!joined) {
    return (
      <main className="narrow">{heading}
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(act.join, me, list.id, name); }}>
          <input required maxLength="30" aria-label="Display name" placeholder="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          <button>{isAccount(me) ? 'View list' : 'Continue as guest'}</button>
        </form>
        {!isAccount(me) && <SignIn title="Or sign in" />}
      </main>
    );
  }

  return (
    <main>
      <ItemList heading={heading} items={friendItems(db, list)}
        onAdd={(f) => run(act.saveItem, me, list.id, null, f)}
        actions={(item) => <>
          {item.addedBy === me && !item.removed && <OwnItemActions item={item} me={me} />}
          <Activity item={item} me={me}
            onClaim={() => run(act.claim, me, item.id, today)}
            onUnclaim={() => run(act.unclaim, me, item.id, today)}
            onComment={(id, text) => run(act.saveComment, me, item.id, id, text)}
            onDelete={(id) => run(act.removeComment, me, id)} />
        </>} />
      <p>You are {joined}. {list.unlockDate && `${owner} can see activity from ${list.unlockDate}.`}</p>
      {!isAccount(me) && <SignIn title="Create an account to edit later" />}
    </main>
  );
}
