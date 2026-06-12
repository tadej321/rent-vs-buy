import { StatutoryRule } from './statutory-rule';
import type { PropertyType } from '@rent-vs-buy/types';

export type TransferTaxInput = {
  salePrice: number;
  propertyType: PropertyType;
};

export type TransferTaxOutput = {
  taxAmount: number;
  rate: number;
  // false for new builds — VAT applies instead
  applies: boolean;
};

const TRANSFER_TAX_RATE = 0.02;

// FURS — Zakon o davku na promet nepremičnin (ZDPN-2); 2% on resale; new builds exempt (VAT applies).
export class TransferTaxRule extends StatutoryRule<TransferTaxInput, TransferTaxOutput> {
  override readonly id = 'FURS.ZDPN2.transferTax.v2026';
  override readonly source = 'FURS — ZDPN-2; statutory rate 2% on resale transactions';

  override apply(input: TransferTaxInput): TransferTaxOutput {
    const isResale =
      input.propertyType === 'apartment_resale' || input.propertyType === 'house_resale';
    if (!isResale) {
      return { taxAmount: 0, rate: 0, applies: false };
    }
    return {
      taxAmount: input.salePrice * TRANSFER_TAX_RATE,
      rate: TRANSFER_TAX_RATE,
      applies: true,
    };
  }
}
