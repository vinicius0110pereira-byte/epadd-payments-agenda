import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  listPayments,
  updatePayment,
  deletePayment,
  createPayment,
  duplicatePayment,
  type PaymentFilters,
} from '@/lib/db';
import {
  PaymentStatus,
  formatCurrency,
  formatDate,
  currentCompetence,
  formatCompetence,
  reaisToCents,
  centsToReais,
} from '@epadd/shared';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  Copy,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, addMonths, subMonths } from 'date-fns';
import type { Payment, Supplier } from '@epadd/shared';

const statusConfig: Record<PaymentStatus, { label: string; icon: any; color: string; bg: string }> = {
  [PaymentStatus.PLANNED]: { label: 'Planejado', icon: Clock, color: 'text-gray-600', bg: 'bg-gray-100' },
  [PaymentStatus.APPROVED]: { label: 'Aprovado', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-100' },
  [PaymentStatus.PAID]: { label: 'Pago', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  [PaymentStatus.OVERDUE]: { label: 'Vencido', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  [PaymentStatus.CANCELED]: { label: 'Cancelado', icon: XCircle, color: 'text-gray-400', bg: 'bg-gray-100' },
};

interface PaymentForm {
  supplier_id: string;
  competence: string;
  due_date: string;
  amount: string;
  status: PaymentStatus;
  cost_center: string;
  notes: string;
}

const emptyForm: PaymentForm = {
  supplier_id: '',
  competence: currentCompetence(),
  due_date: format(new Date(), 'yyyy-MM-dd'),
  amount: '',
  status: PaymentStatus.PLANNED,
  cost_center: '',
  notes: '',
};

export function Payments() {
  const [competence, setCompetence] = useState(currentCompetence());
  const [filters, setFilters] = useState<PaymentFilters>({ competence });
  const [showFilters, setShowFilters] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentForm>(emptyForm);
  const [payments, setPayments] = useState<(Payment & { supplier?: Supplier })[]>([]);
  const [loading, setLoading] = useState(false);

  const suppliers = useLiveQuery(() => db.suppliers.toArray());

  // Load payments when filters change
  useEffect(() => {
    async function load() {
      setLoading(true);
      const list = await listPayments({ ...filters, competence });
      const supplierMap = new Map(suppliers?.map(s => [s.id, s]) || []);
      setPayments(list.map(p => ({ ...p, supplier: supplierMap.get(p.supplier_id) })));
      setLoading(false);
    }
    if (suppliers) load();
  }, [filters, competence, suppliers]);

  const changeMonth = (delta: number) => {
    const [year, month] = competence.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    const newDate = delta > 0 ? addMonths(date, 1) : subMonths(date, 1);
    setCompetence(format(newDate, 'yyyy-MM'));
  };

  const handleMarkPaid = async (id: string) => {
    await updatePayment(id, {
      status: PaymentStatus.PAID,
      paid_date: format(new Date(), 'yyyy-MM-dd'),
    });
    refreshPayments();
  };

  const handleApprove = async (id: string) => {
    await updatePayment(id, { status: PaymentStatus.APPROVED });
    refreshPayments();
  };

  const handleCancel = async (id: string) => {
    if (confirm('Cancelar este pagamento?')) {
      await updatePayment(id, { status: PaymentStatus.CANCELED });
      refreshPayments();
    }
  };

  const handleDuplicate = async (id: string) => {
    await duplicatePayment(id);
    refreshPayments();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Excluir permanentemente este pagamento?')) {
      await deletePayment(id);
      refreshPayments();
    }
  };

  const handleEdit = (payment: Payment) => {
    setForm({
      supplier_id: payment.supplier_id,
      competence: payment.competence,
      due_date: payment.due_date,
      amount: centsToReais(payment.amount).toFixed(2),
      status: payment.status as PaymentStatus,
      cost_center: payment.cost_center || '',
      notes: payment.notes || '',
    });
    setEditingId(payment.id);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      supplier_id: form.supplier_id,
      competence: form.competence,
      due_date: form.due_date,
      amount: reaisToCents(parseFloat(form.amount)),
      status: form.status,
      cost_center: form.cost_center || undefined,
      notes: form.notes || undefined,
    };

    if (editingId) {
      await updatePayment(editingId, data);
    } else {
      await createPayment(data);
    }

    resetForm();
    refreshPayments();
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const refreshPayments = async () => {
    const list = await listPayments({ ...filters, competence });
    const supplierMap = new Map(suppliers?.map(s => [s.id, s]) || []);
    setPayments(list.map(p => ({ ...p, supplier: supplierMap.get(p.supplier_id) })));
  };

  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalNotCanceled = payments
    .filter(p => p.status !== PaymentStatus.CANCELED)
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Pagamentos</h1>
        <div className="flex items-center gap-2">
          {/* Month navigation */}
          <div className="flex items-center gap-1 bg-white rounded-lg shadow-sm border px-1">
            <button
              onClick={() => changeMonth(-1)}
              className="p-2 hover:bg-gray-100 rounded"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-medium min-w-[100px] text-center text-sm">
              {formatCompetence(competence)}
            </span>
            <button
              onClick={() => changeMonth(1)}
              className="p-2 hover:bg-gray-100 rounded"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors',
              showFilters ? 'bg-primary text-white' : 'bg-white hover:bg-gray-50'
            )}
          >
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">Filtros</span>
          </button>

          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Novo</span>
          </button>
        </div>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fornecedor
              </label>
              <select
                value={filters.supplier_id || ''}
                onChange={(e) => setFilters({ ...filters, supplier_id: e.target.value || undefined })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="">Todos</option>
                {suppliers?.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={filters.status || 'ALL'}
                onChange={(e) => setFilters({
                  ...filters,
                  status: e.target.value === 'ALL' ? undefined : e.target.value as PaymentStatus
                })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary text-sm"
              >
                <option value="ALL">Todos</option>
                {Object.entries(statusConfig).map(([value, config]) => (
                  <option key={value} value={value}>{config.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Venc. De
              </label>
              <input
                type="date"
                value={filters.dueDateFrom || ''}
                onChange={(e) => setFilters({ ...filters, dueDateFrom: e.target.value || undefined })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Venc. Até
              </label>
              <input
                type="date"
                value={filters.dueDateTo || ''}
                onChange={(e) => setFilters({ ...filters, dueDateTo: e.target.value || undefined })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setFilters({ competence })}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Limpar filtros
            </button>
          </div>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Editar Pagamento' : 'Novo Pagamento'}
              </h2>
              <button onClick={resetForm} className="p-1 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fornecedor *
                </label>
                <select
                  required
                  value={form.supplier_id}
                  onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                >
                  <option value="">Selecione...</option>
                  {suppliers?.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Competência *
                  </label>
                  <input
                    type="month"
                    required
                    value={form.competence}
                    onChange={(e) => setForm({ ...form, competence: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vencimento *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                    placeholder="0,00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as PaymentStatus })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  >
                    {Object.entries(statusConfig).map(([value, config]) => (
                      <option key={value} value={value}>{config.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Centro de Custo
                </label>
                <input
                  type="text"
                  value={form.cost_center}
                  onChange={(e) => setForm({ ...form, cost_center: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Observações
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                >
                  {editingId ? 'Salvar' : 'Criar'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="bg-white rounded-lg shadow-sm border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-gray-600">
          {payments.length} pagamentos encontrados
        </span>
        <div className="flex gap-4 text-sm">
          <span>
            Total: <strong>{formatCurrency(total)}</strong>
          </span>
          <span className="text-gray-400">|</span>
          <span>
            Sem cancelados: <strong className="text-green-600">{formatCurrency(totalNotCanceled)}</strong>
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Fornecedor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Vencimento
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Valor
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Centro Custo
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    Carregando...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    Nenhum pagamento encontrado
                  </td>
                </tr>
              ) : (
                payments.map((payment) => {
                  const config = statusConfig[payment.status as PaymentStatus];
                  const Icon = config?.icon || Clock;
                  const canMarkPaid = payment.status === PaymentStatus.APPROVED ||
                                      payment.status === PaymentStatus.OVERDUE;
                  const canApprove = payment.status === PaymentStatus.PLANNED;
                  const canCancel = payment.status !== PaymentStatus.PAID &&
                                    payment.status !== PaymentStatus.CANCELED;

                  return (
                    <tr key={payment.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 truncate max-w-[200px]">
                          {payment.supplier?.name || 'Fornecedor'}
                        </div>
                        {payment.notes && (
                          <div className="text-xs text-gray-400 truncate max-w-[200px]">
                            {payment.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm">{formatDate(payment.due_date)}</div>
                        {payment.paid_date && (
                          <div className="text-xs text-green-600">
                            Pago: {formatDate(payment.paid_date)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold">{formatCurrency(payment.amount)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          'inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full',
                          config?.bg,
                          config?.color
                        )}>
                          <Icon className="h-3 w-3" />
                          {config?.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {payment.cost_center || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {canApprove && (
                            <button
                              onClick={() => handleApprove(payment.id)}
                              className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                              title="Aprovar"
                            >
                              Aprovar
                            </button>
                          )}
                          {canMarkPaid && (
                            <button
                              onClick={() => handleMarkPaid(payment.id)}
                              className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                              title="Marcar como Pago"
                            >
                              Pagar
                            </button>
                          )}
                          <button
                            onClick={() => handleEdit(payment)}
                            className="p-1 text-gray-400 hover:text-gray-600"
                            title="Editar"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDuplicate(payment.id)}
                            className="p-1 text-gray-400 hover:text-gray-600"
                            title="Duplicar"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          {canCancel && (
                            <button
                              onClick={() => handleCancel(payment.id)}
                              className="p-1 text-gray-400 hover:text-orange-500"
                              title="Cancelar"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(payment.id)}
                            className="p-1 text-gray-400 hover:text-red-500"
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
