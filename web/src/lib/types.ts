/** A publication whose road tests feed the Carma score. */
export interface Outlet {
  id: string;
  name: string;
  country: string;
  /** Maximum of the outlet's own scale: 5 (stars), 10, 20 or 100. */
  scaleMax: number;
  /** How the scale is described to readers, e.g. "étoiles sur 5". */
  scaleLabel: string;
}

/** One outlet's published verdict on one model. */
export interface Review {
  outletId: string;
  modelSlug: string;
  /** Score on the outlet's own scale, e.g. 4.5 for 4.5/5. */
  score: number;
  /** Link to the original test on the outlet's site. */
  url: string | null;
  publishedOn: string | null;
}

export type Fuel = "essence" | "diesel" | "hybride" | "hybride_rechargeable" | "electrique";

export interface Specs {
  engine: string;
  powerHp: number;
  gearbox: string;
  bootLitres: number;
  fuel: Fuel;
  /** Electric range (WLTP) of a plug-in hybrid or electric car, in km. */
  electricRangeKm: number | null;
  euroNcapStars: number | null;
  euroNcapYear: number | null;
  /** Catalogue price in Morocco, MAD. Null until checked. */
  priceMad: number | null;
  /** Manufacturer warranty in Morocco. Null until checked. */
  warranty: string | null;
}

export interface CarModel {
  slug: string;
  make: string;
  name: string;
  version: string;
  segment: "citadine" | "berline" | "suv";
  specs: Specs;
  /** Points cited by at least two reviews. */
  pros: string[];
  cons: string[];
}
