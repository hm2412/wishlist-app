import { isAccount } from '../domain/rules.js';

// Claims and comments. Read-only when no handlers are passed (owner after unlock).
export default function Activity({ item, me, onClaim, onUnclaim, onComment, onDelete }) {
  const mine = item.claims.some((c) => c.userId === me);
  const full = item.limit && item.claims.length >= +item.limit;
  const ask = (id, text = '') => { const next = prompt('Comment', text); if (next) onComment(id, next); };
  const claim = () => {
    if (!isAccount(me) && item.limit && !confirm('As a guest you may lose the ability to undo this. Claim?')) return;
    onClaim();
  };

  return (
    <div>
      {item.claims.length > 0 && <p>Buying: {item.claims.map((c) => c.name).join(', ')}</p>}
      {item.limit && <p>{Math.max(item.limit - item.claims.length, 0)} of {item.limit} left</p>}
      {mine && item.claims.some((c) => c.userId === me && item.updatedAt > c.at) && <p>Updated since you claimed</p>}
      {onClaim && (mine
        ? <button onClick={onUnclaim}>Undo claim</button>
        : <button onClick={claim} disabled={full || item.removed}>I’m buying this</button>)}
      <ul>
        {item.comments.map((c) => (
          <li key={c.id}>{c.name}: {c.text}
            {onComment && c.userId === me && <>
              <button onClick={() => ask(c.id, c.text)}>Edit comment</button>
              <button onClick={() => onDelete(c.id)}>Delete comment</button>
            </>}
          </li>
        ))}
      </ul>
      {onComment && <button onClick={() => ask(null)}>Comment</button>}
    </div>
  );
}
