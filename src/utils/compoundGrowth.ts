export interface CompoundGrowthInput {
    /** Starting principal in base currency ($). */
    startingBalance: number;
    /** Monthly contribution added at the end of each month ($). */
    monthlyContribution: number;
    /** Expected gross annual rate of return in percent (e.g. 7.0 for 7%). */
    annualReturnPct: number;
    /** Investment horizon in years (integer, clamped to 0..50). */
    years: number;
    /** Annual Management Expense Ratio / fee in percent (e.g. 0.20 for 0.20%). */
    merPct: number;
    /** Whether to deflate future values into today's purchasing power. */
    adjustForInflation?: boolean;
    /** Annual inflation rate in percent (e.g. 2.5 for 2.5%). Used when adjustForInflation is true. */
    inflationRatePct?: number;
}

export interface CompoundGrowthYearPoint {
    year: number;
    totalContributions: number;
    grossValue: number;
    netValue: number;
    feeDrag: number;
}

export interface CompoundGrowthResult {
    yearlyData: CompoundGrowthYearPoint[];
    finalGrossValue: number;
    finalNetValue: number;
    totalContributions: number;
    investmentGrowth: number;
    totalFeeDrag: number;
    /** Percentage of gross potential investment growth lost to MER fees (0 when gross growth <= 0). */
    feeDragPctOfGrossGrowth: number;
    /** Percentage of gross final value lost to MER fees (0 when gross final value <= 0). */
    feeDragPctOfGrossValue: number;
}

const sanitizeNonNegative = (value: number): number =>
    Number.isFinite(value) && value > 0 ? value : 0;

/**
 * Computes yearly compound growth data points with monthly compounding.
 *
 * - Gross Value compounds at `annualReturnPct / 12` per month (0% MER).
 * - Net Value compounds at `(annualReturnPct - merPct) / 12` per month.
 * - When `adjustForInflation` is enabled, each year's Gross Value and Net Value
 *   are deflated by `(1 + inflationRate)^year` into today's purchasing power.
 * - `feeDrag` is always `grossValue - netValue` (capturing direct fees paid
 *   plus lost compounding growth).
 */
export function calculateCompoundGrowthSchedule(
    input: CompoundGrowthInput
): CompoundGrowthYearPoint[] {
    const startingBalance = sanitizeNonNegative(input.startingBalance);
    const monthlyContribution = sanitizeNonNegative(input.monthlyContribution);
    const annualReturn = Number.isFinite(input.annualReturnPct) ? input.annualReturnPct / 100 : 0;
    const merRate = sanitizeNonNegative(input.merPct) / 100;
    const years = Math.min(
        Math.max(Number.isFinite(input.years) ? Math.floor(input.years) : 0, 0),
        50
    );
    const adjustForInflation = Boolean(input.adjustForInflation);
    const inflationRate =
        adjustForInflation && Number.isFinite(input.inflationRatePct ?? 0)
            ? Math.max(0, (input.inflationRatePct ?? 0) / 100)
            : 0;

    const grossMonthlyRate = annualReturn / 12;
    const netMonthlyRate = (annualReturn - merRate) / 12;

    let grossNominal = startingBalance;
    let netNominal = startingBalance;
    let totalContributions = startingBalance;

    const points: CompoundGrowthYearPoint[] = [
        {
            year: 0,
            totalContributions,
            grossValue: startingBalance,
            netValue: startingBalance,
            feeDrag: 0,
        },
    ];

    for (let year = 1; year <= years; year++) {
        for (let month = 0; month < 12; month++) {
            grossNominal = Math.max(0, grossNominal * (1 + grossMonthlyRate) + monthlyContribution);
            netNominal = Math.max(0, netNominal * (1 + netMonthlyRate) + monthlyContribution);
            totalContributions += monthlyContribution;
        }

        const deflator = adjustForInflation ? Math.pow(1 + inflationRate, year) : 1;
        const grossValue = grossNominal / deflator;
        const netValue = netNominal / deflator;
        const feeDrag = grossValue - netValue;

        points.push({
            year,
            totalContributions,
            grossValue,
            netValue,
            feeDrag,
        });
    }

    return points;
}

/**
 * Computes the full compound growth schedule along with final summary KPIs.
 */
export function calculateCompoundGrowth(input: CompoundGrowthInput): CompoundGrowthResult {
    const yearlyData = calculateCompoundGrowthSchedule(input);
    const finalPoint = yearlyData[yearlyData.length - 1];

    const finalGrossValue = finalPoint.grossValue;
    const finalNetValue = finalPoint.netValue;
    const totalContributions = finalPoint.totalContributions;
    const investmentGrowth = finalNetValue - totalContributions;
    const totalFeeDrag = finalPoint.feeDrag;

    const grossGrowth = finalGrossValue - totalContributions;
    const feeDragPctOfGrossGrowth =
        grossGrowth > 0 ? (totalFeeDrag / grossGrowth) * 100 : 0;
    const feeDragPctOfGrossValue =
        finalGrossValue > 0 ? (totalFeeDrag / finalGrossValue) * 100 : 0;

    return {
        yearlyData,
        finalGrossValue,
        finalNetValue,
        totalContributions,
        investmentGrowth,
        totalFeeDrag,
        feeDragPctOfGrossGrowth,
        feeDragPctOfGrossValue,
    };
}
