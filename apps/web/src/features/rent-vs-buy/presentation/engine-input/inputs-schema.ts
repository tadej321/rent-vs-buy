import { z } from 'zod';

export const propertyTypeSchema = z.enum(['apartment_resale', 'apartment_new', 'house_resale', 'house_new']);
export const mortgageRateTypeSchema = z.enum(['fixed', 'variable']);
export const furnishedStatusSchema = z.enum(['furnished', 'semi_furnished', 'unfurnished']);

const num = z.coerce.number();
const bool = z
  .union([z.literal('1'), z.literal('0'), z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === '1' || v === 'true');

export const scenarioInputsSchema = z.object({
  // simple
  p: num.optional(),
  r: num.optional(),
  h: num.optional(),
  bm: z.string().optional(),
  rm: z.string().optional(),
  bua: num.optional(),
  rua: num.optional(),
  bpt: propertyTypeSchema.optional(),
  rpt: propertyTypeSchema.optional(),
  dp: num.optional(),
  pr: bool.optional(),
  badv: bool.optional(),
  radv: bool.optional(),
  c: bool.optional(),

  // advanced — financing
  lt: num.optional(),
  mr: num.optional(),
  mrt: mortgageRateTypeSchema.optional(),
  lof: num.optional(),
  mim: num.optional(),
  fdp: bool.optional(),

  // closing costs
  acb: num.optional(),
  af: num.optional(),
  lf: num.optional(),
  nf: num.optional(),
  lrf: num.optional(),
  if_: num.optional(),
  sd: num.optional(),
  afe: num.optional(),
  mio: num.optional(),
  fi: num.optional(),

  // recurring
  hi: num.optional(),
  mu: num.optional(),
  upr: num.optional(),
  npv: num.optional(),
  npm: num.optional(),
  ba: num.optional(),
  fu: furnishedStatusSchema.optional(),
  moc: num.optional(),
  miu: num.optional(),
  amm: num.optional(),

  // maintenance curve (buy)
  mrn: num.optional(),
  mra: num.optional(),
  mac: num.optional(),

  // exit
  acs: num.optional(),
  erf: num.optional(),
  snr: num.optional(),
  mfy: num.optional(),
  mcp: num.optional(),
  edd: num.optional(),

  // macro
  apr: num.optional(),
  cpi: num.optional(),
  npg: num.optional(),
  dr: num.optional(),
  ri: num.optional(),

  // investment — buy side
  birr: num.optional(),
  bay: num.optional(),
  bsy: num.optional(),
  bey: num.optional(),

  // investment — rent side
  rirr: num.optional(),
  ridp: bool.optional(),
  ray: num.optional(),
  rsy: num.optional(),
  rey: num.optional(),
});

export type ScenarioInputs = z.infer<typeof scenarioInputsSchema>;
