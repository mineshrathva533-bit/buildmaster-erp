-- BuildMaster ERP Database Schema & Initial Data Export for XAMPP (MySQL / MariaDB / phpMyAdmin)
-- Host: localhost
-- Database: buildmaster_erp

CREATE DATABASE IF NOT EXISTS `buildmaster_erp` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `buildmaster_erp`;

SET FOREIGN_KEY_CHECKS = 0;

-- --------------------------------------------------------
-- Table structure for `metadata`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `metadata`;
CREATE TABLE `metadata` (
  `key` VARCHAR(191) NOT NULL,
  `value` TEXT,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `users`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` VARCHAR(191) NOT NULL,
  `username` VARCHAR(191) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(50) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `employeeId` VARCHAR(191) DEFAULT NULL,
  `companyName` VARCHAR(191) DEFAULT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `company_settings`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `company_settings`;
CREATE TABLE `company_settings` (
  `userId` VARCHAR(191) NOT NULL,
  `companyName` VARCHAR(191) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `contact` VARCHAR(191) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `gstNumber` VARCHAR(191) DEFAULT NULL,
  `currencySymbol` VARCHAR(10) DEFAULT '₹',
  `companyLogo` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `employees`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `employees`;
CREATE TABLE `employees` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `name` VARCHAR(191) NOT NULL,
  `trade` VARCHAR(100) DEFAULT NULL,
  `dailySalary` INT DEFAULT 0,
  `joiningDate` VARCHAR(50) DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'Active',
  `phone` VARCHAR(50) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `aadhaarNumber` VARCHAR(50) DEFAULT NULL,
  `photoUrl` TEXT DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `emergencyContact` TEXT DEFAULT NULL,
  `bankDetails` TEXT DEFAULT NULL,
  `documents` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_employees_userId` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `sites`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `sites`;
CREATE TABLE `sites` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `name` VARCHAR(191) NOT NULL,
  `clientName` VARCHAR(191) DEFAULT NULL,
  `clientPhone` VARCHAR(50) DEFAULT NULL,
  `location` TEXT DEFAULT NULL,
  `workType` VARCHAR(191) DEFAULT NULL,
  `budget` INT DEFAULT 0,
  `paymentReceived` INT DEFAULT 0,
  `paymentDate` VARCHAR(50) DEFAULT NULL,
  `paymentNotes` TEXT DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'Active',
  `assignedEmployeeIds` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sites_userId` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `house_owner_payments`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `house_owner_payments`;
CREATE TABLE `house_owner_payments` (
  `id` VARCHAR(191) NOT NULL,
  `siteId` VARCHAR(191) DEFAULT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `date` VARCHAR(50) DEFAULT NULL,
  `amount` INT DEFAULT 0,
  `notes` TEXT DEFAULT NULL,
  `workType` VARCHAR(191) DEFAULT NULL,
  `paymentMethod` VARCHAR(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_house_owner_payments_siteId` (`siteId`),
  KEY `idx_house_owner_payments_userId` (`userId`),
  CONSTRAINT `fk_payments_site` FOREIGN KEY (`siteId`) REFERENCES `sites` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `attendance`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `attendance`;
CREATE TABLE `attendance` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `employeeId` VARCHAR(191) DEFAULT NULL,
  `employeeName` VARCHAR(191) DEFAULT NULL,
  `siteId` VARCHAR(191) DEFAULT NULL,
  `siteName` VARCHAR(191) DEFAULT NULL,
  `clientName` VARCHAR(191) DEFAULT NULL,
  `date` VARCHAR(50) DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `createdAt` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_attendance_userId_date` (`userId`, `date`),
  KEY `idx_attendance_employeeId` (`employeeId`),
  KEY `idx_attendance_siteId` (`siteId`),
  CONSTRAINT `fk_att_employee` FOREIGN KEY (`employeeId`) REFERENCES `employees` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_site` FOREIGN KEY (`siteId`) REFERENCES `sites` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `salary_invoices`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `salary_invoices`;
CREATE TABLE `salary_invoices` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `employeeId` VARCHAR(191) DEFAULT NULL,
  `month` VARCHAR(50) DEFAULT NULL,
  `presentDays` INT DEFAULT 0,
  `halfDays` INT DEFAULT 0,
  `absentDays` INT DEFAULT 0,
  `basicSalary` INT DEFAULT 0,
  `advance` INT DEFAULT 0,
  `netSalary` INT DEFAULT 0,
  `status` VARCHAR(50) DEFAULT NULL,
  `paidAmount` INT DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_salary_invoices_employeeId_month` (`employeeId`, `month`),
  KEY `idx_salary_invoices_userId` (`userId`),
  CONSTRAINT `fk_sal_employee` FOREIGN KEY (`employeeId`) REFERENCES `employees` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `attendance_history`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `attendance_history`;
CREATE TABLE `attendance_history` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) DEFAULT NULL,
  `action` VARCHAR(191) DEFAULT NULL,
  `date` VARCHAR(50) DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `timestamp` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Table structure for `backup_logs`
-- --------------------------------------------------------
DROP TABLE IF EXISTS `backup_logs`;
CREATE TABLE `backup_logs` (
  `id` VARCHAR(191) NOT NULL,
  `timestamp` VARCHAR(50) DEFAULT NULL,
  `backupFilePath` TEXT DEFAULT NULL,
  `sizeBytes` INT DEFAULT 0,
  `status` VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------
-- Default Admin User (Username: admin | Password: admin123 -> HMAC sha256 with buildmaster_salt_2026)
INSERT INTO `users` (`id`, `username`, `password`, `role`, `name`, `status`, `employeeId`, `companyName`, `phone`, `email`) VALUES
('u-admin', 'admin', 'b3d309000b5220c487313ee59a22f7fb55d6eb0b4b248a31ecfead87b9ebc7f7', 'Admin', 'Administrator', 'Active', NULL, 'BuildMaster ERP', '', 'admin@buildmaster-erp.com')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- Company Settings
INSERT INTO `company_settings` (`userId`, `companyName`, `address`, `contact`, `email`, `gstNumber`, `currencySymbol`, `companyLogo`) VALUES
('u-admin', 'BuildMaster ERP', '', '', 'admin@buildmaster-erp.com', '', '₹', NULL)
ON DUPLICATE KEY UPDATE `companyName` = VALUES(`companyName`);

SET FOREIGN_KEY_CHECKS = 1;

