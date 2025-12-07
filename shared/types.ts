export interface Product {
    id: string;
    barcode: string;
    name: string;
    price: number;
    stock_level: number;
    low_stock_threshold: number;
    updated_at: string;
}

export interface TransactionItem {
    product_id: string;
    quantity: number;
    price_at_sale: number;
}

export interface Transaction {
    id: string;
    user_id: string;
    total_amount: number;
    payment_method: 'CASH' | 'CARD' | 'MOBILE';
    status: 'COMPLETED' | 'REFUNDED' | 'PENDING_SYNC';
    created_at: string;
    offline_id: string;
    items: TransactionItem[];
}

export interface User {
    id: string;
    username: string;
    role: 'ADMIN' | 'CASHIER';
}
