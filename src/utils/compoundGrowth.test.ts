import { describe, expect, it } from 'vitest';
import {
    calculateCompoundGrowth,
    calculateCompoundGrowthSchedule,
} from './compoundGrowth';

describe('calculateCompoundGrowth', () => {
    it('returns exact principal plus contributions when annual return and MER are both 0%', () => {
        const startingBalance = 10000;
        const monthlyContribution = 500;
        const years = 25;
        const expectedTotal = startingBalance + monthlyContribution * 12 * years;

        const result = calculateCompoundGrowth({
            startingBalance,
            monthlyContribution,
            annualReturnPct: 0,
            years,
            merPct: 0,
        });

        expect(result.yearlyData).toHaveLength(years + 1);
        expect(result.yearlyData[0]).toEqual({
            year: 0,
            totalContributions: startingBalance,
            grossValue: startingBalance,
            netValue: startingBalance,
            feeDrag: 0,
        });

        expect(result.totalContributions).toBeCloseTo(expectedTotal, 6);
        expect(result.finalGrossValue).toBeCloseTo(expectedTotal, 6);
        expect(result.finalNetValue).toBeCloseTo(expectedTotal, 6);
        expect(result.investmentGrowth).toBeCloseTo(0, 6);
        expect(result.totalFeeDrag).toBeCloseTo(0, 6);
        expect(result.feeDragPctOfGrossGrowth).toBe(0);
    });

    it('matches standard monthly compounding closed-form formula for gross and net values', () => {
        const startingBalance = 10000;
        const monthlyContribution = 500;
        const annualReturnPct = 7.0;
        const merPct = 0.2;
        const years = 25;
        const months = years * 12;

        const rGross = annualReturnPct / 100 / 12;
        const expectedGross =
            startingBalance * Math.pow(1 + rGross, months) +
            monthlyContribution * ((Math.pow(1 + rGross, months) - 1) / rGross);

        const rNet = (annualReturnPct - merPct) / 100 / 12;
        const expectedNet =
            startingBalance * Math.pow(1 + rNet, months) +
            monthlyContribution * ((Math.pow(1 + rNet, months) - 1) / rNet);

        const result = calculateCompoundGrowth({
            startingBalance,
            monthlyContribution,
            annualReturnPct,
            years,
            merPct,
        });

        expect(result.finalGrossValue).toBeCloseTo(expectedGross, 6);
        expect(result.finalNetValue).toBeCloseTo(expectedNet, 6);
        expect(result.totalFeeDrag).toBeCloseTo(expectedGross - expectedNet, 6);
    });

    it('computes positive MER drag where netValue < grossValue and feeDrag === grossValue - netValue', () => {
        const result = calculateCompoundGrowth({
            startingBalance: 10000,
            monthlyContribution: 500,
            annualReturnPct: 7.0,
            years: 25,
            merPct: 2.0,
        });

        for (const point of result.yearlyData.slice(1)) {
            expect(point.netValue).toBeLessThan(point.grossValue);
            expect(point.feeDrag).toBeCloseTo(point.grossValue - point.netValue, 10);
            expect(point.feeDrag).toBeGreaterThan(0);
        }

        expect(result.finalNetValue).toBeLessThan(result.finalGrossValue);
        expect(result.totalFeeDrag).toBeCloseTo(
            result.finalGrossValue - result.finalNetValue,
            10
        );
        expect(result.feeDragPctOfGrossGrowth).toBeGreaterThan(0);
        expect(result.feeDragPctOfGrossGrowth).toBeLessThan(100);

        // Higher MER should strictly increase fee drag
        const lowMer = calculateCompoundGrowth({
            startingBalance: 10000,
            monthlyContribution: 500,
            annualReturnPct: 7.0,
            years: 25,
            merPct: 0.2,
        });
        const roboMer = calculateCompoundGrowth({
            startingBalance: 10000,
            monthlyContribution: 500,
            annualReturnPct: 7.0,
            years: 25,
            merPct: 0.75,
        });

        expect(lowMer.totalFeeDrag).toBeLessThan(roboMer.totalFeeDrag);
        expect(roboMer.totalFeeDrag).toBeLessThan(result.totalFeeDrag);
    });

    it('deflates projected values accurately by (1 + inflationRate)^year when inflation adjustment is enabled', () => {
        const baseInput = {
            startingBalance: 10000,
            monthlyContribution: 500,
            annualReturnPct: 7.0,
            years: 25,
            merPct: 0.75,
        };

        const nominal = calculateCompoundGrowth({
            ...baseInput,
            adjustForInflation: false,
            inflationRatePct: 2.5,
        });

        const real = calculateCompoundGrowth({
            ...baseInput,
            adjustForInflation: true,
            inflationRatePct: 2.5,
        });

        expect(real.finalGrossValue).toBeLessThan(nominal.finalGrossValue);
        expect(real.finalNetValue).toBeLessThan(nominal.finalNetValue);

        for (let year = 0; year <= baseInput.years; year++) {
            const deflator = Math.pow(1.025, year);
            const nomPt = nominal.yearlyData[year];
            const realPt = real.yearlyData[year];

            expect(realPt.grossValue).toBeCloseTo(nomPt.grossValue / deflator, 8);
            expect(realPt.netValue).toBeCloseTo(nomPt.netValue / deflator, 8);
            expect(realPt.feeDrag).toBeCloseTo(realPt.grossValue - realPt.netValue, 10);
            expect(realPt.feeDrag).toBeCloseTo(nomPt.feeDrag / deflator, 8);
        }
    });

    it('handles MER exceeding annual return without producing negative balances', () => {
        const schedule = calculateCompoundGrowthSchedule({
            startingBalance: 5000,
            monthlyContribution: 0,
            annualReturnPct: 1.0,
            years: 10,
            merPct: 2.5,
        });

        const final = schedule[schedule.length - 1];
        expect(final.netValue).toBeGreaterThanOrEqual(0);
        expect(final.netValue).toBeLessThan(5000);
        expect(final.grossValue).toBeGreaterThan(5000);
        expect(final.feeDrag).toBeCloseTo(final.grossValue - final.netValue, 10);
    });
});
