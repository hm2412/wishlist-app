const FACES = ['🐱', '🦊', '🌱', '🐻', '🐼', '🐸', '🦉', '🐙'];
const TINTS = ['#E4D2EE', '#F2D0BF', '#BFEFDD', '#F5F2D1', '#D1ECF5', '#F0D2E3'];

// A friendly, stable icon for a name. Swap for real profile pictures later.
export default function Avatar({ name, size = 32 }) {
  const n = [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  return <span className="avatar" role="img" aria-label={name} title={name}
    style={{ '--s': `${size}px`, background: TINTS[n % TINTS.length] }}>{FACES[n % FACES.length]}</span>;
}
