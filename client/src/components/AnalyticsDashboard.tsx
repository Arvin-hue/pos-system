import React, { useEffect, useState } from 'react';
import { api } from '../api';

interface AnalyticsSummary {
    totalRevenue: number;
    transactionCount: number;
}

export const AnalyticsDashboard: React.FC = () => {
    const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const response = await api.get('/analytics/summary');
                setSummary(response.data);
            } catch (error) {
                console.error('Failed to fetch analytics:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, []);

    if (loading) return <div>Loading Analytics...</div>;

    return (
        <div className="analytics-dashboard">
            <h1>Sales Dashboard</h1>
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <h3 style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Total Revenue</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--success)' }}>
                        ${summary?.totalRevenue.toFixed(2) || '0.00'}
                    </p>
                </div>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <h3 style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'uppercase' }}>Transactions</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--primary)' }}>
                        {summary?.transactionCount || 0}
                    </p>
                </div>
            </div>
        </div>
    );
};
