import { useState } from 'react';
import Avatar from './Avatar.jsx';

function ago(at) {
  if (!at) return '';
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h > 1 ? 's' : ''} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

export default function Comments({ item, me, onComment, onDelete }) {
  const [text, setText] = useState('');
  const newest = [...item.comments].sort((a, b) => (b.at || 0) - (a.at || 0));
  const edit = (c) => { const next = prompt('Edit comment', c.text); if (next) onComment(c.id, next); };
  return (
    <section className="comments" aria-label="Comments">
      <h2>Comments <span className="count">{item.comments.length}</span></h2>
      <form onSubmit={async (e) => { e.preventDefault(); if (await onComment(null, text)) setText(''); }}>
        <textarea rows="3" aria-label="Write a comment" placeholder="Write a comment..." value={text} onChange={(e) => setText(e.target.value)} />
        <button className="post solid">Post comment</button>
      </form>
      <div className="conv"><span>Conversation</span><span>Newest first</span></div>
      <ul>
        {newest.map((c) => (
          <li key={c.id}>
            <Avatar name={c.name} />
            <div>
              <div className="meta"><strong>{c.name}</strong><time>{ago(c.at)}</time></div>
              <p>{c.text}</p>
              {c.userId === me && <>
                <button className="linkbtn" onClick={() => edit(c)}>Edit</button>
                <button className="linkbtn" onClick={() => onDelete(c.id)}>Delete</button>
              </>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
