import React, { useState, useEffect } from 'react';
import { fetchUsers, createUser, deleteUser } from '../api';

export const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [formData, setFormData] = useState({ username: '', password: '', role: 'CASHIER' });
    const [error, setError] = useState('');

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            const res = await fetchUsers();
            setUsers(res.data);
        } catch (err) {
            console.error('Failed to load users', err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await createUser(formData);
            setFormData({ username: '', password: '', role: 'CASHIER' });
            loadUsers();
            setError('');
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.error || 'Failed to create user');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        try {
            await deleteUser(id);
            loadUsers();
        } catch (err) {
            console.error('Failed to delete user', err);
            alert('Failed to delete user');
        }
    };

    return (
        <div className="product-management"> {/* Reusing similar container style */}
            <h1>User Management</h1>

            <div className="add-product-form"> {/* Reusing form style */}
                <h2>Add New User</h2>
                {error && <p style={{ color: 'red' }}>{error}</p>}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Username</label>
                        <input
                            type="text"
                            value={formData.username}
                            onChange={e => setFormData({ ...formData, username: e.target.value })}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="text" // Visible for admin creation simplicity, or type="password"
                            value={formData.password}
                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Role</label>
                        <select
                            value={formData.role}
                            onChange={e => setFormData({ ...formData, role: e.target.value })}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                        >
                            <option value="CASHIER">Cashier</option>
                            <option value="ADMIN">Admin</option>
                        </select>
                    </div>
                    <button type="submit">Create User</button>
                </form>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => (
                        <tr key={user.id}>
                            <td>{user.username}</td>
                            <td>{user.role}</td>
                            <td>
                                <button
                                    onClick={() => handleDelete(user.id)}
                                    style={{ backgroundColor: '#dc3545', padding: '5px 10px', fontSize: '0.8rem' }}
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
