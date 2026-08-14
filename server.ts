import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { dbService, hashPassword } from "./src/db/dbService.js";
import {
  UserRole,
  UserStatus,
  EmployeeStatus,
  SiteStatus,
  AttendanceStatus,
  SalaryStatus
} from "./src/types.js";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 10mb limit for DB backups and profile photos
app.use(express.json({ limit: "10mb" }));

// Custom middleware to authenticate sessions via headers
interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: UserRole;
    name: string;
  };
}

const authenticateSession = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const userId = authHeader.substring(7);
    const user = dbService.getUserById(userId);
    if (user && user.status === UserStatus.ACTIVE) {
      req.user = {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name
      };
    }
  }
  next();
};

app.use(authenticateSession as any);

// RBAC Middleware
const requireRole = (roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Authentication is required." });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden. You must be one of: ${roles.join(", ")}` });
    }
    next();
  };
};

// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================

// Get currently logged-in user profile
app.get("/api/auth/me", (req: AuthRequest, res) => {
  if (!req.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const user = dbService.getUserById(req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  const { password: _, ...userInfo } = user;
  res.json({ user: userInfo });
});

// Login
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  const cleanUsername = String(username).trim();
  const cleanPassword = String(password).trim();

  // Ensure default data exists
  dbService.seedDataIfEmpty();

  // Allows login by username, email, phone, or id
  let user = dbService.getUserByEmailOrPhone(cleanUsername);
  if (!user && (cleanUsername.toLowerCase() === "admin" || cleanUsername === "u-admin")) {
    dbService.seedDataIfEmpty();
    user = dbService.getUserById("u-admin");
  }

  if (!user) {
    return res.status(401).json({ error: "Invalid login credentials. User not found." });
  }

  const hashedInput = hashPassword(cleanPassword);
  const rawHashedInput = hashPassword(String(password));
  const isMatch = 
    (user.password === password) || 
    (user.password === cleanPassword) || 
    (user.password === hashedInput) ||
    (user.password === rawHashedInput);

  if (!isMatch) {
    return res.status(401).json({ error: "Invalid password. Default password is 'admin123' or use Reset Password." });
  }

  if (user.role !== UserRole.ADMIN) {
    return res.status(403).json({ error: "Access denied. Only administrators are authorized to access this ERP system." });
  }

  if (user.status === UserStatus.INACTIVE) {
    return res.status(403).json({ error: "Your account is deactivated" });
  }

  dbService.logActivity(user.name, "Logged in to the dashboard");

  // Send back user info without password
  const { password: _, ...userInfo } = user;
  res.json({ user: userInfo, token: user.id });
});

// Logout
app.post("/api/auth/logout", (req: AuthRequest, res) => {
  if (req.user) {
    dbService.logActivity(req.user.name, "Logged out from the system");
  }
  res.json({ success: true });
});

// Instant Default Admin Password Reset (No Email, No OTP)
app.post("/api/auth/instant-reset", (req, res) => {
  dbService.seedDataIfEmpty();
  let adminUser = dbService.getUserById("u-admin") || dbService.getUserByEmailOrPhone("admin");
  
  if (!adminUser) {
    dbService.seedDataIfEmpty();
    adminUser = dbService.getUserById("u-admin");
  }

  if (adminUser) {
    dbService.updateUser(adminUser.id, { password: "admin123" });
  }

  dbService.logActivity("Admin Panel", "Password instantly reset to default (admin123)");

  res.json({
    success: true,
    message: "The password for administrator 'admin' has been instantly reset to the default 'admin123'. You can now log in."
  });
});

// Change Password
app.post("/api/auth/change-password", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { oldPassword, newPassword } = req.body;

  const user = dbService.getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });

  const hashedOld = hashPassword(oldPassword);
  const isMatch = (user.password === oldPassword) || (user.password === hashedOld);
  if (!isMatch) {
    return res.status(400).json({ error: "Incorrect old password" });
  }

  dbService.updateUser(user.id, { password: newPassword });
  dbService.logActivity(user.name, "Changed login password");
  res.json({ success: true });
});

// ==========================================
// 2. DASHBOARD ENDPOINTS
// ==========================================

// LIGHTWEIGHT SYNC CHECK ENDPOINT
app.get("/api/sync/check", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });

  const clientVersions = {
    employees: parseInt(req.query.employees as string, 10) || 0,
    sites: parseInt(req.query.sites as string, 10) || 0,
    attendance: parseInt(req.query.attendance as string, 10) || 0,
    salaries: parseInt(req.query.salaries as string, 10) || 0,
    settings: parseInt(req.query.settings as string, 10) || 0,
  };

  const serverVersions = dbService.getModuleVersions();

  const changed: string[] = [];
  if (clientVersions.employees !== serverVersions.employees) changed.push("employees");
  if (clientVersions.sites !== serverVersions.sites) changed.push("sites");
  if (clientVersions.attendance !== serverVersions.attendance) changed.push("attendance");
  if (clientVersions.salaries !== serverVersions.salaries) changed.push("salaries");
  if (clientVersions.settings !== serverVersions.settings) changed.push("settings");

  res.json({
    upToDate: changed.length === 0,
    versions: serverVersions,
    changed
  });
});

app.get("/api/dashboard/stats", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const stats = dbService.getDashboardStats(req.user.id);
  const activities: any[] = [];
  res.json({ stats, activities });
});

// ==========================================
// 3. EMPLOYEE MANAGEMENT ENDPOINTS
// ==========================================

app.get("/api/employees", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const emps = dbService.getEmployees(req.user.id);
  res.json(emps);
});

app.get("/api/employees/:id", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const emp = dbService.getEmployeeById(req.params.id, req.user.id);
  if (!emp) return res.status(404).json({ error: "Employee not found" });
  res.json(emp);
});

app.post("/api/employees", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const empData = req.body;
  if (!empData.name || !empData.trade) {
    return res.status(400).json({ error: "Employee Name and Trade are required" });
  }

  const created = dbService.createEmployee(empData, req.user.id);
  dbService.logActivity(req.user.name, `Registered new employee ${created.name} (${created.trade})`);
  res.status(201).json(created);
});

app.put("/api/employees/:id", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const updated = dbService.updateEmployee(req.params.id, req.body, req.user.id);
  if (!updated) return res.status(404).json({ error: "Employee not found" });

  dbService.logActivity(req.user.name, `Updated employee profile for ${updated.name}`);
  res.json(updated);
});

app.delete("/api/employees/:id", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const emp = dbService.getEmployeeById(req.params.id, req.user.id);
  if (!emp) return res.status(404).json({ error: "Employee not found" });

  const success = dbService.deleteEmployee(req.params.id, req.user.id);
  if (!success) return res.status(404).json({ error: "Employee not found" });

  dbService.logActivity(req.user.name, `Deleted employee ${emp.name}`);
  res.json({ success: true });
});

// Bulk Import Employees
app.post("/api/employees/bulk-import", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { list } = req.body;
  if (!Array.isArray(list)) return res.status(400).json({ error: "Invalid data format" });

  const imported: any[] = [];
  list.forEach(item => {
    if (item.name && item.trade) {
      const created = dbService.createEmployee(item, req.user!.id);
      imported.push(created);
    }
  });

  dbService.logActivity(req.user.name, `Bulk imported ${imported.length} employees`);
  res.json({ success: true, count: imported.length, data: imported });
});

// ==========================================
// 4. SITE MANAGEMENT ENDPOINTS
// ==========================================

app.get("/api/sites", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json(dbService.getSites(req.user.id));
});

app.post("/api/sites", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { name, clientName, clientPhone, location, workType, budget, paymentReceived, paymentDate, paymentNotes, assignedEmployeeIds } = req.body;
  if (!name || !clientName) {
    return res.status(400).json({ error: "Site Name and Client Name are required" });
  }

  const created = dbService.createSite({
    name,
    clientName,
    clientPhone,
    location,
    workType,
    budget: Number(budget) || 0,
    paymentReceived: Number(paymentReceived) || 0,
    paymentDate,
    paymentNotes,
    assignedEmployeeIds
  }, req.user.id);
  dbService.logActivity(req.user.name, `Created construction site: ${created.name}`);
  res.json(created);
});

app.put("/api/sites/:id", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const updated = dbService.updateSite(req.params.id, req.body, req.user.id);
  if (!updated) return res.status(404).json({ error: "Site not found" });

  dbService.logActivity(req.user.name, `Updated construction site: ${updated.name}`);
  res.json(updated);
});

app.delete("/api/sites/:id", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const site = dbService.getSiteById(req.params.id, req.user.id);
  const success = dbService.deleteSite(req.params.id, req.user.id);
  if (!success) return res.status(404).json({ error: "Site not found" });

  dbService.logActivity(req.user.name, `Removed construction site: ${site ? site.name : req.params.id}`);
  res.json({ success: true });
});

// ==========================================
// 5. ATTENDANCE MANAGEMENT ENDPOINTS
// ==========================================

app.get("/api/attendance", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json(dbService.getAttendance(req.user.id));
});

app.get("/api/attendance/by-date-site", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { date, siteId } = req.query;
  if (!date || !siteId) return res.status(400).json({ error: "date and siteId are required" });
  res.json(dbService.getAttendanceByDateAndSite(date as string, siteId as string, req.user.id));
});

app.post("/api/attendance/mark", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { attendanceList } = req.body;
  if (!Array.isArray(attendanceList)) return res.status(400).json({ error: "attendanceList must be an array" });

  // Prevent duplicate attendance entries for today
  const existingAttendance = dbService.getAttendance(req.user.id);
  const hasDuplicate = attendanceList.some(att => 
    existingAttendance.some(ea => ea.employeeId === att.employeeId && ea.date === att.date)
  );

  if (hasDuplicate) {
    return res.status(400).json({ error: "Today's attendance has already been marked." });
  }

  dbService.markAttendance(attendanceList, req.user.id);
  
  if (attendanceList.length > 0) {
    const site = dbService.getSiteById(attendanceList[0].siteId, req.user.id);
    dbService.logActivity(
      req.user.name,
      `Recorded attendance for ${attendanceList.length} employees on ${attendanceList[0].date} at ${site ? site.name : "site"}`
    );
  }

  res.json({ success: true });
});

app.post("/api/attendance/unmark", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { date, siteId } = req.body;
  if (!date) return res.status(400).json({ error: "date is required" });

  dbService.unmarkAttendance(date as string, siteId as string || undefined, req.user.id);

  const site = siteId ? dbService.getSiteById(siteId as string, req.user.id) : null;
  dbService.logActivity(
    req.user.name,
    `Reset attendance (set as unmarked) on ${date}${site ? ` at ${site.name}` : ""}`
  );

  res.json({ success: true });
});

// ==========================================
// 6. SALARY AND PAYROLL ENDPOINTS
// ==========================================

app.get("/api/salaries", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { month } = req.query;
  let salaries = dbService.getSalaries(req.user.id);
  if (month) {
    salaries = salaries.filter(s => s.month === month);
  }
  res.json(salaries);
});

app.get("/api/salaries/calculate", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { employeeId, month, siteId } = req.query;
  if (!employeeId || !month) return res.status(400).json({ error: "employeeId and month are required" });

  const calculated = dbService.calculateSalaryForMonth(employeeId as string, month as string, siteId as string || undefined, req.user.id);
  if (!calculated) return res.status(404).json({ error: "Employee not found or calculation failed" });

  res.json(calculated);
});

app.post("/api/salaries/save", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const salary = req.body;
  if (!salary.employeeId || !salary.month) return res.status(400).json({ error: "employeeId and month are required" });

  const saved = dbService.saveSalary(salary, req.user.id);
  const emp = dbService.getEmployeeById(salary.employeeId, req.user.id);
  dbService.logActivity(req.user.name, `Saved salary sheet for ${emp ? emp.name : "employee"} for ${salary.month}`);
  res.json(saved);
});

// ==========================================
// 7. PAYMENTS ENDPOINTS
// ==========================================

app.get("/api/payments", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/payments/pay", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const { salaryId, amount } = req.body;
  if (!salaryId || !amount) {
    return res.status(400).json({ error: "salaryId and amount are required" });
  }

  const success = dbService.makeSalaryPayment(salaryId, Number(amount), req.user.id);
  if (!success) return res.status(404).json({ error: "Salary sheet not found or transaction failed" });

  res.json({ success: true });
});

// ==========================================
// 8. EXPENSE ENDPOINTS (Pruned / Safe Stubs)
// ==========================================

app.get("/api/expenses", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/expenses", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  res.json({});
});

app.delete("/api/expenses/:id", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  res.json({ success: true });
});

// ==========================================
// 9. MATERIAL ENDPOINTS (Pruned / Safe Stubs)
// ==========================================

app.get("/api/materials", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/materials", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  res.json({});
});

app.put("/api/materials/:id", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  res.json({});
});

app.get("/api/materials/history", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/materials/transaction", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  res.json({});
});

// ==========================================
// 10. LEAVE MANAGEMENT ENDPOINTS (Pruned / Safe Stubs)
// ==========================================

app.get("/api/leaves", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/leaves", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.EMPLOYEE]), (req: AuthRequest, res) => {
  res.json({});
});

app.post("/api/leaves/:id/status", requireRole([UserRole.ADMIN, UserRole.SUPERVISOR]), (req: AuthRequest, res) => {
  res.json({});
});

// ==========================================
// 11. HOLIDAY ENDPOINTS (Pruned / Safe Stubs)
// ==========================================

app.get("/api/holidays", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/holidays", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  res.json({});
});

app.delete("/api/holidays/:id", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  res.json({ success: true });
});

// ==========================================
// 12. NOTIFICATIONS ENDPOINTS (Pruned / Safe Stubs)
// ==========================================

app.get("/api/notifications", (req: AuthRequest, res) => {
  res.json([]);
});

app.post("/api/notifications/read", (req: AuthRequest, res) => {
  res.json({ success: true });
});

app.post("/api/notifications/read-all", (req: AuthRequest, res) => {
  res.json({ success: true });
});

// ==========================================
// 13. SETTINGS ENDPOINTS
// ==========================================

app.get("/api/settings", (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  res.json(dbService.getSettings(req.user.id));
});

app.put("/api/settings", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthorized" });
  const updated = dbService.updateSettings(req.body, req.user.id);
  dbService.logActivity(req.user.name, `Updated company configuration parameters`);
  res.json(updated);
});

// ==========================================
// 14. BACKUP & RESTORE ENDPOINTS (Local Filesystem Enabled)
// ==========================================

app.get("/api/database/backup", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  try {
    const SQLITE_DB_FILE = path.join(process.cwd(), "data", "buildmaster_erp.db");
    
    // Save a timestamped copy locally in the server's data/backups folder
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFilename = `manual_backup_${timestamp}.db`;
    const backupsDir = path.join(process.cwd(), "data", "backups");
    
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }
    
    const destPath = path.join(backupsDir, backupFilename);
    fs.copyFileSync(SQLITE_DB_FILE, destPath);
    
    dbService.logActivity(
      req.user?.name || "Admin",
      `Created local database backup file: ${backupFilename}`
    );
    
    res.download(SQLITE_DB_FILE, `buildmaster_erp_backup_${new Date().toISOString().split("T")[0]}.db`);
  } catch (err: any) {
    console.error("Local backup creation failed:", err);
    res.status(500).json({ error: "Failed to generate local backup files: " + err.message });
  }
});

app.post("/api/database/restore", requireRole([UserRole.ADMIN]), (req: AuthRequest, res) => {
  try {
    const { databaseBase64 } = req.body;
    if (!databaseBase64) {
      return res.status(400).json({ error: "No backup database file was supplied." });
    }

    const buffer = Buffer.from(databaseBase64, "base64");
    
    // Basic verification: does it start with SQLite header?
    const headerString = buffer.toString("utf8", 0, 16);
    if (!headerString.startsWith("SQLite format 3")) {
      return res.status(400).json({ error: "The provided file is not a valid SQLite 3 database file." });
    }

    const SQLITE_DB_FILE = path.join(process.cwd(), "data", "buildmaster_erp.db");
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const safetyFilename = `pre_restore_safety_${timestamp}.db`;
    const backupsDir = path.join(process.cwd(), "data", "backups");
    
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }
    
    // Save safety copy of the current active database file
    if (fs.existsSync(SQLITE_DB_FILE)) {
      fs.copyFileSync(SQLITE_DB_FILE, path.join(backupsDir, safetyFilename));
    }

    // Close active database connections so we can overwrite the file safely
    dbService.close();

    // Overwrite the database file with the uploaded binary
    fs.writeFileSync(SQLITE_DB_FILE, buffer);

    // Reopen the connection
    dbService.reopen();

    dbService.logActivity(
      req.user?.name || "Admin",
      `Restored SQLite database successfully. Safety copy saved as ${safetyFilename}`
    );

    res.json({ success: true, safetyCopy: safetyFilename });
  } catch (err: any) {
    console.error("Database restoration failed:", err);
    try {
      dbService.reopen();
    } catch (reopenErr) {
      console.error("Failed to reopen database after restore error:", reopenErr);
    }
    res.status(500).json({ error: err.message || "Failed to restore backup." });
  }
});

// ==========================================
// 15. VITE / STATIC FILE SERVING MIDDLEWARE
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BuildMaster ERP full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
