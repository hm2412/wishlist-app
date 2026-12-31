import { useImageUrl } from '../data/images.js';

// An item's picture, loaded from Storage through a signed link.
export default function ItemImage({ item, className, alt = '' }) {
  const src = useImageUrl(item.imagePath);
  return src ? <img className={className} src={src} alt={alt} /> : null;
}
