import { useState } from 'react';

const MAX_IMAGE = 500 * 1024;

export default function Form({ fields, initial = {}, submit, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial);
  const [help, setHelp] = useState(false);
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
        <div key={name} className="field">{label}
          <label className="upload">
            {value ? <img src={value} alt="Selected" /> : <span aria-hidden="true">+</span>}
            <input type="file" accept="image/*" aria-label="Choose image" onChange={(e) => readImage(name, e.target.files[0])} />
          </label>
          {value && <button type="button" onClick={() => set(name, '')}>Remove image</button>}
        </div>
      );
    }
    if (type === 'limit') {
      return (
        <div key={name} className="field">
          <label className="switch">
            <input type="checkbox" role="switch" checked={!!value} onChange={(e) => set(name, e.target.checked ? 1 : '')} />{label}
          </label>
          <button type="button" className="info" aria-label="About limits" aria-expanded={help} onClick={() => setHelp(!help)}>i</button>
          {value !== '' && <input type="number" min="1" required aria-label="How many people can claim" {...props} />}
          {help && <p>Limits how many friends can say they’re buying this.</p>}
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
    <form onSubmit={(e) => { e.preventDefault(); if (onSubmit(values) && !initial.title) { setValues(initial); e.target.reset(); } }}>
      {fields.map(render)}
      <button className="primary">{submit}</button>
      {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
    </form>
  );
}

export const listFields = [
  { name: 'title', label: 'Title', required: true, maxLength: 80 },
  { name: 'caption', label: 'Caption', placeholder: '(Optional) Caption', hideLabel: true, maxLength: 280 },
  { name: 'unlockDate', label: 'Lock my wishlist until...', type: 'date', layout: 'date' },
];

export const itemFields = [
  { name: 'title', label: 'Item title', required: true },
  { name: 'image', label: 'Image', type: 'file' },
  { name: 'caption', label: 'Caption', type: 'textarea' },
  { name: 'link', label: 'Link', type: 'url', placeholder: '🔗 Link', hideLabel: true },
  { name: 'limit', label: 'Limit item', type: 'limit' },
];
