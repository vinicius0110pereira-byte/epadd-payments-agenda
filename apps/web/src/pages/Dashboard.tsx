import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import {
  db,
  getDashboardStats,
  getUpcomingPayments,
  updateOverduePayments,
  type DashboardStats,
} from '@/lib/db';
import {
  PaymentStatus,
  formatCurrency,
  currentCompetence,
  formatCompetence,
  formatDate,
} from '@epadd/shared';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ArrowRight,
  Building2,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Payment, Supplier } from '@epadd/shared';

const statusConfig: Record<PaymentStatus, { label: string; icon: any; color: string; bg: string }> = {
  [PaymentStatus.PLANNED]: { label: 'Planejados', icon: Clock, color: 'text-gray-600', bg: 'bg-gray-100' },
  [PaymentStatus.APPROVED]: { label: 'Aprovados', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-100' },
  [PaymentStatus.PAID]: { label: 'Pagos', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100' },
  [PaymentStatus.OVERDUE]: { label: 'Vencidos', icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-100' },
  [PaymentStatus.CANCELED]: { label: 'Cancelados', icon: XCircle, color: 'text-gray-400', bg: 'bg-gray-50' },
};

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcoming, setUpcoming] = useState<(Payment & { supplier?: Supplier })[]>([]);
  const [overdueUpdated, setOverdueUpdated] = useState(0);
  const competence = currentCompetence();

  const suppliers = useLiveQuery(() => db.suppliers.toArray());
  const supplierCount = useLiveQuery(() => db.suppliers.count());
  const agreementCount = useLiveQuery(() => db.agreements.count());

  useEffect(() => {
    async function loadData() {
      // Update overdue payments
      const updated = await updateOverduePayments();
      setOverdueUpdated(updated);

      // Load stats
      const dashStats = await getDashboardStats(competence);
      setStats(dashStats);

      // Load upcoming with supplier names
      const upcomingPayments = await getUpcomingPayments(7);
      const supplierMap = new Map(suppliers?.map(s => [s.id, s]) || []);
      setUpcoming(upcomingPayments.map(p => ({
        ...p,
        supplier: supplierMap.get(p.supplier_id),
      })));
    }

    if (suppliers) {
      loadData();
    }
  }, [competence, suppliers]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">
            Competência: {formatCompetence(competence)}
          </p>
        </div>
        <Link
          to="/payments"
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          Ver Pagamentos
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Alert for overdue updates */}
      {overdueUpdated > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-600" />
          <p className="text-yellow-800">
            {overdueUpdated} pagamento(s) foram marcados como vencidos automaticamente.
          </p>
        </div>
      )}

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Próximos 7 dias */}
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-xl">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Próx. 7 dias</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.next7Days.count || 0}
              </p>
              <p className="text-sm text-gray-500">
                {formatCurrency(stats?.next7Days.amount || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Próximos 30 dias */}
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-100 rounded-xl">
              <CalendarDays className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Próx. 30 dias</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.next30Days.count || 0}
              </p>
              <p className="text-sm text-gray-500">
                {formatCurrency(stats?.next30Days.amount || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Vencidos */}
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-red-100 rounded-xl">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Vencidos</p>
              <p className="text-2xl font-bold text-red-600">
                {stats?.overdue.count || 0}
              </p>
              <p className="text-sm text-red-500">
                {formatCurrency(stats?.overdue.amount || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Total do Mês */}
        <div className="bg-white rounded-xl shadow-sm border p-5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-xl">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Total do Mês</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.monthTotal.count || 0}
              </p>
              <p className="text-sm text-green-600 font-medium">
                {formatCurrency(stats?.monthTotal.amount || 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Two columns layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming payments */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border">
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Próximos Vencimentos (7 dias)</h2>
            <Link
              to="/payments"
              className="text-sm text-primary hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <div className="divide-y">
            {upcoming.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                Nenhum pagamento nos próximos 7 dias
              </div>
            ) : (
              upcoming.slice(0, 5).map((payment) => {
                const config = statusConfig[payment.status as PaymentStatus];
                const Icon = config?.icon || Clock;
                return (
                  <div key={payment.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                    <div className={cn('p-2 rounded-lg', config?.bg || 'bg-gray-100')}>
                      <Icon className={cn('h-4 w-4', config?.color || 'text-gray-600')} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {payment.supplier?.name || 'Fornecedor'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Venc: {formatDate(payment.due_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatCurrency(payment.amount)}
                      </p>
                      <span className={cn(
                        'text-xs px-2 py-0.5 rounded-full',
                        config?.bg,
                        config?.color
                      )}>
                        {config?.label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Side stats */}
        <div className="space-y-4">
          {/* Resumo geral */}
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Resumo Geral</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <Building2 className="h-4 w-4" />
                  <span>Fornecedores</span>
                </div>
                <span className="font-semibold">{supplierCount || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <FileText className="h-4 w-4" />
                  <span>Acordos</span>
                </div>
                <span className="font-semibold">{agreementCount || 0}</span>
              </div>
            </div>
          </div>

          {/* Por status */}
          <div className="bg-white rounded-xl shadow-sm border p-4">
            <h3 className="font-semibold text-gray-900 mb-4">Por Status (Mês)</h3>
            <div className="space-y-3">
              {Object.entries(statusConfig).map(([status, config]) => {
                const data = stats?.byStatus[status as PaymentStatus];
                const Icon = config.icon;
                return (
                  <div key={status} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn('p-1.5 rounded', config.bg)}>
                        <Icon className={cn('h-3 w-3', config.color)} />
                      </div>
                      <span className="text-sm text-gray-600">{config.label}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-sm">{data?.count || 0}</span>
                      <span className="text-xs text-gray-400 ml-1">
                        ({formatCurrency(data?.amount || 0)})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
