export const PAYMENT_METHODS = [
  "NAO_ESPECIFICADA",
  "DINHEIRO",
  "CARTAO_CREDITO",
  "CARTAO_DEBITO",
  "PIX",
  "VALE_REFEICAO",
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
