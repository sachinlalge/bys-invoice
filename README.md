# Bombay Yacht Sailing — Invoice & Receipt Management

A React and Vite web application for creating, managing, previewing, printing, and exporting invoices and payment receipts for **Bombay Yacht Sailing**.

## Tech Stack

- **Frontend:** React 18, Vite 6
- **Styling:** Tailwind CSS 3, PostCSS
- **Icons:** `lucide-react`
- **PDF Export:** `html2pdf.js`

## Features

- **Dashboard:** Manage bookings, invoices, and payment receipts from a central view.
- **Invoice & Receipt Creation/Editing:** Dedicated forms and printable templates (`InvoiceForm`, `InvoiceTemplate`, `ReceiptForm`, `ReceiptTemplate`).
- **Live Preview, Print & PDF Export:** Preview formatted documents in `LivePreviewModal`, print directly, or export to PDF via `html2pdf.js`.
- **Sequential Document Numbering:** Generates `BYS-INV-<year>-XXX` and `BYS-REC-<year>-XXX` numbers independently without reusing deleted numbers.
- **Indian Currency Formatting:** Formats INR amounts and converts totals into Indian numbering words (Lakhs/Thousands).
- **Company Settings & Persistence:** Stores company profile, bookings, invoices, and receipts in browser `localStorage`, with image compression for custom company logos.

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation

```bash
npm install
```

### Development

Start the Vite dev server (configured on port `3000` in `vite.config.js`):

```bash
npm run dev
```

### Build & Preview

```bash
npm run build
npm run preview
```

### Verification Tests

Run the utility verification script with Node.js:

```bash
node test/verify_all.js
```

## Project Structure

```text
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── public/
│   └── assets/
│       └── Logo.png
├── src/
│   ├── App.jsx
│   ├── index.css
│   ├── main.jsx
│   ├── assets/
│   │   └── defaultLogo.js
│   ├── components/
│   │   ├── CompanySettingsModal.jsx
│   │   ├── Dashboard.jsx
│   │   ├── DeleteConfirmModal.jsx
│   │   ├── DocumentSelectorModal.jsx
│   │   ├── InvoiceForm.jsx
│   │   ├── InvoiceTemplate.jsx
│   │   ├── LivePreviewModal.jsx
│   │   ├── Navbar.jsx
│   │   ├── ReceiptForm.jsx
│   │   └── ReceiptTemplate.jsx
│   └── utils/
│       ├── calculations.js
│       ├── formatters.js
│       ├── imageCompressor.js
│       ├── numbering.js
│       └── storage.js
└── test/
    └── verify_all.js
```
