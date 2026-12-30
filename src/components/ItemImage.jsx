import { useImageUrl } from '../data/images.js';

// An item's picture: from Storage, or from the old in-database copy if it has not been moved yet.
export default function ItemImage({ item, className, alt = '' }) {
  const signed = useImageUrl(item.imagePath);
  const src = item.imagePath ? signed : item.image;
  return src ? <img className={className} src={src} alt={alt} /> : null;
}
