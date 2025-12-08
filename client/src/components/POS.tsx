import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { v4 as uuidv4 } from 'uuid';
import { db, type Product, type CartItem } from '../db';
import { syncTransactions } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { Receipt } from './Receipt';

export const POS: React.FC = () => {
    const { user } = useAuth();
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [showReceipt, setShowReceipt] = useState(false);
    const [lastTransaction, setLastTransaction] = useState<any>(null);

    // Payment Logic State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'MOBILE' | 'CARD'>('CASH');
    const [tenderAmount, setTenderAmount] = useState('');
    const [mpesaCode, setMpesaCode] = useState('');

    // Search products locally
    const searchResults = useLiveQuery(async () => {
        if (!search) return [];
        return db.products
            .where('name').startsWithIgnoreCase(search)
            .or('barcode').equals(search)
            .limit(10)
            .toArray();
    }, [search]);

    const addToCart = (product: Product) => {
        setCart(prev => {
            const existing = prev.find(item => item.product_id === product.id);
            if (existing) {
                return prev.map(item =>
                    item.product_id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prev, {
                product_id: product.id,
                name: product.name,
                price: product.price,
                quantity: 1
            }];
        });
        setSearch(''); // Clear search after adding
    };

    const removeFromCart = (productId: string) => {
        setCart(prev => prev.filter(item => item.product_id !== productId));
    };

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // 4. Payment Helpers
    const initiatePayment = (method: 'CASH' | 'MOBILE' | 'CARD') => {
        if (cart.length === 0) return;
        setPaymentMethod(method);
        setTenderAmount('');
        setMpesaCode('');
        setShowPaymentModal(true);
    };

    const isPaymentValid = () => {
        if (paymentMethod === 'CASH') {
            return parseFloat(tenderAmount) >= total;
        }
        if (paymentMethod === 'MOBILE') {
            return mpesaCode.length > 5; // Simple check
        }
        return true;
    };

    const processTransaction = async () => {
        if (!isPaymentValid()) return;

        const transaction = {
            offline_id: uuidv4(),
            user_id: user?.id || 'offline-fallback-user',
            total_amount: total,
            payment_method: paymentMethod,
            tender_amount: paymentMethod === 'CASH' ? parseFloat(tenderAmount) : undefined,
            change_amount: paymentMethod === 'CASH' ? parseFloat(tenderAmount) - total : undefined,
            mpesa_code: paymentMethod === 'MOBILE' ? mpesaCode : undefined,
            items: cart.map(item => ({
                product_id: item.product_id,
                name: item.name,
                quantity: item.quantity,
                price_at_sale: item.price
            })),
            created_at: new Date().toISOString(),
            synced: 0
        };

        try {
            // 1. Save to local DB
            await db.transactions.add(transaction);

            // 2. Optimistically update local stock
            for (const item of cart) {
                const product = await db.products.get(item.product_id);
                if (product) {
                    await db.products.update(item.product_id, {
                        stock_level: product.stock_level - item.quantity
                    });
                }
            }

            // 3. Clear cart and Show Receipt
            setCart([]);
            setLastTransaction(transaction);
            setShowPaymentModal(false); // Close payment modal
            setShowReceipt(true);

            // 4. Trigger Background Sync
            triggerSync();

        } catch (error) {
            console.error('Checkout failed:', error);
            alert('Checkout failed. Please try again.');
        }
    };


    const triggerSync = async () => {
        if (isSyncing) return;
        setIsSyncing(true);
        try {
            const unsynced = await db.transactions.where('synced').equals(0).toArray();
            if (unsynced.length === 0) return;

            const response = await syncTransactions(unsynced);

            // Mark as synced
            if (response.data.results) {
                for (const res of response.data.results) {
                    if (res.status === 'synced' || res.status === 'already_synced') {
                        await db.transactions.update(res.offline_id, { synced: 1 });
                    }
                }
            }
            console.log('Sync completed');
        } catch (error) {
            console.error('Background sync failed:', error);
        } finally {
            setIsSyncing(false);
        }
    };

    // Auto-sync on mount and periodically
    useEffect(() => {
        triggerSync();
        const interval = setInterval(triggerSync, 30000); // Every 30s
        return () => clearInterval(interval);
    }, []);

    const handleReceiptClose = () => {
        setShowReceipt(false);
        setLastTransaction(null);
    };

    return (
        <div className="pos-terminal">
            {showPaymentModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h2>Payment ({paymentMethod})</h2>
                        <div className="modal-content">
                            <p>Total Due: <strong>${total.toFixed(2)}</strong></p>

                            {paymentMethod === 'CASH' && (
                                <div className="form-group">
                                    <label>Amount Tendered</label>
                                    <input
                                        type="number"
                                        value={tenderAmount}
                                        onChange={e => setTenderAmount(e.target.value)}
                                        autoFocus
                                    />
                                    {parseFloat(tenderAmount) >= total && (
                                        <p className="change-display">
                                            Change: <strong>${(parseFloat(tenderAmount) - total).toFixed(2)}</strong>
                                        </p>
                                    )}
                                </div>
                            )}

                            {paymentMethod === 'MOBILE' && (
                                <div className="form-group">
                                    <label>M-Pesa Transaction Code</label>
                                    <input
                                        type="text"
                                        value={mpesaCode}
                                        onChange={e => setMpesaCode(e.target.value)}
                                        placeholder="e.g. MX23..."
                                        autoFocus
                                    />
                                </div>
                            )}

                            <div className="modal-actions">
                                <button onClick={processTransaction} disabled={!isPaymentValid()}>Confirm Payment</button>
                                <button onClick={() => setShowPaymentModal(false)} className="cancel-btn">Cancel</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showReceipt && lastTransaction && (
                <Receipt transaction={lastTransaction} onClose={handleReceiptClose} />
            )}
            <div className="left-panel">
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Scan barcode or search product..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        autoFocus
                    />
                </div>
                <div className="product-grid">
                    {searchResults?.map(product => (
                        <div key={product.id} className="product-card" onClick={() => addToCart(product)}>
                            <div className="name">{product.name}</div>
                            <div className="price">${product.price.toFixed(2)}</div>
                            <div className="stock">Stock: {product.stock_level}</div>
                        </div>
                    ))}
                    {search && searchResults?.length === 0 && <p>No products found.</p>}
                </div>
            </div>

            <div className="right-panel cart-panel">
                <h2>Current Sale</h2>
                <div className="cart-items">
                    {cart.map(item => (
                        <div key={item.product_id} className="cart-item">
                            <div className="item-info">
                                <span className="item-name">{item.name}</span>
                                <span className="item-price">${item.price.toFixed(2)} x {item.quantity}</span>
                            </div>
                            <button onClick={() => removeFromCart(item.product_id)}>Remove</button>
                        </div>
                    ))}
                    {cart.length === 0 && <p className="empty-cart">Cart is empty</p>}
                </div>

                <div className="cart-summary">
                    <div className="total">Total: ${total.toFixed(2)}</div>
                    <div className="actions">
                        <button className="pay-btn cash" onClick={() => initiatePayment('CASH')}>Pay Cash</button>
                        <button className="pay-btn mpesa" onClick={() => initiatePayment('MOBILE')} style={{ backgroundColor: '#25D366' }}>M-Pesa</button>
                    </div>
                </div>
            </div>
        </div>
    );
};
