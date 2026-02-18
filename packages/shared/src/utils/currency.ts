// ==============================================
// EPAD Payments Agenda - Currency Utilities
// ==============================================

/**
 * Converte centavos para reais
 */
export function centsToReais(cents: number): number {
  return cents / 100;
}

/**
 * Converte reais para centavos
 */
export function reaisToCents(reais: number): number {
  return Math.round(reais * 100);
}

/**
 * Formata valor em centavos para exibição em R$
 */
export function formatCurrency(cents: number): string {
  const reais = centsToReais(cents);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(reais);
}

/**
 * Formata valor em centavos para exibição curta (sem símbolo)
 */
export function formatCurrencyShort(cents: number): string {
  const reais = centsToReais(cents);
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(reais);
}

/**
 * Parse de string monetária para centavos
 * Ex: "1.234,56" -> 123456
 */
export function parseCurrency(value: string): number {
  // Remove R$ e espaços
  const clean = value.replace(/[R$\s]/g, '');
  // Troca ponto de milhar e vírgula decimal
  const normalized = clean.replace(/\./g, '').replace(',', '.');
  const reais = parseFloat(normalized);
  return isNaN(reais) ? 0 : reaisToCents(reais);
}
