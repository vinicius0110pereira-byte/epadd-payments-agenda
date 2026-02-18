import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  createAgreement,
  updateAgreement,
  deleteAgreement,
  generatePaymentsFromAgreement,
} from '@/lib/db';
import {
  Frequency,
  PaymentMethod,
  formatCurrency,
  currentCompetence,
  formatDate,
  centsToReais,
  reaisToCents,
} from '@epadd/shared';
import {
  Plus,
  Trash2,
  FileText,
  PlayCircle,
  Pencil,
  X,
  Calendar,
  CheckCircle,
} from 'lucide-react';
import type { Agreement } from '@epadd/shared';

const frequencyLabels: Record<Frequency, string> = {
  [Frequency.MONTHLY]: 'Mensal',
  [Frequency.BIWEEKLY]: 'Quinzenal',
  [Frequency.WEEKLY]: 'Semanal',
  [Frequency.AD_HOC]: 'Avulso',
};

interface AgreementForm {
  supplier_id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  frequency: Frequency;
  due_rule: string;
  expected_value: string;
  cost_center: string;
  payment_method: PaymentMethod;
}

const emptyForm: AgreementForm = {
  supplier_id: '',
  title: '',
  description: '',
  start_date: '',
  end_date: '',
  frequency: Frequency.MONTHLY,
  due_rule: '10',
  expected_value: '',
  cost_center: '',
  payment_method: PaymentMethod.PIX,
};

export function Agreements() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AgreementForm>(emptyForm);
  const [showGenerate, setShowGenerate] = useState<string | null>(null);
  const [generateMonths, setGenerateMonths] = useState('6');
  const [generateStartMonth, setGenerateStartMonth] = useState(currentCompetence());
  const [generating, setGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<{ created: number; skipped: number } | null>(null);

  const suppliers = useLiveQuery(() => db.suppliers.toArray());
  const agreements = useLiveQuery(async () => {
    const list = await db.agreements.toArray();
    const supplierMap = new Map(suppliers?.map(s => [s.id, s]));
    return list.map(a => ({
      ...a,
      supplier: supplierMap.get(a.supplier_id),
    }));
  }, [suppliers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      supplier_id: form.supplier_id,
      title: form.title,
      description: form.description || undefined,
      start_date: form.start_date,
      end_date: form.end_date || undefined,
      frequency: form.frequency,
      due_rule: form.due_rule.includes(',')
        ? form.due_rule
        : parseInt(form.due_rule),
      expected_value: form.expected_value
        ? reaisToCents(parseFloat(form.expected_value))
        : undefined,
      cost_center: form.cost_center || undefined,
      payment_method: form.payment_method,
      active: true,
    };

    if (editingId) {
      await updateAgreement(editingId, data);
    } else {
      await createAgreement(data);
    }

    resetForm();
  };

  const handleEdit = (agreement: Agreement) => {
    setForm({
      supplier_id: agreement.supplier_id,
      title: agreement.title,
      description: agreement.description || '',
      start_date: agreement.start_date,
      end_date: agreement.end_date || '',
      frequency: agreement.frequency as Frequency,
      due_rule: String(agreement.due_rule),
      expected_value: agreement.expected_value
        ? centsToReais(agreement.expected_value).toFixed(2)
        : '',
      cost_center: agreement.cost_center || '',
      payment_method: (agreement.payment_method as PaymentMethod) || PaymentMethod.PIX,
    });
    setEditingId(agreement.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Excluir este acordo?')) {
      await deleteAgreement(id);
    }
  };

  const handleGenerate = async (agreementId: string) => {
    setGenerating(true);
    setGenerateResult(null);
    try {
      const result = await generatePaymentsFromAgreement(
        agreementId,
        generateStartMonth,
        parseInt(generateMonths)
      );
      setGenerateResult({ created: result.created.length, skipped: result.skipped });
    } catch (e: any) {
      alert(`Erro: ${e.message}`);
    }
    setGenerating(false);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const closeGenerate = () => {
    setShowGenerate(null);
    setGenerateResult(null);
    setGenerateMonths('6');
    setGenerateStartMonth(currentCompetence());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Acordos</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Novo Acordo
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingId ? 'Editar Acordo' : 'Novo Acordo'}
              </h2>
              <button onClick={resetForm} className="p-1 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Título *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data Início *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data Fim
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Frequência *
                  </label>
                  <select
                    value={form.frequency}
                    onChange={(e) => setForm({ ...form, frequency: e.target.value as Frequency })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  >
                    {Object.entries(frequencyLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dia(s) Vencimento *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 10 ou 15,30"
                    value={form.due_rule}
                    onChange={(e) => setForm({ ...form, due_rule: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Dia do mês (1-31) ou múltiplos dias separados por vírgula
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valor Esperado (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.expected_value}
                    onChange={(e) => setForm({ ...form, expected_value: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                    placeholder="0,00"
                  />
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
                    Método de Pagamento
                  </label>
                  <select
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value as PaymentMethod })}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                  >
                    {Object.values(PaymentMethod).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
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

      {/* Generate Modal */}
      {showGenerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold">Gerar Pagamentos</h2>
              <button onClick={closeGenerate} className="p-1 hover:bg-gray-100 rounded">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {generateResult ? (
                <div className="text-center py-4">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                  <p className="text-lg font-semibold text-gray-900">
                    {generateResult.created} pagamentos criados
                  </p>
                  {generateResult.skipped > 0 && (
                    <p className="text-sm text-gray-500">
                      ({generateResult.skipped} duplicados ignorados)
                    </p>
                  )}
                  <button
                    onClick={closeGenerate}
                    className="mt-4 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mês Inicial
                    </label>
                    <input
                      type="month"
                      value={generateStartMonth}
                      onChange={(e) => setGenerateStartMonth(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantidade de Meses
                    </label>
                    <select
                      value={generateMonths}
                      onChange={(e) => setGenerateMonths(e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary"
                    >
                      <option value="1">1 mês</option>
                      <option value="3">3 meses</option>
                      <option value="6">6 meses</option>
                      <option value="12">12 meses</option>
                      <option value="24">24 meses</option>
                    </select>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
                    <p>Os pagamentos serão gerados automaticamente com:</p>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>Status: Planejado</li>
                      <li>Valor e centro de custo do acordo</li>
                      <li>Datas conforme regra de vencimento</li>
                    </ul>
                    <p className="mt-2 text-xs text-gray-500">
                      Pagamentos duplicados (mesmo acordo + data) serão ignorados.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleGenerate(showGenerate)}
                      disabled={generating}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      {generating ? (
                        'Gerando...'
                      ) : (
                        <>
                          <PlayCircle className="h-4 w-4" />
                          Gerar Pagamentos
                        </>
                      )}
                    </button>
                    <button
                      onClick={closeGenerate}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="grid gap-4">
        {agreements?.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center text-gray-500">
            Nenhum acordo cadastrado
          </div>
        ) : (
          agreements?.map((agreement) => (
            <div
              key={agreement.id}
              className="bg-white rounded-lg shadow-sm border p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <FileText className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{agreement.title}</h3>
                    <p className="text-sm text-gray-500">
                      {agreement.supplier?.name || 'Fornecedor não encontrado'}
                    </p>
                    {agreement.description && (
                      <p className="text-sm text-gray-400 mt-1">{agreement.description}</p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {frequencyLabels[agreement.frequency as Frequency]}
                      </span>
                      <span>Dia {agreement.due_rule}</span>
                      {agreement.expected_value && (
                        <span className="font-medium">
                          {formatCurrency(agreement.expected_value)}
                        </span>
                      )}
                      {agreement.cost_center && (
                        <span className="text-gray-400">CC: {agreement.cost_center}</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Início: {formatDate(agreement.start_date)}
                      {agreement.end_date && ` • Fim: ${formatDate(agreement.end_date)}`}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 sm:flex-col">
                  <button
                    onClick={() => setShowGenerate(agreement.id)}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <PlayCircle className="h-4 w-4" />
                    Gerar Pagamentos
                  </button>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(agreement)}
                      className="p-1.5 text-gray-400 hover:text-primary hover:bg-gray-100 rounded"
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(agreement.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-gray-100 rounded"
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
