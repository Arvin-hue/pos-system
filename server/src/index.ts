```typescript
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { query } from './db';
import { router } from './routes';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Allow all for demo
    methods: ['GET', 'POST']
  }
});

const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Attach io to request for use in routes
app.use((req: any, res, next) => {
  req.io = io;
  next();
});

// Initialize Database Schema
const initDb = async () => {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await query(schemaSql);
    console.log('Database schema initialized');
    
    // Seed default admin if not exists
    const adminCheck = await query("SELECT * FROM users WHERE username = 'admin'");
    if (adminCheck.rows.length === 0) {
      await query(
        "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)",
        ['admin', 'hashed_password_123', 'ADMIN']
      );
      console.log('Default admin user created');
    }

    // Seed default cashier if not exists
    const cashierCheck = await query("SELECT * FROM users WHERE username = 'cashier'");
    if (cashierCheck.rows.length === 0) {
      await query(
        "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)",
        ['cashier', 'hashed_password_123', 'CASHIER']
      );
      console.log('Default cashier user created');
    }

  } catch (err) {
    console.error('Failed to initialize database:', err);
  }
};

app.use('/api', router);

app.get('/', (req, res) => {
  res.send('POS Server is running');
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

httpServer.listen(port, async () => {
  await initDb();
  console.log(`Server is running on port ${ port } `);
});
```
