# BuildMaster ERP - Enterprise Construction & Workforce Management System

**BuildMaster ERP** is a full-stack, enterprise-grade Construction Management & Workforce ERP application. It provides real-time site tracking, worker attendance, automated daily salary & monthly payroll processing, house owner/client payment tracking, material expenses, company branding settings, and comprehensive financial reports.

---

## 🚀 Key Modules & Features

- **🔐 Authentication & RBAC Security**: Role-based Access Control supporting Administrators, Site Supervisors, Accountants, and Employees with secure password hashing and session tokens.
- **👷 Employee & Workforce Management**: Complete worker profiles including trade specializations, daily wage rates, contact numbers, Aadhaar/ID documents, bank account details, emergency contacts, and profile photos.
- **🏗️ Construction Site & Client Management**: Real-time project tracking, client contact details, site location, work type, budget allocation, total payments received, and assigned workforce.
- **📅 Daily Attendance Tracking**: Daily present, half-day, absent, and overtime tracking linked directly to sites and workers.
- **💰 Payroll & Salary Invoicing**: Automated monthly net salary calculations, advance deduction management, basic salary computation, and downloadable professional PDF salary invoices.
- **🏠 House Owner & Client Payment Ledger**: Record milestone-based payments from clients/house owners with work type, payment method (UPI, Bank Transfer, Cheque, Cash), and notes.
- **🏢 Custom Company Branding & Reports**: Upload corporate logo, tax ID/GSTIN, official address, and customize invoice/report headers for PDF downloads and printing.
- **💾 Dual Database Engine (XAMPP MySQL & SQLite)**: Supports seamless XAMPP MySQL database server connection (`localhost:3306`) with zero-configuration fallback to local transactional SQLite.
- **📧 Email Password Reset**: Integrated SMTP service for secure OTP-based password resets.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, TailwindCSS v4, Lucide Icons, Motion (Framer Motion).
- **Backend**: Node.js, Express, TypeScript (`tsx`).
- **Database Engine**: XAMPP MySQL / MariaDB (`mysql2`) with automatic SQLite fallback (`better-sqlite3`).
- **Document & PDF Generation**: `jspdf`, `html2canvas`.
- **Bundler & Build Tooling**: Vite 6, `esbuild`.

---

## 📦 System Requirements

- **Node.js**: v18.0.0 or higher.
- **Package Manager**: `npm` (v9 or higher).
- **XAMPP (Optional for MySQL)**: XAMPP Control Panel with Apache & MySQL.

---

## ⚙️ Configuration (`.env`)

Create or edit the `.env` file in the project root folder:

```env
# Database Configuration (XAMPP MySQL Default Settings)
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=
DB_NAME=buildmaster_erp

# SMTP Configuration (Optional Secure Email Password Reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=BuildMaster <noreply@buildmaster-erp.com>
```

---

## 🚦 How to Run the Project

### Option 1: Standard Development Server (Node.js)

1. Open Command Prompt / Terminal in the project folder:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open your browser at:
   **`http://localhost:3000`**

---

### Option 2: Running with XAMPP (MySQL & phpMyAdmin)

1. Open **XAMPP Control Panel** and click **Start** next to **MySQL** (and **Apache**).
2. *(Optional)* Open **phpMyAdmin** at `http://localhost/phpmyadmin`. You can import `buildmaster_erp.sql` or let the server automatically create the `buildmaster_erp` database and table structures on first run.
3. Launch the application using the 1-click Windows batch script:
   - Double-click **`xampp-start.bat`**
   - Or run `npm run dev` in Command Prompt.
4. Access the web application at **`http://localhost:3000`**.

---

## 🔑 Initial Administrator Credentials (Fresh System)

Upon first run, the system initializes with a clean default Administrator account:

| Field | Value |
| :--- | :--- |
| **Username** | `admin` |
| **Password** | `admin123` |
| **Role** | Administrator |

> **Security Note**: Once logged in, go to **Settings** or **Users Management** to update your administrator password and corporate details.

---

## 📂 Project Directory Structure

```text
buildmaster-erp/
├── .env                  # Environment configuration file
├── .env.example          # Sample environment variables
├── .htaccess             # Apache reverse proxy config for XAMPP
├── buildmaster_erp.sql   # SQL export schema for phpMyAdmin
├── index.html            # Web entry point
├── package.json          # Dependencies & scripts
├── README.md             # Master system documentation
├── server.ts             # Express full-stack API server
├── xampp-start.bat       # Windows 1-click launcher for XAMPP
├── data/                 # SQLite database storage (fallback)
└── src/
    ├── components/       # UI Views (Attendance, Employees, Sites, Payroll, Settings, etc.)
    ├── db/               # Relational Database Service (MySQL & SQLite engine)
    ├── main.tsx          # React application root entry point
    ├── types.ts          # TypeScript domain interfaces
    └── index.css         # Styling rules
```

---

## 📄 Production Build & Clean

- **Compile Production Bundle**:
  ```bash
  npm run build
  ```
- **Start Production Server**:
  ```bash
  npm run start
  ```
- **Type Checking & Linting**:
  ```bash
  npm run lint
  ```
