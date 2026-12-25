// Optimized <img> attributes for an event picture (next/image's resizer, without its component).
// A plain <img> with no onLoad lets React hold a view transition until the picture is decoded, so the
// event panel's hero arrives already painted. The same props warm the cache when a card is hovered.
import { getImageProps } from "next/image";

export function eventImageProps(src: string, sizes: string) {
  const { props } = getImageProps({ src, alt: "", width: 1080, height: 1080, sizes });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

/** The panel hero: the full sheet width on phone, the 420px panel (less padding) on desktop. */
export const HERO_SIZES = "(min-width: 900px) 376px, 100vw";
export const heroImageProps = (src: string) => eventImageProps(src, HERO_SIZES);

/** A small (128px) copy, enough to read a picture's colours. */
export function smallImageSrc(src: string) {
  return getImageProps({ src, alt: "", width: 64, height: 64 }).props.src;
}
