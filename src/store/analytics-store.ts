import { create } from 'zustand';
import { Bale } from './bales-store';
import { Delivery } from './deliveries-store';
import { differenceInDays, startOfMonth, endOfMonth, format, subMonths } from 'date-fns';

export interface ConsumptionPeriod {
  startDate: Date;
  endDate: Date;
  balesConsumed: number;
  daysInPeriod: number;
  dailyRate: number;
  monthlyRate: number;
}

export interface MonthlyConsumption {
  month: string;
  year: number;
  balesConsumed: number;
  daysInMonth: number;
  dailyAverage: number;
  isWinter: boolean;
}

export interface SeasonalPattern {
  winter: {
    averageDaily: number;
    averageMonthly: number;
    totalBales: number;
    monthsCount: number;
  };
  summer: {
    averageDaily: number;
    averageMonthly: number;
    totalBales: number;
    monthsCount: number;
  };
}

export interface ConsumptionStats {
  totalBalesConsumed: number;
  averageDailyConsumption: number;
  averageMonthlyConsumption: number;
  averageBaleDuration: number; // Average days a bale stays open
  currentConsumptionRate: number; // Based on last 30 days
  projectedMonthlyNeed: number;
  seasonalPattern: SeasonalPattern;
  monthlyHistory: MonthlyConsumption[];
}

interface AnalyticsState {
  calculateConsumptionStats: (bales: Bale[], deliveries: Delivery[]) => ConsumptionStats;
  getConsumptionTrend: (bales: Bale[], months: number) => MonthlyConsumption[];
  predictFutureConsumption: (bales: Bale[], deliveries: Delivery[], monthsAhead: number) => {
    month: string;
    predictedBales: number;
    predictedCost: number;
    isWinter: boolean;
  }[];
  getAverageBaleLifespan: (bales: Bale[]) => number;
  getCurrentOpenBales: (bales: Bale[]) => Bale[];
  getRecentClosedBales: (bales: Bale[], days: number) => Bale[];
}

export const useAnalyticsStore = create<AnalyticsState>(() => ({
  calculateConsumptionStats: (bales, deliveries) => {
    // Filter only closed bales (consumed)
    const closedBales = bales.filter(b => b.status_closed === 'true' && b.closed_date);
    
    if (closedBales.length === 0) {
      return {
        totalBalesConsumed: 0,
        averageDailyConsumption: 0,
        averageMonthlyConsumption: 0,
        averageBaleDuration: 0,
        currentConsumptionRate: 0,
        projectedMonthlyNeed: 0,
        seasonalPattern: {
          winter: { averageDaily: 0, averageMonthly: 0, totalBales: 0, monthsCount: 0 },
          summer: { averageDaily: 0, averageMonthly: 0, totalBales: 0, monthsCount: 0 }
        },
        monthlyHistory: []
      };
    }

    // Sort by closed date
    const sortedBales = [...closedBales].sort((a, b) => 
      new Date(a.closed_date).getTime() - new Date(b.closed_date).getTime()
    );

    // Get date range
    const firstClosedDate = new Date(sortedBales[0].closed_date);
    const lastClosedDate = new Date(sortedBales[sortedBales.length - 1].closed_date);
    const totalDays = Math.max(1, differenceInDays(lastClosedDate, firstClosedDate));

    // Calculate overall stats
    const totalBalesConsumed = closedBales.length;
    const averageDailyConsumption = totalBalesConsumed / totalDays;
    const averageMonthlyConsumption = averageDailyConsumption * 30;

    // Calculate average bale duration (opened to closed)
    const balesWithDuration = closedBales.filter(b => b.opened_date && b.closed_date);
    const averageBaleDuration = balesWithDuration.length > 0
      ? balesWithDuration.reduce((sum, bale) => {
          const duration = differenceInDays(new Date(bale.closed_date), new Date(bale.opened_date));
          return sum + Math.max(0, duration);
        }, 0) / balesWithDuration.length
      : 0;

    // Calculate current consumption rate (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentBales = closedBales.filter(b => new Date(b.closed_date) >= thirtyDaysAgo);
    const currentConsumptionRate = recentBales.length / 30;
    const projectedMonthlyNeed = currentConsumptionRate * 30;

    // Calculate monthly history
    const monthlyHistory = calculateMonthlyHistory(closedBales);

    // Calculate seasonal patterns
    const seasonalPattern = calculateSeasonalPattern(monthlyHistory);

    return {
      totalBalesConsumed,
      averageDailyConsumption,
      averageMonthlyConsumption,
      averageBaleDuration,
      currentConsumptionRate,
      projectedMonthlyNeed,
      seasonalPattern,
      monthlyHistory
    };
  },

  getConsumptionTrend: (bales, months) => {
    const closedBales = bales.filter(b => b.status_closed === 'true' && b.closed_date);
    return calculateMonthlyHistory(closedBales, months);
  },

  predictFutureConsumption: (bales, deliveries, monthsAhead) => {
    const closedBales = bales.filter(b => b.status_closed === 'true' && b.closed_date);
    const monthlyHistory = calculateMonthlyHistory(closedBales);
    const seasonalPattern = calculateSeasonalPattern(monthlyHistory);

    // Calculate average cost per bale from deliveries
    const totalCost = deliveries.reduce((sum, d) => {
      const deliveryCost = d.kg_per_delivery && d.price_per_kg 
        ? d.kg_per_delivery * d.price_per_kg 
        : 0;
      return sum + deliveryCost;
    }, 0);
    const totalBalesFromDeliveries = deliveries.reduce((sum, d) => sum + d.total_bales, 0);
    const avgCostPerBale = totalBalesFromDeliveries > 0 ? totalCost / totalBalesFromDeliveries : 0;

    // Generate predictions for next X months
    const predictions = [];
    const now = new Date();

    for (let i = 1; i <= monthsAhead; i++) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const monthNum = targetDate.getMonth() + 1;
      const isWinter = monthNum < 5 || monthNum > 9; // Oct-Apr is winter

      // Use seasonal pattern for prediction
      const predictedBales = isWinter 
        ? seasonalPattern.winter.averageMonthly 
        : seasonalPattern.summer.averageMonthly;

      predictions.push({
        month: format(targetDate, 'MMM yyyy'),
        predictedBales: Math.round(predictedBales),
        predictedCost: Math.round(predictedBales * avgCostPerBale),
        isWinter
      });
    }

    return predictions;
  },

  getAverageBaleLifespan: (bales) => {
    const balesWithDuration = bales.filter(
      b => b.status_closed === 'true' && b.opened_date && b.closed_date
    );

    if (balesWithDuration.length === 0) return 0;

    const totalDuration = balesWithDuration.reduce((sum, bale) => {
      const duration = differenceInDays(new Date(bale.closed_date), new Date(bale.opened_date));
      return sum + Math.max(0, duration);
    }, 0);

    return totalDuration / balesWithDuration.length;
  },

  getCurrentOpenBales: (bales) => {
    return bales.filter(b => b.status_open === 'true' && b.opened_date);
  },

  getRecentClosedBales: (bales, days) => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return bales.filter(
      b => b.status_closed === 'true' && 
           b.closed_date && 
           new Date(b.closed_date) >= cutoffDate
    );
  }
}));

// Helper function to calculate monthly history
function calculateMonthlyHistory(closedBales: Bale[], months: number = 12): MonthlyConsumption[] {
  if (closedBales.length === 0) return [];

  const monthlyData = new Map<string, MonthlyConsumption>();
  const now = new Date();

  // Initialize last N months
  for (let i = 0; i < months; i++) {
    const date = subMonths(now, i);
    const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);
    const daysInMonth = differenceInDays(monthEnd, monthStart) + 1;
    const monthNum = date.getMonth() + 1;
    const isWinter = monthNum < 5 || monthNum > 9;

    monthlyData.set(key, {
      month: format(date, 'MMM yyyy'),
      year: date.getFullYear(),
      balesConsumed: 0,
      daysInMonth,
      dailyAverage: 0,
      isWinter
    });
  }

  // Count bales closed in each month
  closedBales.forEach(bale => {
    if (!bale.closed_date) return;
    
    const closedDate = new Date(bale.closed_date);
    const key = `${closedDate.getFullYear()}-${closedDate.getMonth() + 1}`;
    
    if (monthlyData.has(key)) {
      const data = monthlyData.get(key)!;
      data.balesConsumed++;
      data.dailyAverage = data.balesConsumed / data.daysInMonth;
    }
  });

  // Convert to array and sort by date (newest first)
  return Array.from(monthlyData.values())
    .sort((a, b) => {
      const dateA = new Date(a.year, parseInt(a.month.split(' ')[0]) - 1);
      const dateB = new Date(b.year, parseInt(b.month.split(' ')[0]) - 1);
      return dateB.getTime() - dateA.getTime();
    });
}

// Helper function to calculate seasonal patterns
function calculateSeasonalPattern(monthlyHistory: MonthlyConsumption[]): SeasonalPattern {
  const winterMonths = monthlyHistory.filter(m => m.isWinter && m.balesConsumed > 0);
  const summerMonths = monthlyHistory.filter(m => !m.isWinter && m.balesConsumed > 0);

  const winterTotalBales = winterMonths.reduce((sum, m) => sum + m.balesConsumed, 0);
  const summerTotalBales = summerMonths.reduce((sum, m) => sum + m.balesConsumed, 0);

  const winterAvgDaily = winterMonths.length > 0
    ? winterMonths.reduce((sum, m) => sum + m.dailyAverage, 0) / winterMonths.length
    : 0;

  const summerAvgDaily = summerMonths.length > 0
    ? summerMonths.reduce((sum, m) => sum + m.dailyAverage, 0) / summerMonths.length
    : 0;

  return {
    winter: {
      averageDaily: winterAvgDaily,
      averageMonthly: winterAvgDaily * 30,
      totalBales: winterTotalBales,
      monthsCount: winterMonths.length
    },
    summer: {
      averageDaily: summerAvgDaily,
      averageMonthly: summerAvgDaily * 30,
      totalBales: summerTotalBales,
      monthsCount: summerMonths.length
    }
  };
}
