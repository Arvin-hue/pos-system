import axios from 'axios';
export type { User } from '../../shared/types';

const API_URL = 'http://localhost:3000/api';

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to requests if available
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const syncTransactions = async (transactions: any[]) => {
    return api.post('/transactions/sync', transactions);
};

export const fetchProducts = async () => {
    return api.get('/products');
};

export const syncProducts = async (products: any[]) => {
    return api.post('/products/sync', products);
};

export const createProduct = async (product: any) => {
    return api.post('/products', product);
};

export const login = async (username: string, password: string) => {
    return api.post('/auth/login', { username, password });
};

// User Management
export const fetchUsers = async () => {
    return api.get('/users');
};

export const createUser = async (user: any) => {
    return api.post('/users', user);
};

export const deleteUser = async (id: string) => {
    return api.delete(`/users/${id}`);
};

// Expenses
export const createExpense = async (expense: any) => {
    return api.post('/expenses', expense);
};

export const fetchExpenses = async () => {
    return api.get('/expenses');
};
