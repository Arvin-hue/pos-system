import request from 'supertest';
import express from 'express';
import { router } from '../src/routes';
import { query } from '../src/db';

// Mock DB
jest.mock('../src/db', () => ({
    query: jest.fn(),
}));

const app = express();
app.use(express.json());
app.use('/api', router);

describe('POS API Integration', () => {
    describe('GET /analytics/summary', () => {
        it('should return analytics data', async () => {
            // 1. Auth Check
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [{ role: 'ADMIN' }]
            });
            // 2. Count Products
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ count: '5' }] });
            // 3. Count Transactions
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ count: '10' }] });
            // 4. Sum Revenue
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ sum: '1000.50' }] });
            // 5. Sum Expenses
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ sum: '200.00' }] });

            const res = await request(app)
                .get('/api/analytics/summary')
                .set('Authorization', 'Bearer mock_token_1');

            expect(res.status).toBe(200);
            expect(res.body.productsCount).toBe(5);
            expect(res.body.transactionCount).toBe(10);
            expect(res.body.totalRevenue).toBe(1000.5);
        });
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/products', () => {
        it('should return list of products', async () => {
            (query as jest.Mock).mockResolvedValue({
                rows: [
                    { id: '1', name: 'Test Product', price: 10.0, stock_level: 100 }
                ]
            });

            const res = await request(app).get('/api/products');
            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(1);
            expect(res.body[0].name).toBe('Test Product');
        });
    });

    describe('POST /api/products', () => {
        it('should create a new product (Admin)', async () => {
            // 1. Auth Check
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [{ role: 'ADMIN' }]
            });
            // 2. Insert
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [
                    { id: '2', name: 'New Product', price: 20.0, stock_level: 50 }
                ]
            });

            const res = await request(app)
                .post('/api/products')
                .set('Authorization', 'Bearer mock_token_1')
                .send({
                    barcode: '123456',
                    name: 'New Product',
                    price: 20.0,
                    stock_level: 50
                });

            expect(res.status).toBe(200);
            expect(res.body.name).toBe('New Product');
        });

        it('should fail to create product (Cashier)', async () => {
            // 1. Auth Check (Cashier)
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [{ role: 'CASHIER' }]
            });

            const res = await request(app)
                .post('/api/products')
                .set('Authorization', 'Bearer mock_token_2')
                .send({
                    barcode: '111', name: 'Fail', price: 1, stock_level: 1
                });

            expect(res.status).toBe(403);
        });

        it('should fail without token', async () => {
            const res = await request(app)
                .post('/api/products')
                .send({ barcode: '111' });
            expect(res.status).toBe(401);
        });
    });
    describe('POST /api/auth/login', () => {
        it('should login successfully with correct credentials', async () => {
            (query as jest.Mock).mockResolvedValue({
                rows: [
                    { id: '1', username: 'admin', role: 'ADMIN' }
                ]
            });

            const res = await request(app)
                .post('/api/auth/login')
                .send({ username: 'admin', password: 'any_password_mocked' });

            expect(res.status).toBe(200);
            expect(res.body).toHaveProperty('token');
            expect(res.body.user.username).toBe('admin');
        });

        it('should fail with invalid credentials', async () => {
            (query as jest.Mock).mockResolvedValue({
                rows: []
            });

            const res = await request(app)
                .post('/api/auth/login')
                .send({ username: 'wrong', password: 'wrong' });

            expect(res.status).toBe(401);
        });
    });

    describe('User Management', () => {
        it('should list users (Admin)', async () => {
            // 1. Auth Check
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ role: 'ADMIN' }] });
            // 2. Query Users
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [
                    { id: '1', username: 'admin', role: 'ADMIN' },
                    { id: '2', username: 'cashier', role: 'CASHIER' }
                ]
            });

            const res = await request(app)
                .get('/api/users')
                .set('Authorization', 'Bearer mock_token_1');

            expect(res.status).toBe(200);
            expect(res.body).toHaveLength(2);
        });

        it('should create user (Admin)', async () => {
            // 1. Auth Check
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ role: 'ADMIN' }] });
            // 2. Check Username
            (query as jest.Mock).mockResolvedValueOnce({ rows: [] });
            // 3. Insert User
            (query as jest.Mock).mockResolvedValueOnce({
                rows: [{ id: '3', username: 'newuser', role: 'CASHIER' }]
            });

            const res = await request(app)
                .post('/api/users')
                .set('Authorization', 'Bearer mock_token_1')
                .send({ username: 'newuser', password: '123', role: 'CASHIER' });

            expect(res.status).toBe(200);
            expect(res.body.username).toBe('newuser');
        });

        it('should prevent deleting user if not admin', async () => {
            // 1. Auth Check
            (query as jest.Mock).mockResolvedValueOnce({ rows: [{ role: 'CASHIER' }] });

            const res = await request(app)
                .delete('/api/users/2')
                .set('Authorization', 'Bearer mock_token_2');

            expect(res.status).toBe(403);
        });
    });
});
