import Avatar from './Avatar.jsx';

// Who is buying an item, plus the "I'm buying this" and "Undo" buttons.
export default function Buying({ item, me, onClaim, onUnclaim }) {
  const mine = item.claims.find((c) => c.userId === me);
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
        : <button onClick={onClaim} disabled={item.removed}>I’m buying this</button>}
    </>
  );
}
