/**
 * Model photos in public/cars, written by `npm run photos`. A model missing
 * here keeps the grey placeholder. `credit` is shown under the photo: press
 * photos usually require it.
 */
export interface CarPhotoInfo {
  src: string; width: number; height: number;
  /** Short credit shown on the photo. */
  credit: string;
  /** Page of the original, author and licence, listed on the About page. */
  source?: string; author?: string; license?: string;
  /** True when the photo has a transparent background (a cut-out car). */
  cutout?: boolean;
}

export const carPhotos: Record<string, CarPhotoInfo> = {
  "byd-seal-u-dmi": {"src":"/cars/byd-seal-u-dmi.webp","width":1600,"height":1228,"credit":"Photo : Trop86, CC0","source":"https://commons.wikimedia.org/wiki/File:BYD_Seal_U_164723.jpg","author":"Trop86","license":"CC0"},
  "chery-tiggo-7-csh": {"src":"/cars/chery-tiggo-7-csh.webp","width":1600,"height":993,"credit":"Photo : Retired electrician, CC0","source":"https://commons.wikimedia.org/wiki/File:Moscow,_Chery_Tiggo_7,_May_2026_01.jpg","author":"Retired electrician","license":"CC0"},
  "dacia-duster": {"src":"/cars/dacia-duster.webp","width":1600,"height":1067,"credit":"Photo : Mihnea Lazăr, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:Dacia_Duster_2025_Front_1_(cropped_2).jpg","author":"Mihnea Lazăr","license":"CC BY-SA 4.0"},
  "dacia-logan": {"src":"/cars/dacia-logan.webp","width":1600,"height":878,"credit":"Photo : Mihnea Lazăr, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:Dacia_Logan_2023_Front_2_(cropped).jpg","author":"Mihnea Lazăr","license":"CC BY-SA 4.0"},
  "dacia-sandero": {"src":"/cars/dacia-sandero.webp","width":1600,"height":932,"credit":"Photo : Mihnea Lazăr, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:Dacia_Sandero_2023_Front_1_(cropped).jpg","author":"Mihnea Lazăr","license":"CC BY-SA 4.0"},
  "hyundai-accent": {"src":"/cars/hyundai-accent.webp","width":1600,"height":813,"credit":"Photo : © M 93, CC BY-SA 3.0 DE","source":"https://commons.wikimedia.org/wiki/File:Hyundai_Accent_1.5_MPI_Smart+_(VI)_–_f_08032025.jpg","author":"© M 93","license":"CC BY-SA 3.0 de"},
  "hyundai-i20": {"src":"/cars/hyundai-i20.webp","width":1600,"height":898,"credit":"Photo : © M 93, CC BY-SA 3.0 DE","source":"https://commons.wikimedia.org/wiki/File:Hyundai_i20_1.0_T-GDI_Trend_(III,_Facelift)_–_f_09022025.jpg","author":"© M 93","license":"CC BY-SA 3.0 de"},
  "hyundai-tucson": {"src":"/cars/hyundai-tucson.webp","width":1600,"height":913,"credit":"Photo : © M 93, CC BY-SA 3.0 DE","source":"https://commons.wikimedia.org/wiki/File:Hyundai_Tucscon_1.6_T-GDI_Hybrid_Prime_(IV)_–_f_25042024.jpg","author":"© M 93","license":"CC BY-SA 3.0 de"},
  "jaecoo-7-shs": {"src":"/cars/jaecoo-7-shs.webp","width":1600,"height":1200,"credit":"Photo : Calreyn88, CC0","source":"https://commons.wikimedia.org/wiki/File:Jaecoo_7_Luxury_PHEV_Auto_2025.jpg","author":"Calreyn88","license":"CC0"},
  "kia-sportage": {"src":"/cars/kia-sportage.webp","width":1600,"height":776,"credit":"Photo : LuvsMG481, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:2025_Kia_Sportage_GT-Line_facelift_front.jpg","author":"LuvsMG481","license":"CC BY-SA 4.0"},
  "mg-hs-phev": {"src":"/cars/mg-hs-phev.webp","width":1600,"height":884,"credit":"Photo : Alexander Migl, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:MG_HS_(second_generation)_DSC_7229_(cropped).jpg","author":"Alexander Migl","license":"CC BY-SA 4.0"},
  "peugeot-208": {"src":"/cars/peugeot-208.webp","width":1600,"height":853,"credit":"Photo : Vauxford, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:2020_Peugeot_208_GT_Line_PureTech_1.2_Front.jpg","author":"Vauxford","license":"CC BY-SA 4.0"},
  "peugeot-3008": {"src":"/cars/peugeot-3008.webp","width":1600,"height":783,"credit":"Photo : © M 93, CC BY-SA 3.0 DE","source":"https://commons.wikimedia.org/wiki/File:Peugeot_3008_Hybrid_136_e-DSC6_Allure_(III)_–_f_09022025.jpg","author":"© M 93","license":"CC BY-SA 3.0 de"},
  "renault-clio": {"src":"/cars/renault-clio.webp","width":1600,"height":980,"credit":"Photo : Calreyn88, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:2024_Renault_Clio_Evolution_E-Tech_HEV_Auto.jpg","author":"Calreyn88","license":"CC BY-SA 4.0"},
  "skoda-octavia": {"src":"/cars/skoda-octavia.webp","width":1600,"height":718,"credit":"Photo : Vauxford, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:2021_Skoda_Octavia_SE_First_Edition_TSi_e-TEC_SA_1.0_Front.jpg","author":"Vauxford","license":"CC BY-SA 4.0"},
  "toyota-corolla": {"src":"/cars/toyota-corolla.webp","width":1600,"height":1069,"credit":"Photo : Alexander Migl, CC BY-SA 4.0","source":"https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Limousine_Hybrid_Genf_2019_1Y7A5576.jpg","author":"Alexander Migl","license":"CC BY-SA 4.0"},
};
