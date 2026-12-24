import Avatar from './Avatar.jsx';
import { isAccount } from '../domain/rules.js';

// Who is buying an item, plus the "I'm buying this" and "Undo" buttons.
export default function Buying({ item, me, onClaim, onUnclaim }) {
  const mine = item.claims.find((c) => c.userId === me);
  const full = !!item.limit && item.claims.length >= +item.limit;
  const claim = () => {
    if (!isAccount(me) && item.limit && !confirm('As a guest you may lose the ability to undo this. Continue?')) return;
    onClaim();
  };
  return (
    <>
      {item.claims.length > 0 && (
        <div className="buying">
          {item.claims.map((c) => <span key={c.userId} className="buyer"><Avatar name={c.name} /><span className="badge">Buying</span></span>)}
        </div>
      )}
      {mine && item.updatedAt > mine.at && <p>Updated since you claimed</p>}
      {mine
        ? <button onClick={onUnclaim}>Undo</button>
        : <button onClick={claim} disabled={full || item.removed} title={full ? 'Already claimed' : undefined}>I’m buying this</button>}
    </>
  );
}
