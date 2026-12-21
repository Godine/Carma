/**
 * Model photos in public/cars, written by `npm run photos`. A model missing
 * here keeps the grey placeholder. `credit` is shown under the photo: press
 * photos usually require it.
 */
export interface CarPhotoInfo { src: string; width: number; height: number; credit: string }

export const carPhotos: Record<string, CarPhotoInfo> = {};
