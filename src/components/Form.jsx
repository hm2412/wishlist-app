import { useState } from 'react';

const MAX_IMAGE = 500 * 1024;

export default function Form({ fields, initial = {}, submit, flat, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial);
  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  const readImage = (name, file) => {
    if (!file) return;
    if (file.size > MAX_IMAGE) return alert('Image must be under 500 KB in this wireframe');
    const reader = new FileReader();
    reader.onload = () => set(name, reader.result);
    reader.readAsDataURL(file);
  };

  const render = ({ name, label, type = 'text', layout = 'inline', hideLabel, ...rest }) => {
    const value = values[name] || '';
    const props = { value, onChange: (e) => set(name, e.target.value), ...rest };
    if (type === 'file') {
      return (
        <div key={name} className="field">
          <label className="inline">{label}
            <input type="file" accept="image/*" onChange={(e) => readImage(name, e.target.files[0])} />
          </label>
          {value && <div><img className="preview" src={value} alt="Selected" />
            <button type="button" onClick={() => set(name, '')}>Remove image</button></div>}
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
    <form onSubmit={async (e) => { e.preventDefault(); const form = e.target; if ((await onSubmit(values)) && !initial.title) { setValues(initial); form.reset(); } }}>
      {fields.map(render)}
      <button className={flat ? 'primary plain' : 'primary'}>{submit}</button>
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
