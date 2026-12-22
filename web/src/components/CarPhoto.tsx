import Image from "next/image";
import { carPhotos } from "@/data/car-photos";

/**
 * The model's photo, or the grey placeholder when there is none yet. Used for
 * listings too, with `modelOnly`: the photo shows the model, not that car.
 * `fit="contain"` applies only to cut-out photos (transparent background).
 */
export function CarPhoto({ slug, label, ratio = "16 / 9", sizes, priority, modelOnly, className, fit = "cover" }: {
  slug: string; label: string; ratio?: string; sizes: string; fit?: "cover" | "contain";
  priority?: boolean; modelOnly?: boolean; className?: string;
}) {
  const p = carPhotos[slug];
  if (!p) return <div className={`photo ${className ?? ""}`} style={{ aspectRatio: ratio }}>{label}</div>;
  // "contain" floats a cut-out car on the page; a photo with a background fills its frame instead.
  if (!p.cutout) fit = "cover";
  return (
    <figure className={`car-photo car-photo-${fit} ${className ?? ""}`} style={{ aspectRatio: ratio }}>
      <Image src={p.src} alt={label} fill sizes={sizes} priority={priority} />
      {modelOnly && <span className="car-photo-note">Photo du modèle</span>}
      <figcaption className="car-photo-credit">{p.credit}</figcaption>
    </figure>
  );
}
