// ==============================================
// EPAD Payments Agenda - Validation Schemas (Zod)
// ==============================================

import { z } from 'zod';
import {
  PaymentStatus,
  Frequency,
  PaymentMethod,
  SupplierCategory,
} from '../types/enums';

// ==============================================
// SUPPLIER SCHEMAS
// ==============================================

export const supplierCreateSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  cnpj: z.string().optional(),
  category: z.nativeEnum(SupplierCategory),
  contact_name: z.string().optional(),
  contact_email: z.string().email('Email inválido').optional().or(z.literal('')),
  contact_phone: z.string().optional(),
  notes: z.string().optional(),
  active: z.boolean().default(true),
});

export const supplierUpdateSchema = supplierCreateSchema.partial();

// ==============================================
// AGREEMENT SCHEMAS
// ==============================================

export const attachmentSchema = z.object({
  label: z.string().min(1),
  url: z.string().url('URL inválida'),
});

export const agreementCreateSchema = z.object({
  supplier_id: z.string().uuid('ID do fornecedor inválido'),
  title: z.string().min(2, 'Título deve ter pelo menos 2 caracteres'),
  description: z.string().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD').optional(),
  frequency: z.nativeEnum(Frequency),
  due_rule: z.union([
    z.number().int().min(1).max(31),
    z.string().regex(/^(\d{1,2})(,\d{1,2})*$/, 'Formato inválido (ex: 15 ou 15,30)'),
  ]),
  expected_value: z.number().int().min(0).optional(),
  cost_center: z.string().optional(),
  payment_method: z.nativeEnum(PaymentMethod).optional(),
  sla_notes: z.string().optional(),
  attachments: z.array(attachmentSchema).optional(),
  active: z.boolean().default(true),
});

export const agreementUpdateSchema = agreementCreateSchema.partial();

// ==============================================
// PAYMENT SCHEMAS
// ==============================================

export const paymentCreateSchema = z.object({
  supplier_id: z.string().uuid('ID do fornecedor inválido'),
  agreement_id: z.string().uuid('ID do acordo inválido').optional(),
  competence: z.string().regex(/^\d{4}-\d{2}$/, 'Competência deve ser YYYY-MM'),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD'),
  amount: z.number().int().min(1, 'Valor deve ser maior que zero'),
  status: z.nativeEnum(PaymentStatus).default(PaymentStatus.PLANNED),
  paid_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  proof_url: z.string().url('URL inválida').optional().or(z.literal('')),
  owner: z.string().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

export const paymentUpdateSchema = paymentCreateSchema.partial();

// ==============================================
// GENERATE PAYMENTS SCHEMA
// ==============================================

export const generatePaymentsSchema = z.object({
  agreement_id: z.string().uuid('ID do acordo inválido'),
  start_month: z.string().regex(/^\d{4}-\d{2}$/, 'Mês deve ser YYYY-MM'),
  num_months: z.number().int().min(1).max(24, 'Máximo 24 meses'),
});

// ==============================================
// TYPE INFERENCE
// ==============================================

export type SupplierCreateInput = z.infer<typeof supplierCreateSchema>;
export type SupplierUpdateInput = z.infer<typeof supplierUpdateSchema>;
export type AgreementCreateInput = z.infer<typeof agreementCreateSchema>;
export type AgreementUpdateInput = z.infer<typeof agreementUpdateSchema>;
export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>;
export type PaymentUpdateInput = z.infer<typeof paymentUpdateSchema>;
export type GeneratePaymentsInput = z.infer<typeof generatePaymentsSchema>;
