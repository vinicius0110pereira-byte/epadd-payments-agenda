// ==============================================
// EPAD Payments Agenda - Entity Types
// ==============================================

import {
  PaymentStatus,
  Frequency,
  PaymentMethod,
  SupplierCategory,
} from './enums';

/**
 * Anexo de documento
 */
export interface Attachment {
  label: string;
  url: string;
}

// ==============================================
// SUPPLIER - Fornecedor
// ==============================================

export interface Supplier {
  /** UUID único */
  id: string;
  /** Nome do fornecedor */
  name: string;
  /** CNPJ (opcional) */
  cnpj?: string;
  /** Categoria do fornecedor */
  category: SupplierCategory;
  /** Nome do contato */
  contact_name?: string;
  /** Email do contato */
  contact_email?: string;
  /** Telefone do contato */
  contact_phone?: string;
  /** Observações gerais */
  notes?: string;
  /** Ativo */
  active: boolean;
  /** Data de criação */
  created_at: string; // ISO date string
  /** Data de atualização */
  updated_at: string; // ISO date string
}

export type SupplierCreate = Omit<Supplier, 'id' | 'created_at' | 'updated_at'>;
export type SupplierUpdate = Partial<SupplierCreate>;

// ==============================================
// AGREEMENT - Acordo/Contrato
// ==============================================

export interface Agreement {
  /** UUID único */
  id: string;
  /** ID do fornecedor */
  supplier_id: string;
  /** Título do acordo */
  title: string;
  /** Descrição */
  description?: string;
  /** Data de início */
  start_date: string; // ISO date string (YYYY-MM-DD)
  /** Data de término (opcional) */
  end_date?: string; // ISO date string (YYYY-MM-DD)
  /** Frequência de pagamento */
  frequency: Frequency;
  /**
   * Regra de vencimento:
   * - Número (1-31): dia fixo do mês
   * - String "15,30": múltiplos dias
   */
  due_rule: number | string;
  /** Valor esperado por pagamento (em centavos) */
  expected_value?: number;
  /** Centro de custo */
  cost_center?: string;
  /** Método de pagamento preferido */
  payment_method?: PaymentMethod;
  /** Notas de SLA */
  sla_notes?: string;
  /** Anexos */
  attachments?: Attachment[];
  /** Ativo */
  active: boolean;
  /** Data de criação */
  created_at: string;
  /** Data de atualização */
  updated_at: string;
}

export type AgreementCreate = Omit<Agreement, 'id' | 'created_at' | 'updated_at'>;
export type AgreementUpdate = Partial<AgreementCreate>;

// ==============================================
// PAYMENT - Pagamento (Agenda)
// ==============================================

export interface Payment {
  /** UUID único */
  id: string;
  /** ID do fornecedor */
  supplier_id: string;
  /** ID do acordo (opcional para pagamentos avulsos) */
  agreement_id?: string;
  /** Competência (YYYY-MM) */
  competence: string;
  /** Data de vencimento */
  due_date: string; // ISO date string (YYYY-MM-DD)
  /** Valor em centavos */
  amount: number;
  /** Status do pagamento */
  status: PaymentStatus;
  /** Data de pagamento efetivo */
  paid_date?: string; // ISO date string
  /** URL do comprovante */
  proof_url?: string;
  /** Centro de custo */
  cost_center?: string;
  /** Responsável pelo pagamento */
  owner?: string;
  /** Tags para categorização */
  tags?: string[];
  /** Observações */
  notes?: string;
  /** Data de criação */
  created_at: string;
  /** Data de atualização */
  updated_at: string;
}

export type PaymentCreate = Omit<Payment, 'id' | 'created_at' | 'updated_at'>;
export type PaymentUpdate = Partial<PaymentCreate>;

// ==============================================
// COMPOSITE TYPES
// ==============================================

/**
 * Payment com dados do fornecedor e acordo
 */
export interface PaymentWithRelations extends Payment {
  supplier?: Supplier;
  agreement?: Agreement;
}

/**
 * Agreement com dados do fornecedor
 */
export interface AgreementWithSupplier extends Agreement {
  supplier?: Supplier;
}

/**
 * Resumo de pagamentos por status
 */
export interface PaymentSummary {
  total_count: number;
  total_amount: number;
  by_status: Record<PaymentStatus, { count: number; amount: number }>;
}
