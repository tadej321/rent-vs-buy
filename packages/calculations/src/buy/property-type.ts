import type { PropertyType } from '@rent-vs-buy/types';

export function isApartment(t: PropertyType): boolean {
  return t === 'apartment_resale' || t === 'apartment_new';
}

export function isNewBuild(t: PropertyType): boolean {
  return t === 'apartment_new' || t === 'house_new';
}
