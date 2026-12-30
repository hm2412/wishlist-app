import { useEffect, useState } from 'react';
import ItemImage from './ItemImage.jsx';

// A file field holds a File (new), null (removed) or undefined (unchanged).
const blankFiles = (fields) => Object.fromEntries(fields.filter((f) => f.type === 'file').map((f) => [f.name, undefined]));

function Preview({ file, existing }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) return setUrl('');
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  if (file) return <img className="preview" src={url} alt="Selected" />;
  return existing ? <ItemImage item={existing} className="preview" alt="Current" /> : null;
}

export default function Form({ fields, initial = {}, submit, flat, onSubmit, onCancel }) {
  const fresh = () => ({ ...initial, ...blankFiles(fields) });
  const [values, setValues] = useState(fresh);
  const [busy, setBusy] = useState(false);
  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  const pick = (name, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return alert('Please choose an image file');
    set(name, file);
  };

  const render = ({ name, label, type = 'text', layout = 'inline', hideLabel, ...rest }) => {
    const value = values[name] || '';
    const props = { value, onChange: (e) => set(name, e.target.value), ...rest };
    if (type === 'file') {
      const file = values[name];
      const existing = file === undefined && (initial.imagePath || initial.image) ? initial : null;
      return (
        <div key={name} className="field">
          <label className="inline">{label}
            <input type="file" accept="image/*" onChange={(e) => pick(name, e.target.files[0])} />
          </label>
          <Preview file={file} existing={existing} />
          {(file || existing) && <button type="button" onClick={() => set(name, null)}>Remove image</button>}
        </div>
      );
    }
    if (type === 'limit') {
      return (
        <div key={name} className="field limit">
          <label className="switch">{label}
            <input type="checkbox" role="switch" checked={!!value} onChange={(e) => set(name, e.target.checked ? 1 : '')} />
            <span className="track"><span className="knob" /></span>
          </label>
          <span className="tip-wrap">
            <button type="button" className="info" aria-describedby="limit-tip">i</button>
            <span id="limit-tip" role="tooltip" className="tip">Only one friend can say they’re buying this.</span>
          </span>
        </div>
      );
    }
    const Tag = type === 'textarea' ? 'textarea' : 'input';
    return (
      <label key={name} className={`field ${layout}`} style={{ display: layout === 'inline' ? 'flex' : 'block' }}>
        {!hideLabel && <span>{label}{rest.required && ' *'}</span>}
        <Tag className={hideLabel ? 'wide' : undefined} aria-label={label} {...(type === 'textarea' ? { rows: 3 } : { type })} {...props} />
      </label>
    );
  };

  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const form = e.target;
      setBusy(true);
      try { if ((await onSubmit(values)) && !initial.title) { setValues(fresh()); form.reset(); } }
      finally { setBusy(false); }
    }}>
      {fields.map(render)}
      <button className={flat ? 'primary plain' : 'primary'} disabled={busy}>{submit}</button>
      {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

export const listFields = [
  { name: 'title', label: 'Title', required: true, maxLength: 80 },
  { name: 'caption', label: 'Caption', placeholder: '(Optional) Caption', hideLabel: true, maxLength: 280 },
];

export const itemFields = [
  { name: 'title', label: 'Item title', required: true },
  { name: 'image', label: 'Image', type: 'file' },
  { name: 'caption', label: 'Caption', type: 'textarea' },
  { name: 'link', label: 'Link', type: 'url', placeholder: '🔗 Link', hideLabel: true },
  { name: 'limit', label: 'Limit to 1', type: 'limit' },
];

// Friends can't set a link or a limit on the items they add.
export const friendFields = itemFields.filter((f) => !['link', 'limit'].includes(f.name));
