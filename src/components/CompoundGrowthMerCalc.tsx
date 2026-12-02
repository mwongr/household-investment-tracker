import React, { useMemo, useState } from 'react';
import {
    ChevronDown,
    ChevronUp,
    RotateCcw,
} from 'lucide-react';
import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import { useChartTheme } from '../hooks/useChartTheme';
import { calculateCompoundGrowth } from '../utils/compoundGrowth';

const MER_PRESETS = [
    { label: '0.20% (Low-Cost ETF)', value: '0.20' },
    { label: '0.75% (Robo-Advisor)', value: '0.75' },
    { label: '2.00% (Bank Mutual Fund)', value: '2.00' },
] as const;

const fmtCurrency = (n: number): string =>
    n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtSignedCurrency = (n: number): string =>
    n < 0 ? `-$${fmtCurrency(Math.abs(n))}` : `$${fmtCurrency(n)}`;

const fmtAxisCurrency = (val: number): string => {
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val);
    if (abs >= 1_000_000) {
        return `${sign}$${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`;
    }
    if (abs >= 1_000) {
        return `${sign}$${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
    }
    return `${sign}$${abs.toFixed(0)}`;
};

export const CompoundGrowthMerCalc: React.FC = () => {
    const { assets, accounts } = useData();
    const chartTheme = useChartTheme();

    const [startingBalance, setStartingBalance] = useState('10000');
    const [monthlyContribution, setMonthlyContribution] = useState('500');
    const [annualReturn, setAnnualReturn] = useState('7.0');
    const [years, setYears] = useState('25');
    const [mer, setMer] = useState('0.20');
    const [adjustForInflation, setAdjustForInflation] = useState(false);
    const [inflationRate, setInflationRate] = useState('2.5');
    const [tableOpen, setTableOpen] = useState(false);

    const totalPortfolioValue = useMemo(
        () =>
            assets.reduce((sum, a) => sum + (a.cadMarketValue || a.marketValue || 0), 0) +
            accounts.reduce((sum, a) => sum + (a.cashBalance || 0), 0),
        [assets, accounts]
    );

    const parsedReturn = Math.min(Math.max(parseFloat(annualReturn) || 0, 0), 20);
    const parsedYears = Math.min(Math.max(Math.floor(parseFloat(years) || 1), 1), 50);
    const parsedMer = Math.max(parseFloat(mer) || 0, 0);
    const parsedInflation = Math.max(parseFloat(inflationRate) || 0, 0);
    const parsedStart = Math.max(parseFloat(startingBalance) || 0, 0);
    const parsedMonthly = Math.max(parseFloat(monthlyContribution) || 0, 0);

    const result = useMemo(
        () =>
            calculateCompoundGrowth({
                startingBalance: parsedStart,
                monthlyContribution: parsedMonthly,
                annualReturnPct: parsedReturn,
                years: parsedYears,
                merPct: parsedMer,
                adjustForInflation,
                inflationRatePct: parsedInflation,
            }),
        [
            parsedStart,
            parsedMonthly,
            parsedReturn,
            parsedYears,
            parsedMer,
            adjustForInflation,
            parsedInflation,
        ]
    );

    const tableRows = useMemo(
        () => result.yearlyData.filter(point => point.year > 0),
        [result.yearlyData]
    );

    const handleReset = () => {
        setStartingBalance('10000');
        setMonthlyContribution('500');
        setAnnualReturn('7.0');
        setYears('25');
        setMer('0.20');
        setAdjustForInflation(false);
        setInflationRate('2.5');
    };

    const handleUsePortfolioValue = () => {
        if (totalPortfolioValue > 0) {
            setStartingBalance(totalPortfolioValue.toFixed(2));
        }
    };

    const lineColors = {
        gross: chartTheme.isDark ? '#94a3b8' : '#64748b',
        net: chartTheme.isDark ? '#3b82f6' : '#2563eb',
        contributions: chartTheme.isDark ? '#64748b' : '#94a3b8',
    };

    const growthReturnPct =
        result.totalContributions > 0
            ? (result.investmentGrowth / result.totalContributions) * 100
            : 0;

    return (
        <section className="bg-slate-800/95 border border-slate-700/90 rounded-2xl overflow-hidden shadow-xl flex flex-col">
            {/* Header */}
            <div className="px-5 py-4 bg-slate-900/80 border-b border-slate-700/80 flex justify-between items-center gap-4">
                <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white tracking-tight truncate">
                        Compound Growth &amp; MER Impact
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                        Project long-term portfolio growth and see how MER fees and inflation impact your returns
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleReset}
                    title="Reset calculator"
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white rounded-xl text-xs font-semibold transition-colors shrink-0"
                >
                    <RotateCcw size={13} /> Clear
                </button>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-5">
                {/* Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Starting Balance */}
                    <div>
                        <div className="flex justify-between items-center gap-2 mb-1.5">
                            <label
                                htmlFor="cg-starting-balance"
                                className="block text-xs font-bold text-slate-300 uppercase tracking-wider"
                            >
                                Starting Balance
                            </label>
                            <button
                                type="button"
                                onClick={handleUsePortfolioValue}
                                disabled={totalPortfolioValue <= 0}
                                title={
                                    totalPortfolioValue > 0
                                        ? `Pre-fill with current portfolio value ($${fmtCurrency(totalPortfolioValue)})`
                                        : 'Add holdings or account cash to use portfolio value'
                                }
                                className="text-xs text-blue-400 font-bold bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 disabled:opacity-40 disabled:cursor-not-allowed px-2 py-0.5 rounded-md transition-colors whitespace-nowrap"
                            >
                                Use Portfolio Value
                            </button>
                        </div>
                        <div className="relative flex items-center">
                            <span className="absolute left-3 text-slate-300 text-sm font-semibold pointer-events-none">
                                $
                            </span>
                            <input
                                id="cg-starting-balance"
                                type="number"
                                step="100"
                                min="0"
                                className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-2 pl-7 pr-3 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                value={startingBalance}
                                onChange={e => setStartingBalance(e.target.value)}
                                placeholder="10000"
                            />
                        </div>
                    </div>

                    {/* Monthly Contribution */}
                    <div>
                        <div className="flex justify-between items-center gap-2 mb-1.5">
                            <label
                                htmlFor="cg-monthly-contrib"
                                className="block text-xs font-bold text-slate-300 uppercase tracking-wider"
                            >
                                Monthly Contribution
                            </label>
                        </div>
                        <div className="relative flex items-center">
                            <span className="absolute left-3 text-slate-300 text-sm font-semibold pointer-events-none">
                                $
                            </span>
                            <input
                                id="cg-monthly-contrib"
                                type="number"
                                step="50"
                                min="0"
                                className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-2 pl-7 pr-3 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                value={monthlyContribution}
                                onChange={e => setMonthlyContribution(e.target.value)}
                                placeholder="500"
                            />
                        </div>
                    </div>

                    {/* Expected Annual Return */}
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                            <label
                                htmlFor="cg-annual-return"
                                className="block text-xs font-bold text-slate-300 uppercase tracking-wider"
                            >
                                Expected Annual Return
                            </label>
                            <span className="text-xs font-bold text-blue-400">
                                {parsedReturn.toFixed(1)}%
                            </span>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                id="cg-annual-return"
                                type="number"
                                step="0.1"
                                min="0"
                                max="20"
                                className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-2 pl-3 pr-9 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                value={annualReturn}
                                onChange={e => setAnnualReturn(e.target.value)}
                                placeholder="7.0"
                            />
                            <span className="absolute right-3 text-slate-300 text-sm font-semibold pointer-events-none">
                                %
                            </span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="20"
                            step="0.5"
                            value={parsedReturn}
                            onChange={e => setAnnualReturn(parseFloat(e.target.value).toFixed(1))}
                            aria-label="Expected Annual Return slider"
                            className="w-full accent-blue-500 cursor-pointer"
                        />
                    </div>

                    {/* Time Horizon */}
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                            <label
                                htmlFor="cg-years"
                                className="block text-xs font-bold text-slate-300 uppercase tracking-wider"
                            >
                                Time Horizon
                            </label>
                            <span className="text-xs font-bold text-blue-400">
                                {parsedYears} {parsedYears === 1 ? 'yr' : 'yrs'}
                            </span>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                id="cg-years"
                                type="number"
                                step="1"
                                min="1"
                                max="50"
                                className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-2 pl-3 pr-14 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                value={years}
                                onChange={e => setYears(e.target.value)}
                                placeholder="25"
                            />
                            <span className="absolute right-3 text-slate-300 text-xs font-semibold pointer-events-none">
                                years
                            </span>
                        </div>
                        <input
                            type="range"
                            min="1"
                            max="50"
                            step="1"
                            value={parsedYears}
                            onChange={e => setYears(e.target.value)}
                            aria-label="Time Horizon slider"
                            className="w-full accent-blue-500 cursor-pointer"
                        />
                    </div>

                    {/* Annual MER / Fee + Preset Chips */}
                    <div className="sm:col-span-2 space-y-2">
                        <div className="flex justify-between items-center gap-2">
                            <label
                                htmlFor="cg-mer"
                                className="block text-xs font-bold text-slate-300 uppercase tracking-wider"
                            >
                                Annual MER / Fee
                            </label>
                            <span className="text-xs text-slate-400 tabular-nums">
                                Net rate: {(parsedReturn - parsedMer).toFixed(2)}%
                            </span>
                        </div>
                        <div className="relative flex items-center">
                            <input
                                id="cg-mer"
                                type="number"
                                step="0.05"
                                min="0"
                                max="10"
                                className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-2 pl-3 pr-9 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                value={mer}
                                onChange={e => setMer(e.target.value)}
                                placeholder="0.20"
                            />
                            <span className="absolute right-3 text-slate-300 text-sm font-semibold pointer-events-none">
                                %
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {MER_PRESETS.map(preset => {
                                const isActive = Math.abs(parsedMer - parseFloat(preset.value)) < 0.001;
                                return (
                                    <button
                                        key={preset.value}
                                        type="button"
                                        onClick={() => setMer(preset.value)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                            isActive
                                                ? 'bg-blue-500/15 border-blue-500/40 text-blue-400'
                                                : 'bg-slate-900/75 border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Inflation Toggle + Conditional Input */}
                    <div className="sm:col-span-2 bg-slate-900/65 border border-slate-700/80 rounded-xl p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider block">
                                    Adjust for Inflation (Real Dollars)
                                </span>
                                <span className="text-xs text-slate-400">
                                    Deflate projected future values into today&apos;s purchasing power
                                </span>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={adjustForInflation}
                                aria-label="Adjust for Inflation (Real Dollars)"
                                onClick={() => setAdjustForInflation(prev => !prev)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                                    adjustForInflation ? 'bg-blue-600' : 'bg-slate-600'
                                }`}
                            >
                                <span
                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                                        adjustForInflation ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                />
                            </button>
                        </div>

                        {adjustForInflation && (
                            <div className="pt-2 border-t border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <label
                                    htmlFor="cg-inflation-rate"
                                    className="text-xs font-bold text-slate-300 uppercase tracking-wider"
                                >
                                    Annual Inflation Rate
                                </label>
                                <div className="relative flex items-center sm:w-36">
                                    <input
                                        id="cg-inflation-rate"
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="15"
                                        className="input-no-spinner w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-400 rounded-xl py-1.5 pl-3 pr-8 text-sm tabular-nums font-medium focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                        value={inflationRate}
                                        onChange={e => setInflationRate(e.target.value)}
                                        placeholder="2.5"
                                    />
                                    <span className="absolute right-3 text-slate-300 text-xs font-semibold pointer-events-none">
                                        %
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* 1. Final Value (Net) */}
                    <div className="bg-blue-500/15 border border-blue-500/35 rounded-xl p-4">
                        <div className="mb-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                                Final Value (Net)
                            </span>
                        </div>
                        <p className="text-xl font-bold text-blue-400 tabular-nums">
                            ${fmtCurrency(result.finalNetValue)}
                        </p>
                        <p className="text-xs text-slate-300 mt-1 tabular-nums">
                            {adjustForInflation
                                ? `Today's $ · Yr ${parsedYears}`
                                : `After ${parsedMer.toFixed(2)}% MER · Yr ${parsedYears}`}
                        </p>
                    </div>

                    {/* 2. Total Contributions */}
                    <div className="bg-slate-900/75 border border-slate-700/80 rounded-xl p-4">
                        <div className="mb-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Total Contributions
                            </span>
                        </div>
                        <p className="text-xl font-bold text-white tabular-nums">
                            ${fmtCurrency(result.totalContributions)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 tabular-nums">
                            ${parsedStart.toLocaleString('en-CA', { maximumFractionDigits: 0 })} + $
                            {parsedMonthly.toLocaleString('en-CA', { maximumFractionDigits: 0 })}/mo
                        </p>
                    </div>

                    {/* 3. Investment Growth */}
                    <div className="bg-slate-900/75 border border-slate-700/80 rounded-xl p-4">
                        <div className="mb-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Investment Growth
                            </span>
                        </div>
                        <p
                            className={`text-xl font-bold tabular-nums ${
                                result.investmentGrowth >= 0 ? 'text-green-400' : 'text-red-400'
                            }`}
                        >
                            {result.investmentGrowth >= 0 ? '+' : ''}
                            {fmtSignedCurrency(result.investmentGrowth)}
                        </p>
                        <p className="text-xs text-slate-400 mt-1 tabular-nums">
                            {growthReturnPct >= 0 ? '+' : ''}
                            {growthReturnPct.toFixed(1)}% net return on principal
                        </p>
                    </div>

                    {/* 4. Total Cost of Fees (MER Drag) */}
                    <div className="bg-amber-500/15 border border-amber-500/35 rounded-xl p-4">
                        <div className="mb-1.5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                                Total Cost of Fees
                            </span>
                        </div>
                        <p
                            className={`text-xl font-bold tabular-nums ${
                                result.feeDragPctOfGrossGrowth >= 25
                                    ? 'text-red-400'
                                    : 'text-amber-400'
                            }`}
                        >
                            -${fmtCurrency(result.totalFeeDrag)}
                        </p>
                        <p className="text-xs text-slate-300 mt-1 tabular-nums">
                            {result.feeDragPctOfGrossGrowth > 0
                                ? `${result.feeDragPctOfGrossGrowth.toFixed(1)}% of potential growth lost`
                                : `${result.feeDragPctOfGrossValue.toFixed(1)}% of gross value`}
                        </p>
                    </div>
                </div>

                {/* Interactive Growth Chart */}
                <div className="bg-slate-900/50 border border-slate-700/60 rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                            Projected Portfolio Growth
                        </span>
                        <span className="text-xs text-slate-400">
                            {adjustForInflation
                                ? `Real (${parsedInflation.toFixed(1)}% inflation)`
                                : 'Nominal Dollars'}
                        </span>
                    </div>
                    <div className="h-[240px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={result.yearlyData}
                                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke={chartTheme.gridColor}
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="year"
                                    tickFormatter={v => `Yr ${v}`}
                                    tick={{ fill: chartTheme.tickColor, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    minTickGap={24}
                                />
                                <YAxis
                                    orientation="right"
                                    tickFormatter={fmtAxisCurrency}
                                    tick={{ fill: chartTheme.tickColor, fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={56}
                                />
                                <Tooltip
                                    formatter={(value, name) => [
                                        `$${fmtCurrency(Number(value))}`,
                                        String(name),
                                    ]}
                                    labelFormatter={label => `Year ${label}`}
                                    contentStyle={chartTheme.tooltipStyle}
                                    itemStyle={chartTheme.tooltipItemStyle}
                                    labelStyle={chartTheme.tooltipLabelStyle}
                                />
                                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                                <Line
                                    type="monotone"
                                    dataKey="grossValue"
                                    name="Gross Value (0% Fee)"
                                    stroke={lineColors.gross}
                                    strokeWidth={2}
                                    strokeDasharray="5 4"
                                    dot={false}
                                    isAnimationActive={false}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="netValue"
                                    name="Net Value (After MER)"
                                    stroke={lineColors.net}
                                    strokeWidth={2.5}
                                    dot={false}
                                    isAnimationActive={false}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="totalContributions"
                                    name="Total Contributions"
                                    stroke={lineColors.contributions}
                                    strokeWidth={1.75}
                                    dot={false}
                                    isAnimationActive={false}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Collapsible Year-by-Year Breakdown Table */}
                <div className="bg-slate-900/75 rounded-xl border border-slate-700/80 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setTableOpen(prev => !prev)}
                        aria-expanded={tableOpen}
                        className="w-full px-4 py-2.5 bg-slate-900/95 hover:bg-slate-800/80 flex items-center justify-between gap-2 transition-colors"
                    >
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                            Year-by-Year Breakdown ({tableRows.length}{' '}
                            {tableRows.length === 1 ? 'yr' : 'yrs'})
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400">
                            {tableOpen ? 'Hide' : 'Show'}
                            {tableOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </span>
                    </button>

                    {tableOpen && (
                        <div className="overflow-auto max-h-60 border-t border-slate-700/80">
                            <table className="w-full text-xs border-collapse">
                                <thead className="bg-slate-900/95 border-b border-slate-700/80 sticky top-0">
                                    <tr>
                                        <th className="px-3 py-2.5 text-left font-bold uppercase tracking-wider text-slate-300">
                                            Year
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider text-slate-300">
                                            Contributed
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider text-slate-300">
                                            Gross
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider text-blue-400">
                                            Net
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-bold uppercase tracking-wider text-amber-400">
                                            Fee Drag
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700/50">
                                    {tableRows.map(row => (
                                        <tr
                                            key={row.year}
                                            className="hover:bg-slate-800/70 transition-colors"
                                        >
                                            <td className="px-3 py-2 font-bold text-white whitespace-nowrap">
                                                Yr {row.year}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums text-slate-300 whitespace-nowrap">
                                                ${fmtCurrency(row.totalContributions)}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums text-slate-300 whitespace-nowrap">
                                                ${fmtCurrency(row.grossValue)}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums font-semibold text-blue-400 whitespace-nowrap">
                                                ${fmtCurrency(row.netValue)}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums font-semibold text-amber-400 whitespace-nowrap">
                                                -${fmtCurrency(row.feeDrag)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default CompoundGrowthMerCalc;
