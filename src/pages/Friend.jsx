import { useState } from 'react';
import ItemList from '../components/ItemList.jsx';
import OwnItemActions from '../components/OwnItemActions.jsx';
import Buying from '../components/Buying.jsx';
import Comments from '../components/Comments.jsx';
import SignIn from '../components/SignIn.jsx';
import { run } from '../data/store.js';
import * as act from '../data/api.js';
import { friendItems, isAccount } from '../domain/rules.js';

export default function Friend({ db, me, list }) {
  const [name, setName] = useState('');
  const joined = list.members[me];
  const owner = db.users[list.ownerId]?.name;
  const detailHeading = <div><p className="eyebrow">Friend view</p><h1>{owner}’s wishlist</h1></div>;
  const heading = <div><p className="eyebrow">{owner}’s wishlist</p><h1>{list.title}</h1><p>{list.caption}</p></div>;

  if (!joined) {
    return (
      <main className="narrow"><div className="panel">{heading}
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(act.join, me, list.id, name); }}>
          <input required maxLength="30" aria-label="Display name" placeholder="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          <button>{isAccount(me) ? 'View list' : 'Continue as guest'}</button>
        </form>
        {!isAccount(me) && <SignIn title="Or sign in" />}
        </div>
      </main>
    );
  }

  return (
    <main>
      <ItemList friendView heading={heading} detailHeading={detailHeading} backLabel="Back to wishlist" items={friendItems(db, list)}
        onAdd={(f) => run(act.saveItem, me, list.id, null, f)}
        actions={(item) => <>
          {!item.addedByFriend && <Buying item={item} me={me}
            onClaim={() => run(act.claim, me, item.id)}
            onUnclaim={() => run(act.unclaim, me, item.id)} />}
          {item.addedBy === me && !item.removed && <OwnItemActions item={item} me={me} />}
        </>}
        aside={(item) => <Comments item={item} me={me}
          onComment={(id, text) => run(act.saveComment, me, item.id, id, text)}
          onDelete={(id) => run(act.removeComment, me, id)} />} />
      <p className="extra">You are {joined}.</p>
      {!isAccount(me) && <SignIn title="Create an account to edit later" />}
    </main>
  );
}