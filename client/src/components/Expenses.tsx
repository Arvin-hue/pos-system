import React, { useState, useEffect } from 'react';
import { createExpense, fetchExpenses } from '../api';
import { useAuth } from '../contexts/AuthContext';

interface Expense {
    id: string;
    description: string;
    amount: number;
    payment_method: 'CASH' | 'MOBILE';
    mpesa_code?: string;
    created_at: string;
    user_id: string;
}

export const Expenses: React.FC = () => {
    const { user } = useAuth();
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'MOBILE'>('CASH');
    const [mpesaCode, setMpesaCode] = useState('');
    const [loading, setLoading] = useState(false);

    const loadExpenses = async () => {
        try {
            const res = await fetchExpenses();
            setExpenses(res.data);
        } catch (error) {
            console.error('Failed to load expenses', error);
        }
    };

    useEffect(() => {
        loadExpenses();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!amount || !description) return;
        if (paymentMethod === 'MOBILE' && !mpesaCode) return;

        setLoading(true);
        try {
            await createExpense({
                description,
                amount: parseFloat(amount),
                payment_method: paymentMethod,
                mpesa_code: mpesaCode,
                user_id: user?.id
            });

            // Reset Form and Reload
            setDescription('');
            setAmount('');
            setMpesaCode('');
            await loadExpenses();
        } catch (error) {
            alert('Failed to record expense');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="expenses-page">
            <h1>Expense Tracking</h1>
            <div className="expense-container">
                <div className="expense-form card">
                    <h2>Record New Expense</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Description</label>
                            <input
                                type="text"
                                placeholder="e.g. Stock Restock - Coca Cola"
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Amount</label>
                            <input
                                type="number"
                                placeholder="0.00"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Payment Method</label>
                            <select value={paymentMethod} onChange={(e: any) => setPaymentMethod(e.target.value)}>
                                <option value="CASH">Cash</option>
                                <option value="MOBILE">M-Pesa</option>
                            </select>
                        </div>
                        {paymentMethod === 'MOBILE' && (
                            <div className="form-group">
                                <label>M-Pesa Code</label>
                                <input
                                    type="text"
                                    placeholder="Transaction Code"
                                    value={mpesaCode}
                                    onChange={e => setMpesaCode(e.target.value)}
                                    required
                                />
                            </div>
                        )}
                        <button type="submit" disabled={loading} className="btn-primary">
                            {loading ? 'Recording...' : 'Record Expense'}
                        </button>
                    </form>
                </div>

                <div className="expense-list card">
                    <h2>Recent Expenses</h2>
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Method</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {expenses.map(exp => (
                                <tr key={exp.id}>
                                    <td>{new Date(exp.created_at).toLocaleDateString()}</td>
                                    <td>
                                        {exp.description}
                                        {exp.mpesa_code && <span className="code-tag">{exp.mpesa_code}</span>}
                                    </td>
                                    <td>{exp.payment_method}</td>
                                    <td className="amount negative">-${Number(exp.amount).toFixed(2)}</td>
                                </tr>
                            ))}
                            {expenses.length === 0 && (
                                <tr><td colSpan={4}>No expenses recorded.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
