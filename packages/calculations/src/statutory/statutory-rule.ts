export abstract class StatutoryRule<TIn, TOut> {
  abstract readonly id: string;
  abstract readonly source: string;
  abstract apply(input: TIn): TOut;
}
