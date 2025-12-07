import React from 'react';

interface ReceiptProps {
    transaction: any;
    onClose: () => void;
}

export const Receipt: React.FC<ReceiptProps> = ({ transaction, onClose }) => {
    const handlePrint = () => {
        window.print();
    };

    if (!transaction) return null;

    return (
        <div className="receipt-modal-overlay">
            <div className="receipt-modal-content">
                <div className="receipt-header">
                    <h2>POS System</h2>
                    <p>Transaction ID: {transaction.id || transaction.offline_id}</p>
                    <p>Date: {new Date(transaction.created_at || Date.now()).toLocaleString()}</p>
                </div>

                <table className="receipt-items">
                    <thead>
                        <tr>
                            <th>Qty</th>
                            <th>Item</th>
                            <th className="price">Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transaction.items.map((item: any, index: number) => (
                            <tr key={index}>
                                <td>{item.quantity}</td>
                                <td>{item.name || 'Unknown Item'}</td>
                                <td className="price">${(item.price_at_sale * item.quantity).toFixed(2)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="receipt-total">
                    Total: ${transaction.total_amount.toFixed(2)}
                </div>

                <div className="receipt-footer">
                    <p>Thank you for your purchase!</p>
                </div>

                <div className="receipt-actions">
                    <button className="btn-print" onClick={handlePrint}>Print Receipt</button>
                    <button className="btn-close" onClick={onClose}>New Sale</button>
                </div>
            </div>
        </div>
    );
};
