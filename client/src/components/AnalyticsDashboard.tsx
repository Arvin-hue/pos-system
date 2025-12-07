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
            <h2>Sales Dashboard</h2>
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '20px' }}>
                <div className="stat-card" style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', textAlign: 'center' }}>
                    <h3>Total Revenue</h3>
                    <p style={{ fontSize: '2em', fontWeight: 'bold', color: '#2e7d32' }}>
                        ${summary?.totalRevenue.toFixed(2) || '0.00'}
                    </p>
                </div>
                <div className="stat-card" style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', textAlign: 'center' }}>
                    <h3>Transactions</h3>
                    <p style={{ fontSize: '2em', fontWeight: 'bold', color: '#1565c0' }}>
                        {summary?.transactionCount || 0}
                    </p>
                </div>
            </div>
        </div>
    );
};
