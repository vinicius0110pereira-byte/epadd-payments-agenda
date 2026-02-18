// ==============================================
// EPAD Payments Agenda - Enums
// ==============================================

/**
 * Status do pagamento na agenda
 */
export enum PaymentStatus {
  /** Planejado - ainda não aprovado */
  PLANNED = 'PLANNED',
  /** Aprovado para pagamento */
  APPROVED = 'APPROVED',
  /** Pago */
  PAID = 'PAID',
  /** Vencido (due_date < hoje e não pago/cancelado) */
  OVERDUE = 'OVERDUE',
  /** Cancelado */
  CANCELED = 'CANCELED',
}

/**
 * Frequência de recorrência do acordo
 */
export enum Frequency {
  /** Mensal */
  MONTHLY = 'MONTHLY',
  /** Quinzenal */
  BIWEEKLY = 'BIWEEKLY',
  /** Semanal */
  WEEKLY = 'WEEKLY',
  /** Sob demanda (não recorrente) */
  AD_HOC = 'AD_HOC',
}

/**
 * Métodos de pagamento aceitos
 */
export enum PaymentMethod {
  PIX = 'PIX',
  BOLETO = 'BOLETO',
  TRANSFER = 'TRANSFER',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT = 'DEBIT',
  CHECK = 'CHECK',
  CASH = 'CASH',
  OTHER = 'OTHER',
}

/**
 * Categorias de fornecedor
 */
export enum SupplierCategory {
  MEDICAMENTOS = 'MEDICAMENTOS',
  MATERIAIS_HOSPITALARES = 'MATERIAIS_HOSPITALARES',
  NUTRICAO = 'NUTRICAO',
  EQUIPAMENTOS = 'EQUIPAMENTOS',
  SERVICOS = 'SERVICOS',
  ALUGUEL = 'ALUGUEL',
  TELECOM = 'TELECOM',
  MARKETING = 'MARKETING',
  CONTABILIDADE = 'CONTABILIDADE',
  LIMPEZA = 'LIMPEZA',
  ENERGIA = 'ENERGIA',
  OUTROS = 'OUTROS',
}
