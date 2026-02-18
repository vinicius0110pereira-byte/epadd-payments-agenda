// ==============================================
// EPAD Payments Agenda - Date Utilities
// ==============================================

import {
  format,
  parseISO,
  addMonths,
  addWeeks,
  setDate,
  isBefore,
  startOfDay,
  endOfMonth,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Frequency } from '../types/enums';

/**
 * Formata data para exibição (DD/MM/YYYY)
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'dd/MM/yyyy', { locale: ptBR });
}

/**
 * Formata competência (YYYY-MM) para exibição (MMM/YYYY)
 */
export function formatCompetence(competence: string): string {
  const [year, month] = competence.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1, 1);
  return format(date, 'MMM/yyyy', { locale: ptBR });
}

/**
 * Retorna data atual no formato ISO (YYYY-MM-DD)
 */
export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/**
 * Retorna competência atual (YYYY-MM)
 */
export function currentCompetence(): string {
  return format(new Date(), 'yyyy-MM');
}

/**
 * Verifica se uma data está vencida
 */
export function isOverdue(dueDate: string): boolean {
  const due = startOfDay(parseISO(dueDate));
  const today = startOfDay(new Date());
  return isBefore(due, today);
}

/**
 * Gera datas de vencimento baseado no acordo
 */
export function generateDueDates(
  startMonth: string,
  numMonths: number,
  frequency: Frequency,
  dueRule: number | string
): string[] {
  const dates: string[] = [];
  const [year, month] = startMonth.split('-').map(Number);
  let baseDate = new Date(year, month - 1, 1);

  for (let i = 0; i < numMonths; i++) {
    if (frequency === Frequency.MONTHLY) {
      // Mensal: usa o dia da regra
      const days = typeof dueRule === 'string'
        ? dueRule.split(',').map(Number)
        : [dueRule];

      for (const day of days) {
        const lastDay = endOfMonth(baseDate).getDate();
        const actualDay = Math.min(day, lastDay);
        const dueDate = setDate(baseDate, actualDay);
        dates.push(format(dueDate, 'yyyy-MM-dd'));
      }
      baseDate = addMonths(baseDate, 1);

    } else if (frequency === Frequency.BIWEEKLY) {
      // Quinzenal: dias 1 e 15
      dates.push(format(setDate(baseDate, 1), 'yyyy-MM-dd'));
      dates.push(format(setDate(baseDate, 15), 'yyyy-MM-dd'));
      baseDate = addMonths(baseDate, 1);

    } else if (frequency === Frequency.WEEKLY) {
      // Semanal: 4 semanas por mês
      for (let w = 0; w < 4; w++) {
        const weekDate = addWeeks(baseDate, w);
        const day = typeof dueRule === 'number' ? dueRule : 1;
        dates.push(format(setDate(weekDate, Math.min(day, 28)), 'yyyy-MM-dd'));
      }
      baseDate = addMonths(baseDate, 1);

    } else if (frequency === Frequency.AD_HOC) {
      // Ad-hoc: apenas uma data
      const day = typeof dueRule === 'number' ? dueRule : 1;
      const lastDay = endOfMonth(baseDate).getDate();
      dates.push(format(setDate(baseDate, Math.min(day, lastDay)), 'yyyy-MM-dd'));
      break; // Ad-hoc não repete
    }
  }

  return dates;
}

/**
 * Extrai competência de uma data (YYYY-MM)
 */
export function getCompetence(date: string): string {
  return date.substring(0, 7);
}
