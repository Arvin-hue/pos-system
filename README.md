# POS System - Quick Start

## Prerequisites
- Node.js (v18+)
- Docker & Docker Compose

## Setup & Run

1.  **Install Dependencies**
    ```bash
    cd client
    npm install
    cd ../server
    npm install
    ```

2.  **Start Services (Database + Server + Client)**
    ```bash
    # From root directory
    docker-compose up --build
    ```

    *Alternatively, run locally:*
    -   **Database**: Ensure Postgres is running on port 5432 (or use docker-compose for just db).
    -   **Server**: `cd server && npm run dev`
    -   **Client**: `cd client && npm run dev`

3.  **Access the App**
    -   Frontend: [http://localhost:5173](http://localhost:5173)
    -   Backend API: [http://localhost:3000](http://localhost:3000)

## Features Implemented
-   **Offline-First**: Uses IndexedDB (Dexie.js) for product storage and transactions. Works without network.
-   **Real-time Sync**: Socket.io pushes stock updates to all connected clients instantly.
-   **Background Sync**: Re-connects and pushes offline transactions to the server automatically.
-   **POS Terminal**: Search products, add to cart, checkout with Cash/Card.
-   **Product Management**: Add new products (updates real-time).

## Testing
-   Open two browser windows.
-   Add a product in one window.
-   See it appear in the other window instantly.
-   Make a sale in one window.
-   See stock decrease in the other window.
-   Disconnect network (Offline mode), make a sale, reconnect -> Verify sync.
