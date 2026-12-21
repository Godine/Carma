/**
 * SAMPLE DATA, NOT REAL REVIEWS.
 *
 * The outlets ("Magazine A" to "E") and every score below are invented, to
 * build and test the pages. They must not be shown publicly, and must never be
 * given real outlet names. Prices and warranties are left null until checked
 * against Moroccan catalogues. Specs come from general knowledge and still
 * need checking against manufacturer data.
 */
import type { CarModel, Outlet, Review } from "@/lib/types";

export const IS_SAMPLE_DATA = true;

export const outlets: Outlet[] = [
  { id: "mag-a", name: "Magazine A", country: "Royaume-Uni", scaleMax: 10, scaleLabel: "sur 10" },
  { id: "mag-b", name: "Magazine B", country: "Royaume-Uni", scaleMax: 5, scaleLabel: "étoiles sur 5" },
  { id: "mag-c", name: "Magazine C", country: "États-Unis", scaleMax: 100, scaleLabel: "sur 100" },
  { id: "mag-d", name: "Magazine D", country: "France", scaleMax: 20, scaleLabel: "sur 20" },
  { id: "mag-e", name: "Magazine E", country: "Allemagne", scaleMax: 5, scaleLabel: "étoiles sur 5" },
];

export const models: CarModel[] = [
  {
    slug: "dacia-sandero", make: "Dacia", name: "Sandero", version: "TCe 90 Expression", segment: "citadine",
    specs: { engine: "1.0 turbo essence", powerHp: 90, gearbox: "Manuelle", bootLitres: 328,
      euroNcapStars: 2, euroNcapYear: 2021, priceMad: null, warranty: null },
    pros: ["Prix", "Place à l'arrière", "Coût d'entretien"],
    cons: ["Sécurité passive", "Finition", "Bruit"],
  },
  {
    slug: "renault-clio", make: "Renault", name: "Clio", version: "TCe 90 Evolution", segment: "citadine",
    specs: { engine: "1.0 turbo essence", powerHp: 90, gearbox: "Manuelle", bootLitres: 391,
      euroNcapStars: 5, euroNcapYear: 2019, priceMad: null, warranty: null },
    pros: ["Confort", "Qualité intérieure", "Coffre"],
    cons: ["Places arrière", "Écran lent"],
  },
  {
    slug: "peugeot-208", make: "Peugeot", name: "208", version: "PureTech 100 Allure", segment: "citadine",
    specs: { engine: "1.2 turbo essence", powerHp: 100, gearbox: "Manuelle", bootLitres: 311,
      euroNcapStars: 4, euroNcapYear: 2019, priceMad: null, warranty: null },
    pros: ["Design", "Tenue de route", "Moteur"],
    cons: ["Poste de conduite", "Coffre"],
  },
  {
    slug: "hyundai-i20", make: "Hyundai", name: "i20", version: "1.0 T-GDi 100 Prime", segment: "citadine",
    specs: { engine: "1.0 turbo essence", powerHp: 100, gearbox: "Manuelle", bootLitres: 352,
      euroNcapStars: 4, euroNcapYear: 2020, priceMad: null, warranty: null },
    pros: ["Équipement", "Garantie", "Espace"],
    cons: ["Suspension ferme", "Plastiques durs"],
  },
];

const r = (outletId: string, modelSlug: string, score: number): Review =>
  ({ outletId, modelSlug, score, url: null, publishedOn: null });

export const reviews: Review[] = [
  r("mag-a", "dacia-sandero", 7), r("mag-a", "renault-clio", 8), r("mag-a", "peugeot-208", 8), r("mag-a", "hyundai-i20", 7),
  r("mag-b", "dacia-sandero", 4), r("mag-b", "renault-clio", 4), r("mag-b", "peugeot-208", 4), r("mag-b", "hyundai-i20", 3.5),
  r("mag-c", "dacia-sandero", 74), r("mag-c", "renault-clio", 82), r("mag-c", "peugeot-208", 80), r("mag-c", "hyundai-i20", 76),
  r("mag-d", "dacia-sandero", 14), r("mag-d", "renault-clio", 16), r("mag-d", "peugeot-208", 15.5), r("mag-d", "hyundai-i20", 14.5),
  r("mag-e", "dacia-sandero", 3.5), r("mag-e", "renault-clio", 4.5), r("mag-e", "peugeot-208", 4), r("mag-e", "hyundai-i20", 4),
];
