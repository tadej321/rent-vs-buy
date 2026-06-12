export type RentMoveInBreakdown = {
  securityDeposit: number;
  agencyFee: number;
  moveInOneTime: number;
  furnishings: number;
  total: number;
};

export type RentPaymentBreakdown = {
  monthlyAtYear: number;
  annual: number;
  total: number;
};

export type RentRecurringBreakdown = {
  operating: number;
  individualUtilities: number;
  minorMaintenance: number;
  total: number;
};

export type RentChurnBreakdown = {
  agencyFee: number;
  moveInOneTime: number;
  movingCost: number;
  depositTopUp: number;
  total: number;
};

export type RentTerminalBreakdown = {
  securityDeposit: number;
  damageDeduction: number;
  depositReturned: number;
  gross: number;
  net: number;
};

export type RentProjectionYear = {
  year: number;
  rent: RentPaymentBreakdown;
  recurring: RentRecurringBreakdown;
  churn: RentChurnBreakdown;
  total: number;
  cumulativeOutflow: number;
  refundableDeposit: number;
};

export type RentProjectionResult = {
  moveIn: RentMoveInBreakdown;
  years: RentProjectionYear[];
  terminal: RentTerminalBreakdown;
  totalGrossOutflow: number;
  averageAnnualGross: number;
  averageAnnualNet: number;
};
