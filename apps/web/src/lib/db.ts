// ==============================================
// EPAD Payments Agenda - IndexedDB via Dexie.js
// ==============================================

import Dexie, { Table } from 'dexie';
import type { Supplier, Agreement, Payment } from '@epadd/shared';
import { generateDueDates, getCompetence } from '@epadd/shared';
import { PaymentStatus, Frequency, SupplierCategory, PaymentMethod } from '@epadd/shared';
import { format, addDays } from 'date-fns';

export class EpadDatabase extends Dexie {
  suppliers!: Table<Supplier, string>;
  agreements!: Table<Agreement, string>;
  payments!: Table<Payment, string>;

  constructor() {
    super('EpadPaymentsDB');

    this.version(1).stores({
      suppliers: 'id, name, category, active',
      agreements: 'id, supplier_id, title, frequency, active, start_date',
      payments: 'id, supplier_id, agreement_id, competence, due_date, status, [agreement_id+due_date]',
    });
  }
}

export const db = new EpadDatabase();

// ==============================================
// SUPPLIER OPERATIONS
// ==============================================

export async function createSupplier(data: Omit<Supplier, 'id' | 'created_at' | 'updated_at'>): Promise<Supplier> {
  const now = new Date().toISOString();
  const supplier: Supplier = {
    ...data,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  await db.suppliers.add(supplier);
  return supplier;
}

export async function updateSupplier(id: string, data: Partial<Supplier>): Promise<void> {
  await db.suppliers.update(id, {
    ...data,
    updated_at: new Date().toISOString(),
  });
}

export async function deleteSupplier(id: string): Promise<void> {
  await db.suppliers.delete(id);
}

export async function getSupplier(id: string): Promise<Supplier | undefined> {
  return db.suppliers.get(id);
}

export async function listSuppliers(activeOnly = false): Promise<Supplier[]> {
  if (activeOnly) {
    return db.suppliers.filter(s => s.active === true).toArray();
  }
  return db.suppliers.toArray();
}

// ==============================================
// AGREEMENT OPERATIONS
// ==============================================

export async function createAgreement(data: Omit<Agreement, 'id' | 'created_at' | 'updated_at'>): Promise<Agreement> {
  const now = new Date().toISOString();
  const agreement: Agreement = {
    ...data,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  await db.agreements.add(agreement);
  return agreement;
}

export async function updateAgreement(id: string, data: Partial<Agreement>): Promise<void> {
  await db.agreements.update(id, {
    ...data,
    updated_at: new Date().toISOString(),
  });
}

export async function deleteAgreement(id: string): Promise<void> {
  await db.agreements.delete(id);
}

export async function getAgreement(id: string): Promise<Agreement | undefined> {
  return db.agreements.get(id);
}

export async function listAgreements(supplierId?: string): Promise<Agreement[]> {
  if (supplierId) {
    return db.agreements.where('supplier_id').equals(supplierId).toArray();
  }
  return db.agreements.toArray();
}

// ==============================================
// PAYMENT OPERATIONS
// ==============================================

export async function createPayment(data: Omit<Payment, 'id' | 'created_at' | 'updated_at'>): Promise<Payment> {
  // Verificar unicidade (agreement_id + due_date)
  if (data.agreement_id) {
    const existing = await db.payments
      .where('[agreement_id+due_date]')
      .equals([data.agreement_id, data.due_date])
      .first();

    if (existing) {
      throw new Error(`Pagamento já existe para este acordo na data ${data.due_date}`);
    }
  }

  const now = new Date().toISOString();
  const payment: Payment = {
    ...data,
    id: crypto.randomUUID(),
    created_at: now,
    updated_at: now,
  };
  await db.payments.add(payment);
  return payment;
}

export async function updatePayment(id: string, data: Partial<Payment>): Promise<void> {
  await db.payments.update(id, {
    ...data,
    updated_at: new Date().toISOString(),
  });
}

export async function deletePayment(id: string): Promise<void> {
  await db.payments.delete(id);
}

export async function getPayment(id: string): Promise<Payment | undefined> {
  return db.payments.get(id);
}

export interface PaymentFilters {
  competence?: string;
  status?: PaymentStatus | 'ALL';
  supplier_id?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  cost_center?: string;
}

export async function listPayments(filters?: PaymentFilters): Promise<Payment[]> {
  let payments = await db.payments.toArray();

  if (filters) {
    payments = payments.filter(p => {
      if (filters.competence && p.competence !== filters.competence) return false;
      if (filters.status && filters.status !== 'ALL' && p.status !== filters.status) return false;
      if (filters.supplier_id && p.supplier_id !== filters.supplier_id) return false;
      if (filters.dueDateFrom && p.due_date < filters.dueDateFrom) return false;
      if (filters.dueDateTo && p.due_date > filters.dueDateTo) return false;
      return true;
    });
  }

  return payments.sort((a, b) => a.due_date.localeCompare(b.due_date));
}

export async function duplicatePayment(id: string): Promise<Payment> {
  const original = await getPayment(id);
  if (!original) throw new Error('Pagamento não encontrado');

  const { id: _, created_at, updated_at, ...data } = original;
  return createPayment({
    ...data,
    status: PaymentStatus.PLANNED,
    paid_date: undefined,
    proof_url: undefined,
    notes: `Cópia de pagamento anterior`,
  });
}

// ==============================================
// DASHBOARD QUERIES
// ==============================================

export interface DashboardStats {
  next7Days: { count: number; amount: number };
  next30Days: { count: number; amount: number };
  overdue: { count: number; amount: number };
  monthTotal: { count: number; amount: number };
  byStatus: Record<PaymentStatus, { count: number; amount: number }>;
}

export async function getDashboardStats(competence: string): Promise<DashboardStats> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const in7Days = format(addDays(new Date(), 7), 'yyyy-MM-dd');
  const in30Days = format(addDays(new Date(), 30), 'yyyy-MM-dd');

  const allPayments = await db.payments.toArray();

  const stats: DashboardStats = {
    next7Days: { count: 0, amount: 0 },
    next30Days: { count: 0, amount: 0 },
    overdue: { count: 0, amount: 0 },
    monthTotal: { count: 0, amount: 0 },
    byStatus: {
      [PaymentStatus.PLANNED]: { count: 0, amount: 0 },
      [PaymentStatus.APPROVED]: { count: 0, amount: 0 },
      [PaymentStatus.PAID]: { count: 0, amount: 0 },
      [PaymentStatus.OVERDUE]: { count: 0, amount: 0 },
      [PaymentStatus.CANCELED]: { count: 0, amount: 0 },
    },
  };

  for (const p of allPayments) {
    // Mês atual
    if (p.competence === competence) {
      stats.monthTotal.count++;
      stats.monthTotal.amount += p.amount;

      // Por status
      if (stats.byStatus[p.status as PaymentStatus]) {
        stats.byStatus[p.status as PaymentStatus].count++;
        stats.byStatus[p.status as PaymentStatus].amount += p.amount;
      }
    }

    // Próximos 7 dias (não pagos)
    if (p.due_date >= today && p.due_date <= in7Days &&
        p.status !== PaymentStatus.PAID && p.status !== PaymentStatus.CANCELED) {
      stats.next7Days.count++;
      stats.next7Days.amount += p.amount;
    }

    // Próximos 30 dias (não pagos)
    if (p.due_date >= today && p.due_date <= in30Days &&
        p.status !== PaymentStatus.PAID && p.status !== PaymentStatus.CANCELED) {
      stats.next30Days.count++;
      stats.next30Days.amount += p.amount;
    }

    // Vencidos
    if (p.status === PaymentStatus.OVERDUE ||
        (p.due_date < today && p.status !== PaymentStatus.PAID && p.status !== PaymentStatus.CANCELED)) {
      stats.overdue.count++;
      stats.overdue.amount += p.amount;
    }
  }

  return stats;
}

export async function getUpcomingPayments(days: number = 7): Promise<Payment[]> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const endDate = format(addDays(new Date(), days), 'yyyy-MM-dd');

  const payments = await db.payments.toArray();
  return payments
    .filter(p =>
      p.due_date >= today &&
      p.due_date <= endDate &&
      p.status !== PaymentStatus.PAID &&
      p.status !== PaymentStatus.CANCELED
    )
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
}

// ==============================================
// GENERATE PAYMENTS FROM AGREEMENT
// ==============================================

export async function generatePaymentsFromAgreement(
  agreementId: string,
  startMonth: string,
  numMonths: number
): Promise<{ created: Payment[]; skipped: number }> {
  const agreement = await getAgreement(agreementId);
  if (!agreement) {
    throw new Error('Acordo não encontrado');
  }

  const dueDates = generateDueDates(
    startMonth,
    numMonths,
    agreement.frequency as Frequency,
    agreement.due_rule
  );

  const created: Payment[] = [];
  let skipped = 0;

  for (const dueDate of dueDates) {
    try {
      const payment = await createPayment({
        supplier_id: agreement.supplier_id,
        agreement_id: agreementId,
        competence: getCompetence(dueDate),
        due_date: dueDate,
        amount: agreement.expected_value || 0,
        status: PaymentStatus.PLANNED,
        cost_center: agreement.cost_center,
      });
      created.push(payment);
    } catch (e) {
      skipped++;
    }
  }

  return { created, skipped };
}

// ==============================================
// UPDATE OVERDUE STATUS
// ==============================================

export async function updateOverduePayments(): Promise<number> {
  const today = format(new Date(), 'yyyy-MM-dd');
  const payments = await db.payments.toArray();

  let count = 0;
  for (const payment of payments) {
    if (payment.due_date < today &&
        (payment.status === PaymentStatus.PLANNED || payment.status === PaymentStatus.APPROVED)) {
      await updatePayment(payment.id, { status: PaymentStatus.OVERDUE });
      count++;
    }
  }

  return count;
}

// ==============================================
// EXPORT / IMPORT
// ==============================================

export interface ExportData {
  version: string;
  exportedAt: string;
  suppliers: Supplier[];
  agreements: Agreement[];
  payments: Payment[];
}

export async function exportAllData(): Promise<ExportData> {
  const [suppliers, agreements, payments] = await Promise.all([
    db.suppliers.toArray(),
    db.agreements.toArray(),
    db.payments.toArray(),
  ]);

  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    suppliers,
    agreements,
    payments,
  };
}

export async function exportPaymentsCSV(filters?: PaymentFilters): Promise<string> {
  const payments = await listPayments(filters);
  const suppliers = await db.suppliers.toArray();
  const supplierMap = new Map(suppliers.map(s => [s.id, s.name]));

  const headers = [
    'ID',
    'Fornecedor',
    'Competência',
    'Vencimento',
    'Valor',
    'Status',
    'Data Pagamento',
    'Centro de Custo',
    'Observações'
  ];

  const rows = payments.map(p => [
    p.id,
    supplierMap.get(p.supplier_id) || '',
    p.competence,
    p.due_date,
    (p.amount / 100).toFixed(2).replace('.', ','),
    p.status,
    p.paid_date || '',
    p.cost_center || '',
    (p.notes || '').replace(/"/g, '""'),
  ]);

  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(';'))
  ].join('\n');

  return csvContent;
}

export type ImportMode = 'merge' | 'replace';

export async function importData(data: ExportData, mode: ImportMode): Promise<{
  suppliers: number;
  agreements: number;
  payments: number;
}> {
  const stats = { suppliers: 0, agreements: 0, payments: 0 };

  if (mode === 'replace') {
    await db.payments.clear();
    await db.agreements.clear();
    await db.suppliers.clear();
  }

  // Import suppliers - using put() for upsert behavior
  for (const supplier of data.suppliers) {
    if (mode === 'merge') {
      await db.suppliers.put(supplier);
    } else {
      await db.suppliers.add(supplier);
    }
    stats.suppliers++;
  }

  // Import agreements - using put() for upsert behavior
  for (const agreement of data.agreements) {
    if (mode === 'merge') {
      await db.agreements.put(agreement);
    } else {
      await db.agreements.add(agreement);
    }
    stats.agreements++;
  }

  // Import payments - using put() for upsert behavior
  for (const payment of data.payments) {
    if (mode === 'merge') {
      await db.payments.put(payment);
    } else {
      await db.payments.add(payment);
    }
    stats.payments++;
  }

  return stats;
}

// ==============================================
// SEED DATA
// ==============================================

export async function seedDemoData(): Promise<void> {
  const existingSuppliers = await db.suppliers.count();
  if (existingSuppliers > 0) {
    console.log('Database already has data, skipping seed');
    return;
  }

  const now = new Date().toISOString();
  const today = format(new Date(), 'yyyy-MM-dd');
  const currentMonth = format(new Date(), 'yyyy-MM');

  // Suppliers
  const suppliers: Supplier[] = [
    {
      id: 'sup-001',
      name: 'Safepill Home Care',
      cnpj: '12.345.678/0001-90',
      category: SupplierCategory.MEDICAMENTOS,
      contact_name: 'Maria Silva',
      contact_email: 'contato@safepill.com.br',
      contact_phone: '(11) 99999-1111',
      notes: 'Medicamentos manipulados',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'sup-002',
      name: 'Elo Nutrição',
      cnpj: '23.456.789/0001-01',
      category: SupplierCategory.NUTRICAO,
      contact_name: 'João Santos',
      contact_email: 'comercial@elonutricao.com.br',
      contact_phone: '(11) 99999-2222',
      notes: 'Nutrição enteral',
      active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  // Agreements
  const agreements: Agreement[] = [
    {
      id: 'agr-001',
      supplier_id: 'sup-001',
      title: 'Contrato Mensal Medicamentos',
      description: 'Fornecimento mensal de medicamentos manipulados',
      start_date: '2026-01-01',
      frequency: Frequency.MONTHLY,
      due_rule: 10,
      expected_value: 692000, // R$ 6.920,00
      payment_method: PaymentMethod.BOLETO,
      cost_center: 'MEDICAMENTOS',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'agr-002',
      supplier_id: 'sup-002',
      title: 'Contrato Nutrição Enteral',
      description: 'Fornecimento mensal de nutrição enteral',
      start_date: '2026-01-01',
      frequency: Frequency.MONTHLY,
      due_rule: 5,
      expected_value: 409600, // R$ 4.096,00
      payment_method: PaymentMethod.PIX,
      cost_center: 'NUTRICAO',
      active: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'agr-003',
      supplier_id: 'sup-001',
      title: 'Acordo Quinzenal Especial',
      description: 'Medicamentos especiais',
      start_date: '2026-01-01',
      frequency: Frequency.BIWEEKLY,
      due_rule: '1,15',
      expected_value: 150000, // R$ 1.500,00
      payment_method: PaymentMethod.PIX,
      cost_center: 'MEDICAMENTOS',
      active: true,
      created_at: now,
      updated_at: now,
    },
  ];

  // Payments
  const payments: Payment[] = [
    // Pagamentos do mês atual
    {
      id: 'pay-001',
      supplier_id: 'sup-001',
      agreement_id: 'agr-001',
      competence: currentMonth,
      due_date: format(addDays(new Date(), -5), 'yyyy-MM-dd'),
      amount: 692000,
      status: PaymentStatus.PAID,
      paid_date: format(addDays(new Date(), -4), 'yyyy-MM-dd'),
      cost_center: 'MEDICAMENTOS',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-002',
      supplier_id: 'sup-002',
      agreement_id: 'agr-002',
      competence: currentMonth,
      due_date: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
      amount: 409600,
      status: PaymentStatus.APPROVED,
      cost_center: 'NUTRICAO',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-003',
      supplier_id: 'sup-001',
      agreement_id: 'agr-003',
      competence: currentMonth,
      due_date: format(addDays(new Date(), 7), 'yyyy-MM-dd'),
      amount: 150000,
      status: PaymentStatus.PLANNED,
      cost_center: 'MEDICAMENTOS',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-004',
      supplier_id: 'sup-002',
      competence: currentMonth,
      due_date: format(addDays(new Date(), -10), 'yyyy-MM-dd'),
      amount: 85000,
      status: PaymentStatus.OVERDUE,
      cost_center: 'NUTRICAO',
      notes: 'Pagamento avulso - material extra',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-005',
      supplier_id: 'sup-001',
      agreement_id: 'agr-001',
      competence: currentMonth,
      due_date: format(addDays(new Date(), 15), 'yyyy-MM-dd'),
      amount: 320000,
      status: PaymentStatus.PLANNED,
      cost_center: 'MEDICAMENTOS',
      created_at: now,
      updated_at: now,
    },
    // Próximo mês
    {
      id: 'pay-006',
      supplier_id: 'sup-001',
      agreement_id: 'agr-001',
      competence: format(addDays(new Date(), 35), 'yyyy-MM'),
      due_date: format(addDays(new Date(), 35), 'yyyy-MM-dd'),
      amount: 692000,
      status: PaymentStatus.PLANNED,
      cost_center: 'MEDICAMENTOS',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-007',
      supplier_id: 'sup-002',
      agreement_id: 'agr-002',
      competence: format(addDays(new Date(), 35), 'yyyy-MM'),
      due_date: format(addDays(new Date(), 33), 'yyyy-MM-dd'),
      amount: 409600,
      status: PaymentStatus.PLANNED,
      cost_center: 'NUTRICAO',
      created_at: now,
      updated_at: now,
    },
    // Cancelado
    {
      id: 'pay-008',
      supplier_id: 'sup-001',
      competence: currentMonth,
      due_date: today,
      amount: 50000,
      status: PaymentStatus.CANCELED,
      notes: 'Cancelado - pedido duplicado',
      created_at: now,
      updated_at: now,
    },
    // Mais pagamentos para o mês
    {
      id: 'pay-009',
      supplier_id: 'sup-002',
      competence: currentMonth,
      due_date: format(addDays(new Date(), 20), 'yyyy-MM-dd'),
      amount: 175000,
      status: PaymentStatus.PLANNED,
      cost_center: 'NUTRICAO',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pay-010',
      supplier_id: 'sup-001',
      competence: currentMonth,
      due_date: format(addDays(new Date(), 25), 'yyyy-MM-dd'),
      amount: 230000,
      status: PaymentStatus.PLANNED,
      cost_center: 'MEDICAMENTOS',
      created_at: now,
      updated_at: now,
    },
  ];

  await db.suppliers.bulkAdd(suppliers);
  await db.agreements.bulkAdd(agreements);
  await db.payments.bulkAdd(payments);

  console.log('Demo data seeded successfully!');
}

// Auto-seed on first load
seedDemoData().catch(console.error);
