# E2E Tests

This directory contains End-to-End tests using Playwright.

## Setup

1.  Initialize Playwright (if not already done):
    ```bash
    npm init playwright@latest
    ```
    Select `TypeScript` and point the test directory to `tests/e2e`.

2.  Install browsers:
    ```bash
    npx playwright install
    ```

## Running Tests

1.  Ensure the POS System is running (Client at 5173, Server at 3000).
2.  Run tests:
    ```bash
    npx playwright test
    ```
