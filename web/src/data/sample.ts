/**
 * SAMPLE DATA, NOT REAL REVIEWS.
 *
 * The outlets ("Magazine A" to "E") and every score below are invented, to
 * build and test the pages. They must not be shown publicly, and must never be
 * given real outlet names. Prices and warranties are invented placeholders in
 * the range of the Moroccan market, to exercise the price features; they are
 * not catalogue prices. Specs come from general knowledge and still need
 * checking against manufacturer data.
 */
import type { CarModel, Outlet, Review } from "@/lib/types";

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
    specs: { engine: "1.0 turbo essence", powerHp: 90, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 328,
      euroNcapStars: 2, euroNcapYear: 2021, priceMad: 129900, warranty: "3 ans / 100 000 km" },
    pros: ["Prix", "Place à l'arrière", "Coût d'entretien"],
    cons: ["Sécurité passive", "Finition", "Bruit"],
  },
  {
    slug: "renault-clio", make: "Renault", name: "Clio", version: "TCe 90 Evolution", segment: "citadine",
    specs: { engine: "1.0 turbo essence", powerHp: 90, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 391,
      euroNcapStars: 5, euroNcapYear: 2019, priceMad: 189900, warranty: "3 ans / 100 000 km" },
    pros: ["Confort", "Qualité intérieure", "Coffre"],
    cons: ["Places arrière", "Écran lent"],
  },
  {
    slug: "peugeot-208", make: "Peugeot", name: "208", version: "PureTech 100 Allure", segment: "citadine",
    specs: { engine: "1.2 turbo essence", powerHp: 100, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 311,
      euroNcapStars: 4, euroNcapYear: 2019, priceMad: 199900, warranty: "2 ans kilométrage illimité" },
    pros: ["Design", "Tenue de route", "Moteur"],
    cons: ["Poste de conduite", "Coffre"],
  },
  {
    slug: "hyundai-i20", make: "Hyundai", name: "i20", version: "1.0 T-GDi 100 Prime", segment: "citadine",
    specs: { engine: "1.0 turbo essence", powerHp: 100, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 352,
      euroNcapStars: 4, euroNcapYear: 2020, priceMad: 179900, warranty: "5 ans / 100 000 km" },
    pros: ["Équipement", "Garantie", "Espace"],
    cons: ["Suspension ferme", "Plastiques durs"],
  },
  {
    slug: "dacia-logan", make: "Dacia", name: "Logan", version: "TCe 90 Expression", segment: "berline",
    specs: { engine: "1.0 turbo essence", powerHp: 90, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 528,
      euroNcapStars: 2, euroNcapYear: 2021, priceMad: 124900, warranty: "3 ans / 100 000 km" },
    pros: ["Prix", "Coffre", "Robustesse"],
    cons: ["Sécurité passive", "Insonorisation"],
  },
  {
    slug: "hyundai-accent", make: "Hyundai", name: "Accent", version: "1.5 MPi Prime", segment: "berline",
    specs: { engine: "1.5 essence", powerHp: 115, gearbox: "Automatique", fuel: "essence", electricRangeKm: null,
      bootLitres: 480,
      euroNcapStars: null, euroNcapYear: null, priceMad: 179000, warranty: "5 ans / 100 000 km" },
    pros: ["Garantie", "Espace arrière", "Équipement"],
    cons: ["Pas d'essai Euro NCAP", "Moteur peu vif"],
  },
  {
    slug: "toyota-corolla", make: "Toyota", name: "Corolla", version: "1.8 Hybride Dynamic", segment: "berline",
    specs: { engine: "1.8 hybride essence", powerHp: 140, gearbox: "Automatique", fuel: "hybride", electricRangeKm: null,
      bootLitres: 471,
      euroNcapStars: 5, euroNcapYear: 2019, priceMad: 279000, warranty: "3 ans / 100 000 km" },
    pros: ["Consommation", "Fiabilité", "Confort"],
    cons: ["Prix", "Bruit en accélération"],
  },
  {
    slug: "skoda-octavia", make: "Skoda", name: "Octavia", version: "1.5 TSI 150 Style", segment: "berline",
    specs: { engine: "1.5 turbo essence", powerHp: 150, gearbox: "Automatique", fuel: "essence", electricRangeKm: null,
      bootLitres: 600,
      euroNcapStars: 5, euroNcapYear: 2019, priceMad: 329000, warranty: "2 ans kilométrage illimité" },
    pros: ["Coffre", "Habitabilité", "Moteur"],
    cons: ["Prix des options", "Écran tactile"],
  },
  {
    slug: "dacia-duster", make: "Dacia", name: "Duster", version: "TCe 130 Journey", segment: "suv",
    specs: { engine: "1.2 turbo essence", powerHp: 130, gearbox: "Manuelle", fuel: "essence", electricRangeKm: null,
      bootLitres: 472,
      euroNcapStars: 3, euroNcapYear: 2024, priceMad: 209900, warranty: "3 ans / 100 000 km" },
    pros: ["Prix", "Aptitudes hors piste", "Robustesse"],
    cons: ["Finition", "Aides à la conduite"],
  },
  {
    slug: "hyundai-tucson", make: "Hyundai", name: "Tucson", version: "1.6 T-GDi Hybride Executive", segment: "suv",
    specs: { engine: "1.6 turbo hybride essence", powerHp: 230, gearbox: "Automatique", fuel: "hybride", electricRangeKm: null,
      bootLitres: 616,
      euroNcapStars: 5, euroNcapYear: 2021, priceMad: 339000, warranty: "5 ans / 100 000 km" },
    pros: ["Équipement", "Garantie", "Coffre"],
    cons: ["Prix", "Poids"],
  },
  {
    slug: "peugeot-3008", make: "Peugeot", name: "3008", version: "1.2 Hybrid 136 Allure", segment: "suv",
    specs: { engine: "1.2 turbo hybride essence", powerHp: 136, gearbox: "Automatique", fuel: "hybride", electricRangeKm: null,
      bootLitres: 520,
      euroNcapStars: 4, euroNcapYear: 2024, priceMad: 369000, warranty: "2 ans kilométrage illimité" },
    pros: ["Design", "Présentation intérieure", "Confort"],
    cons: ["Prix", "Ergonomie"],
  },
  {
    slug: "kia-sportage", make: "Kia", name: "Sportage", version: "1.6 T-GDi 150 Active", segment: "suv",
    specs: { engine: "1.6 turbo essence", powerHp: 150, gearbox: "Automatique", fuel: "essence", electricRangeKm: null,
      bootLitres: 591,
      euroNcapStars: 5, euroNcapYear: 2022, priceMad: 349000, warranty: "7 ans / 150 000 km" },
    pros: ["Garantie", "Espace", "Équipement"],
    cons: ["Consommation", "Suspension ferme"],
  },
  // Plug-in hybrid SUVs from the Chinese brands arriving in Morocco. Same caveat
  // as above: invented prices and scores; ranges and specs to check.
  {
    slug: "byd-seal-u-dmi", make: "BYD", name: "Seal U DM-i", version: "1.5 DM-i 218 Comfort", segment: "suv",
    specs: { engine: "1.5 essence + électrique, rechargeable", powerHp: 218, gearbox: "Automatique", fuel: "hybride_rechargeable",
      electricRangeKm: 80, bootLitres: 552, euroNcapStars: 5, euroNcapYear: 2023, priceMad: 339900, warranty: "6 ans / 150 000 km" },
    pros: ["Autonomie électrique", "Espace", "Équipement"],
    cons: ["Comportement routier", "Ergonomie de l'écran"],
  },
  {
    slug: "jaecoo-7-shs", make: "Jaecoo", name: "7 SHS", version: "1.5 T SHS 279 Luxury", segment: "suv",
    specs: { engine: "1.5 turbo essence + électrique, rechargeable", powerHp: 279, gearbox: "Automatique", fuel: "hybride_rechargeable",
      electricRangeKm: 90, bootLitres: 500, euroNcapStars: 5, euroNcapYear: 2024, priceMad: 299900, warranty: "7 ans / 150 000 km" },
    pros: ["Rapport prix-équipement", "Présentation", "Autonomie électrique"],
    cons: ["Coffre", "Réseau de concessionnaires jeune"],
  },
  {
    slug: "chery-tiggo-7-csh", make: "Chery", name: "Tiggo 7 CSH", version: "1.5 T CSH Premium", segment: "suv",
    specs: { engine: "1.5 turbo essence + électrique, rechargeable", powerHp: 279, gearbox: "Automatique", fuel: "hybride_rechargeable",
      electricRangeKm: 90, bootLitres: 426, euroNcapStars: null, euroNcapYear: null, priceMad: 269900, warranty: "7 ans / 150 000 km" },
    pros: ["Prix", "Garantie", "Consommation"],
    cons: ["Finition", "Tenue de route"],
  },
  {
    slug: "mg-hs-phev", make: "MG", name: "HS Plug-in Hybrid", version: "1.5 T PHEV 272 Luxury", segment: "suv",
    specs: { engine: "1.5 turbo essence + électrique, rechargeable", powerHp: 272, gearbox: "Automatique", fuel: "hybride_rechargeable",
      electricRangeKm: 100, bootLitres: 448, euroNcapStars: 5, euroNcapYear: 2025, priceMad: 329900, warranty: "7 ans / 150 000 km" },
    pros: ["Autonomie électrique", "Espace arrière", "Garantie"],
    cons: ["Agrément de conduite", "Infodivertissement"],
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
  // Saloons: Magazine B has not tested the Accent.
  r("mag-a", "dacia-logan", 6), r("mag-a", "hyundai-accent", 7), r("mag-a", "toyota-corolla", 8), r("mag-a", "skoda-octavia", 9),
  r("mag-b", "dacia-logan", 3), r("mag-b", "toyota-corolla", 4), r("mag-b", "skoda-octavia", 4.5),
  r("mag-c", "dacia-logan", 70), r("mag-c", "hyundai-accent", 72), r("mag-c", "toyota-corolla", 84), r("mag-c", "skoda-octavia", 88),
  r("mag-d", "dacia-logan", 13), r("mag-d", "hyundai-accent", 13.5), r("mag-d", "toyota-corolla", 16), r("mag-d", "skoda-octavia", 17),
  r("mag-e", "dacia-logan", 3), r("mag-e", "hyundai-accent", 3.5), r("mag-e", "toyota-corolla", 4), r("mag-e", "skoda-octavia", 4.5),
  // SUVs: Magazine C has not tested the Duster.
  r("mag-a", "dacia-duster", 7), r("mag-a", "hyundai-tucson", 8), r("mag-a", "peugeot-3008", 8), r("mag-a", "kia-sportage", 8),
  r("mag-b", "dacia-duster", 4), r("mag-b", "hyundai-tucson", 4), r("mag-b", "peugeot-3008", 4.5), r("mag-b", "kia-sportage", 4),
  r("mag-c", "hyundai-tucson", 83), r("mag-c", "peugeot-3008", 85), r("mag-c", "kia-sportage", 81),
  r("mag-d", "dacia-duster", 14.5), r("mag-d", "hyundai-tucson", 16), r("mag-d", "peugeot-3008", 16.5), r("mag-d", "kia-sportage", 15.5),
  r("mag-e", "dacia-duster", 3.5), r("mag-e", "hyundai-tucson", 4.5), r("mag-e", "peugeot-3008", 4), r("mag-e", "kia-sportage", 4.5),
  // Plug-in hybrids: Magazine B has not tested the Tiggo 7, Magazine E not the MG.
  r("mag-a", "byd-seal-u-dmi", 7), r("mag-a", "jaecoo-7-shs", 7), r("mag-a", "chery-tiggo-7-csh", 6), r("mag-a", "mg-hs-phev", 7),
  r("mag-b", "byd-seal-u-dmi", 4), r("mag-b", "jaecoo-7-shs", 3.5), r("mag-b", "mg-hs-phev", 3.5),
  r("mag-c", "byd-seal-u-dmi", 79), r("mag-c", "jaecoo-7-shs", 76), r("mag-c", "chery-tiggo-7-csh", 71), r("mag-c", "mg-hs-phev", 77),
  r("mag-d", "byd-seal-u-dmi", 15.5), r("mag-d", "jaecoo-7-shs", 15), r("mag-d", "chery-tiggo-7-csh", 13.5), r("mag-d", "mg-hs-phev", 14.5),
  r("mag-e", "byd-seal-u-dmi", 4), r("mag-e", "jaecoo-7-shs", 4), r("mag-e", "chery-tiggo-7-csh", 3.5),
];
