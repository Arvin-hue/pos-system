import Dexie, { type Table } from 'dexie';

export interface Product {
    id: string;
    barcode: string;
    name: string;
    price: number;
    stock_level: number;
    updated_at: string;
    synced?: number; // 0 = false, 1 = true (optional to be backward compat)
}

export interface CartItem {
    product_id: string;
    name: string;
    price: number;
    quantity: number;
}

export interface OfflineTransaction {
    offline_id: string; // UUID generated locally
    user_id: string;
    total_amount: number;
    payment_method: 'CASH' | 'CARD' | 'MOBILE';
    tender_amount?: number;
    change_amount?: number;
    mpesa_code?: string;
    items: { product_id: string; quantity: number; price_at_sale: number }[];
    created_at: string;
    synced: number; // 0 = false, 1 = true
}

export class POSDatabase extends Dexie {
    products!: Table<Product>;
    transactions!: Table<OfflineTransaction>;

    constructor() {
        super('POSDatabase');
        this.version(1).stores({
            products: 'id, barcode, name, synced',
            transactions: 'offline_id, synced, created_at'
        });
    }
}

export const db = new POSDatabase();
