import { test, expect } from '@playwright/test';

test.describe('POS System E2E', () => {
    test.beforeEach(async ({ page }) => {
        // Go to the POS app
        await page.goto('http://localhost:5173');

        // Handle Login
        // Note: We might be redirected to /login immediately
        await expect(page).toHaveURL('http://localhost:5173/login');

        await page.fill('input[type="text"]', 'admin');
        await page.fill('input[type="password"]', 'hashed_password_123');
        await page.click('button:has-text("Login")');

        // Wait for redirect to home
        await expect(page).toHaveURL('http://localhost:5173/');
    });

    test('should allow adding a product and checking out', async ({ page }) => {
        // 1. Navigate to Product Management to ensure we have a product
        await page.click('text=Products');
        await expect(page).toHaveURL('http://localhost:5173/products');

        // 2. Add a new product
        const barcode = `TEST-${Date.now()}`;
        await page.fill('input[type="text"] >> nth=0', barcode); // Barcode
        await page.fill('input[type="text"] >> nth=1', 'Test Item'); // Name
        await page.fill('input[type="number"] >> nth=0', '10.50'); // Price
        await page.fill('input[type="number"] >> nth=1', '100'); // Stock
        await page.click('button:has-text("Add Product")');

        // Handle alert
        page.on('dialog', dialog => dialog.accept());

        // 3. Go back to POS
        await page.click('text=POS');
        await expect(page).toHaveURL('http://localhost:5173/');

        // 4. Search for the product
        await page.fill('input[placeholder*="Search"]', barcode);

        // 5. Click the product to add to cart
        await page.click(`text=Test Item`);

        // 6. Verify cart
        await expect(page.locator('.cart-item')).toContainText('Test Item');
        await expect(page.locator('.total')).toContainText('Total: $10.50');

        // 7. Checkout
        await page.click('button:has-text("Pay Cash")');

        // 8. Verify success (Alert handled by listener or implicit)
        // In a real app, we might check for a toast or a cleared cart
        await expect(page.locator('.cart-item')).toHaveCount(0);
    });
});
