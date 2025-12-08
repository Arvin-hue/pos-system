
import { Router } from 'express';
import { query } from './db';

export const router = Router();

// --- Auth (Mock) ---
router.post('/auth/login', async (req, res) => {
    const { username, password } = req.body;
    // In real app: verify password hash
    const result = await query('SELECT * FROM users WHERE username = $1', [username]);
    if (result.rows.length > 0) {
        const user = result.rows[0];
        // Return mock token containing user ID for simple verification
        res.json({ token: `mock_token_${user.id}`, user: { id: user.id, username: user.username, role: user.role } });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// Middleware to check role
const requireRole = (role: string) => {
    return async (req: any, res: any, next: any) => {
        const authHeader = req.headers['authorization'];
        if (!authHeader) return res.status(401).json({ error: 'No token provided' });

        const token = authHeader.split(' ')[1]; // Bearer <token>
        if (!token || !token.startsWith('mock_token_')) {
            return res.status(401).json({ error: 'Invalid token' });
        }

        const userId = token.replace('mock_token_', '');
        try {
            const result = await query('SELECT role FROM users WHERE id = $1', [userId]);
            if (result.rows.length === 0 || result.rows[0].role !== role) {
                return res.status(403).json({ error: 'Forbidden' });
            }
            next();
        } catch (err) {
            res.status(500).json({ error: 'Auth error' });
        }
    };
};

// --- User Management (Admin Only) ---
router.get('/users', requireRole('ADMIN'), async (req, res) => {
    try {
        const result = await query('SELECT id, username, role FROM users ORDER BY username');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

router.post('/users', requireRole('ADMIN'), async (req, res) => {
    const { username, password, role } = req.body; // In real app: Hash password!
    if (!username || !password || !role) return res.status(400).json({ error: 'Missing fields' });

    try {
        const check = await query('SELECT id FROM users WHERE username = $1', [username]);
        if (check.rows.length > 0) return res.status(400).json({ error: 'Username taken' });

        const result = await query(
            'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role',
            [username, password, role] // Storing plain text for demo as per previous pattern, normally hash
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

router.delete('/users/:id', requireRole('ADMIN'), async (req: any, res) => {
    const { id } = req.params;
    // Prevent self-deletion (rough check, strictly should check token user id)
    // For now we just trust the ID isn't the current admin's ID or UI handles it
    try {
        await query('DELETE FROM users WHERE id = $1', [id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// --- Products ---
router.post('/products/sync', async (req: any, res) => {
    const products = req.body;
    const results = [];

    for (const p of products) {
        try {
            // Check barcode
            const check = await query('SELECT * FROM products WHERE barcode = $1', [p.barcode]);
            if (check.rows.length > 0) {
                results.push({ temp_id: p.id, server_id: check.rows[0].id, status: 'synced' });
                continue;
            }

            const result = await query(
                'INSERT INTO products (barcode, name, price, stock_level) VALUES ($1, $2, $3, $4) RETURNING id',
                [p.barcode, p.name, p.price, p.stock_level]
            );

            results.push({ temp_id: p.id, server_id: result.rows[0].id, status: 'synced' });

            if (req.io) {
                req.io.emit('product:update', { ...p, id: result.rows[0].id });
            }

        } catch (err) {
            console.error('Error syncing product:', p.barcode, err);
            results.push({ temp_id: p.id, status: 'error' });
        }
    }

    res.json({ results });
});
router.get('/products', async (req, res) => {
    try {
        const result = await query('SELECT * FROM products ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// --- Products ---
// Only Admin can create products (ONLINE)
router.post('/products', requireRole('ADMIN'), async (req: any, res: any) => {
    const { barcode, name, price, stock_level } = req.body;
    try {
        const result = await query(
            'INSERT INTO products (barcode, name, price, stock_level) VALUES ($1, $2, $3, $4) RETURNING *',
            [barcode, name, price, stock_level]
        );
        const newProduct = result.rows[0];

        // Emit real-time update
        if (req.io) {
            req.io.emit('product:update', newProduct);
        }

        res.json(newProduct);
    } catch (err) {
        res.status(500).json({ error: 'Failed to create product' });
    }
});

// --- Analytics ---
router.get('/analytics/summary', requireRole('ADMIN'), async (req, res) => {
    try {
        const productsCount = await query('SELECT COUNT(*) FROM products');
        const transactionsCount = await query('SELECT COUNT(*) FROM transactions');
        const revenue = await query('SELECT SUM(total_amount) FROM transactions');
        const expenses = await query('SELECT SUM(amount) FROM expenses');

        const totalRevenue = parseFloat(revenue.rows?.[0]?.sum || '0');
        const totalExpenses = parseFloat(expenses.rows?.[0]?.sum || '0');

        res.json({
            totalRevenue,
            transactionCount: parseInt(transactionsCount.rows[0].count || '0'),
            productsCount: parseInt(productsCount.rows[0].count || '0'),
            netProfit: totalRevenue - totalExpenses
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Analytics error' });
    }
});

// --- Expenses ---
router.post('/expenses', requireRole('ADMIN'), async (req, res) => {
    const { description, amount, payment_method, mpesa_code, user_id } = req.body;
    try {
        const result = await query(
            'INSERT INTO expenses (description, amount, payment_method, mpesa_code, user_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [description, amount, payment_method, mpesa_code, user_id] // In real app use token user_id
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to record expense' });
    }
});

router.get('/expenses', requireRole('ADMIN'), async (req, res) => {
    try {
        const result = await query('SELECT * FROM expenses ORDER BY created_at DESC LIMIT 50');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch expenses' });
    }
});

// --- Transactions ---
router.post('/transactions/sync', async (req: any, res) => {
    const transactions = req.body; // Array of offline transactions
    const client = await import('./db').then(m => m.getClient());

    try {
        await client.query('BEGIN');

        const results = [];
        for (const tx of transactions) {
            // Check if already synced by offline_id
            const existing = await client.query('SELECT id FROM transactions WHERE offline_id = $1', [tx.offline_id]);
            if (existing.rows.length > 0) {
                results.push({ offline_id: tx.offline_id, status: 'already_synced' });
                continue;
            }

            // Insert Transaction
            const txRes = await client.query(
                `INSERT INTO transactions (user_id, total_amount, payment_method, tender_amount, change_amount, mpesa_code, status, offline_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'COMPLETED', $7, $8) RETURNING id`,
                [tx.user_id, tx.total_amount, tx.payment_method, tx.tender_amount, tx.change_amount, tx.mpesa_code, tx.offline_id, tx.created_at]
            );
            const txId = txRes.rows[0].id;

            // Insert Items and Update Stock
            for (const item of tx.items) {
                await client.query(
                    `INSERT INTO transaction_items (transaction_id, product_id, quantity, price_at_sale)
           VALUES ($1, $2, $3, $4)`,
                    [txId, item.product_id, item.quantity, item.price_at_sale]
                );

                // Decrement Stock
                await client.query(
                    `UPDATE products SET stock_level = stock_level - $1 WHERE id = $2`,
                    [item.quantity, item.product_id]
                );
            }
            results.push({ offline_id: tx.offline_id, status: 'synced', server_id: txId });

            // Emit transaction event
            if (req.io) {
                req.io.emit('transaction:new', { id: txId, total: tx.total_amount });
                // Also emit product updates if we want to be granular, or clients can refetch/decrement
                req.io.emit('inventory:decrement', { items: tx.items });
            }
        }

        await client.query('COMMIT');
        res.json({ results });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Sync failed' });
    } finally {
        client.release();
    }
});
