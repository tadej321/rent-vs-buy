import { StatutoryRule } from './statutory-rule';

export type NotaryFeeInput = {
  propertyValue: number;
};

export type NotaryFeeOutput = {
  feeBeforeVat: number;
  vat: number;
  total: number;
};

// Notarska zbornica Slovenije — Notarska tarifa (Ur. l. RS, št. 38/22).
// Fee is a function of property value; 22% VAT applies on top.
export abstract class NotaryFeeRule extends StatutoryRule<NotaryFeeInput, NotaryFeeOutput> {
  override readonly id = 'SI.notaryFee.NotarskaTarifa.v2026';
  override readonly source = 'Notarska zbornica — Notarska tarifa, Ur. l. RS 38/22; fee by value bracket + 22% VAT';
}
