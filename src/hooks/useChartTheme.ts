import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';

export interface ChartTheme {
    isDark: boolean;
    tickColor: string;
    gridColor: string;
    tooltipStyle: React.CSSProperties;
    tooltipItemStyle: React.CSSProperties;
    tooltipLabelStyle: React.CSSProperties;
    cursorFill: string;
    cursorStroke: string;
}

export function useChartTheme(): ChartTheme {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    return useMemo<ChartTheme>(
        () => ({
            isDark,
            tickColor: isDark ? '#94a3b8' : '#494d54',
            gridColor: isDark ? 'rgba(148, 163, 184, 0.14)' : '#e3e6ed',
            tooltipStyle: {
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                borderColor: isDark ? '#334155' : '#e3e6ed',
                borderRadius: '0.75rem',
                color: isDark ? '#f8fafc' : '#12161d',
                fontSize: '12px',
                padding: '8px 12px',
                boxShadow: isDark
                    ? '0 10px 25px -5px rgba(0,0,0,0.4)'
                    : '0 10px 25px -5px rgba(18, 22, 29, 0.12)',
            },
            tooltipItemStyle: {
                color: isDark ? '#f8fafc' : '#12161d',
                fontWeight: 700,
            },
            tooltipLabelStyle: {
                color: isDark ? '#cbd5e1' : '#494d54',
                fontWeight: 600,
                marginBottom: '2px',
            },
            cursorFill: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(37, 99, 235, 0.06)',
            cursorStroke: isDark ? '#64748b' : '#8f9298',
        }),
        [isDark]
    );
}
