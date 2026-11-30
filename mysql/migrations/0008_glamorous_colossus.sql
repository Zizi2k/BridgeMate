CREATE TABLE `account_access` (
	`user_id` varchar(36) NOT NULL,
	`suspended` int NOT NULL DEFAULT 0,
	CONSTRAINT `account_access_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `account_banks` (
	`user_id` varchar(36) NOT NULL,
	`bank_bin` varchar(6) NOT NULL,
	`bank_name` varchar(120) NOT NULL,
	`account_number` varchar(19) NOT NULL,
	`account_name` varchar(120) NOT NULL DEFAULT '',
	`updated_by` varchar(36) NOT NULL,
	`updated_at` varchar(32) NOT NULL,
	CONSTRAINT `account_banks_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `account_departments` (
	`user_id` varchar(36) NOT NULL,
	`department_id` varchar(36) NOT NULL,
	`status` varchar(12) NOT NULL,
	CONSTRAINT `account_departments_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `aptis_challenges` (
	`session_id` varchar(64) NOT NULL,
	`data` json NOT NULL,
	CONSTRAINT `aptis_challenges_session_id` PRIMARY KEY(`session_id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_audit` (
	`id` varchar(36) NOT NULL,
	`entry_id` varchar(36) NOT NULL,
	`actor_id` varchar(36) NOT NULL,
	`data` json NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `attendance_audit_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_entries` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL,
	`regular_day` varchar(10),
	`kind` varchar(12) NOT NULL DEFAULT 'regular',
	`work_label` varchar(180) NOT NULL DEFAULT '',
	`start` varchar(32) NOT NULL,
	`end` varchar(32),
	`locations` json,
	`break_minutes` int NOT NULL DEFAULT 0,
	`pay_basis` varchar(12),
	`pay_rate` int,
	`pay_note` text,
	`supplemented` int NOT NULL DEFAULT 0,
	`editable` int NOT NULL DEFAULT 0,
	`reason` text NOT NULL,
	`updated_by` varchar(36) NOT NULL,
	`updated_at` varchar(32) NOT NULL,
	CONSTRAINT `attendance_entries_id` PRIMARY KEY(`id`),
	CONSTRAINT `attendance_user_day` UNIQUE(`user_id`,`regular_day`)
);
--> statement-breakpoint
CREATE TABLE `attendance_import_batches` (
	`id` varchar(36) NOT NULL,
	`actor_id` varchar(36) NOT NULL,
	`request_hash` varchar(64) NOT NULL,
	`inserted` int NOT NULL DEFAULT 0,
	`skipped` int NOT NULL DEFAULT 0,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `attendance_import_batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_notifications` (
	`id` varchar(64) NOT NULL,
	`entry_id` varchar(36) NOT NULL,
	`recipient_id` varchar(36) NOT NULL,
	`email` varchar(254) NOT NULL,
	`payload` json NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'pending',
	`attempts` int NOT NULL DEFAULT 0,
	`first_attempt_at` varchar(32),
	`created_at` varchar(32) NOT NULL,
	`sent_at` varchar(32),
	`read_at` varchar(32),
	`last_error` varchar(80) NOT NULL DEFAULT '',
	CONSTRAINT `attendance_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance_photos` (
	`id` varchar(36) NOT NULL,
	`entry_id` varchar(36) NOT NULL,
	`clock_action` varchar(8),
	`name` varchar(180) NOT NULL,
	`mime` varchar(120) NOT NULL,
	`data` mediumtext NOT NULL,
	`created_at` varchar(32) NOT NULL,
	`expires_at` varchar(32) NOT NULL,
	CONSTRAINT `attendance_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `departments` (
	`id` varchar(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`active` int NOT NULL DEFAULT 1,
	CONSTRAINT `departments_id` PRIMARY KEY(`id`),
	CONSTRAINT `departments_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `email_verification_limits` (
	`id` varchar(64) NOT NULL,
	`window_start` bigint NOT NULL,
	`requests` int NOT NULL,
	CONSTRAINT `email_verification_limits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `email_verifications` (
	`email` varchar(254) NOT NULL,
	`name` varchar(80) NOT NULL,
	`password` varchar(255) NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires` bigint NOT NULL,
	`sent_at` bigint NOT NULL,
	`window_start` bigint NOT NULL,
	`sends` int NOT NULL DEFAULT 0,
	CONSTRAINT `email_verifications_email` PRIMARY KEY(`email`),
	CONSTRAINT `email_verifications_token_hash_unique` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `employee_assignments` (
	`user_id` varchar(36) NOT NULL,
	`code` varchar(32) NOT NULL,
	`name` varchar(120) NOT NULL,
	`rate` bigint NOT NULL DEFAULT 0,
	`manager` int NOT NULL DEFAULT 0,
	CONSTRAINT `employee_assignments_user_id` PRIMARY KEY(`user_id`),
	CONSTRAINT `employee_assignments_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `evidence_change_requests` (
	`photo_id` varchar(36) NOT NULL,
	`reason` text NOT NULL,
	`requested_by` varchar(36) NOT NULL,
	`requested_at` varchar(32) NOT NULL,
	`status` varchar(12) NOT NULL,
	`resolved_at` varchar(32),
	CONSTRAINT `evidence_change_requests_photo_id` PRIMARY KEY(`photo_id`)
);
--> statement-breakpoint
CREATE TABLE `module_approvals` (
	`user_id` varchar(36) NOT NULL,
	`module` varchar(24) NOT NULL,
	`status` varchar(12) NOT NULL,
	CONSTRAINT `module_approvals_user_id_module_pk` PRIMARY KEY(`user_id`,`module`)
);
--> statement-breakpoint
CREATE TABLE `password_recovery` (
	`user_id` varchar(36) NOT NULL,
	`status` varchar(16) NOT NULL,
	`requested_at` varchar(32) NOT NULL,
	`reviewed_at` varchar(32),
	`reviewed_by` varchar(36),
	CONSTRAINT `password_recovery_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `payroll_entries` (
	`id` varchar(36) NOT NULL,
	`scope_id` varchar(48) NOT NULL,
	`data` json NOT NULL,
	CONSTRAINT `payroll_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `personal_entries` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`kind` varchar(8) NOT NULL,
	`data` json NOT NULL,
	CONSTRAINT `personal_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `print_settings` (
	`id` varchar(36) NOT NULL,
	`data` json NOT NULL,
	CONSTRAINT `print_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `removed_accounts` (
	`user_id` varchar(36) NOT NULL,
	CONSTRAINT `removed_accounts_user_id` PRIMARY KEY(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `salary_payment_batches` (
	`id` varchar(36) NOT NULL,
	`request_hash` varchar(64) NOT NULL,
	`recipient_id` varchar(36) NOT NULL,
	`department_id` varchar(36) NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	CONSTRAINT `salary_payment_batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salary_payments` (
	`id` varchar(36) NOT NULL,
	`batch_id` varchar(36) NOT NULL,
	`request_hash` varchar(64) NOT NULL,
	`recipient_id` varchar(36) NOT NULL,
	`department_id` varchar(36) NOT NULL,
	`period` varchar(7) NOT NULL,
	`kind` varchar(12) NOT NULL,
	`amount` bigint NOT NULL,
	`paid_at` varchar(10) NOT NULL,
	`note` text NOT NULL,
	`metadata` json NOT NULL,
	`created_by` varchar(36) NOT NULL,
	`created_at` varchar(32) NOT NULL,
	`voided` int NOT NULL DEFAULT 0,
	`void_reason` text,
	`voided_by` varchar(36),
	`voided_at` varchar(32),
	CONSTRAINT `salary_payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `work_schedule_capacities` (
	`department_id` varchar(36) NOT NULL,
	`day` varchar(10) NOT NULL,
	`capacity` int NOT NULL,
	`updated_by` varchar(36) NOT NULL,
	`updated_at` varchar(32) NOT NULL,
	CONSTRAINT `work_schedule_capacities_department_id_day_pk` PRIMARY KEY(`department_id`,`day`)
);
--> statement-breakpoint
CREATE TABLE `work_schedule_capacity_lock` (
	`id` int NOT NULL,
	CONSTRAINT `work_schedule_capacity_lock_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `work_schedule_closures` (
	`department_id` varchar(36) NOT NULL,
	`week` varchar(10) NOT NULL,
	`closed_by` varchar(36) NOT NULL,
	`closed_at` varchar(32) NOT NULL,
	CONSTRAINT `work_schedule_closures_department_id_week_pk` PRIMARY KEY(`department_id`,`week`)
);
--> statement-breakpoint
CREATE TABLE `work_schedules` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(36) NOT NULL,
	`department_id` varchar(36) NOT NULL,
	`employee_code` varchar(32) NOT NULL,
	`employee_name` varchar(120) NOT NULL,
	`day` varchar(10) NOT NULL,
	`start` varchar(32) NOT NULL,
	`end` varchar(32) NOT NULL,
	`overnight` int NOT NULL DEFAULT 0,
	`break_minutes` int NOT NULL DEFAULT 0,
	`note` text NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`deleted` int NOT NULL DEFAULT 0,
	`created_at` varchar(32) NOT NULL,
	`updated_at` varchar(32) NOT NULL,
	CONSTRAINT `work_schedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `teams` ADD `website` varchar(2048) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `must_change_password` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `email_verified_at` varchar(32);--> statement-breakpoint
ALTER TABLE `account_access` ADD CONSTRAINT `account_access_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account_banks` ADD CONSTRAINT `account_banks_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account_departments` ADD CONSTRAINT `account_departments_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `account_departments` ADD CONSTRAINT `account_departments_department_id_departments_id_fk` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `aptis_challenges` ADD CONSTRAINT `aptis_challenges_session_id_sessions_id_fk` FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_entries` ADD CONSTRAINT `attendance_entries_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attendance_photos` ADD CONSTRAINT `attendance_photos_entry_id_attendance_entries_id_fk` FOREIGN KEY (`entry_id`) REFERENCES `attendance_entries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `employee_assignments` ADD CONSTRAINT `employee_assignments_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `evidence_change_requests` ADD CONSTRAINT `evidence_change_requests_photo_id_attendance_photos_id_fk` FOREIGN KEY (`photo_id`) REFERENCES `attendance_photos`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `module_approvals` ADD CONSTRAINT `module_approvals_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `password_recovery` ADD CONSTRAINT `password_recovery_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `personal_entries` ADD CONSTRAINT `personal_entries_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `removed_accounts` ADD CONSTRAINT `removed_accounts_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `salary_payments` ADD CONSTRAINT `salary_payments_recipient_id_users_id_fk` FOREIGN KEY (`recipient_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `work_schedules` ADD CONSTRAINT `work_schedules_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `account_department_idx` ON `account_departments` (`department_id`,`status`);--> statement-breakpoint
CREATE INDEX `attendance_employee_day` ON `attendance_entries` (`user_id`,`day`);--> statement-breakpoint
CREATE INDEX `attendance_notification_status` ON `attendance_notifications` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `attendance_photos_expiry` ON `attendance_photos` (`expires_at`);--> statement-breakpoint
CREATE INDEX `attendance_photos_entry` ON `attendance_photos` (`entry_id`);--> statement-breakpoint
CREATE INDEX `payroll_scope_idx` ON `payroll_entries` (`scope_id`);--> statement-breakpoint
CREATE INDEX `personal_entries_owner_kind` ON `personal_entries` (`user_id`,`kind`);--> statement-breakpoint
CREATE INDEX `salary_payments_scope` ON `salary_payments` (`recipient_id`,`department_id`,`period`);--> statement-breakpoint
CREATE INDEX `salary_payments_batch` ON `salary_payments` (`batch_id`);--> statement-breakpoint
CREATE INDEX `work_schedule_user_day` ON `work_schedules` (`user_id`,`day`);--> statement-breakpoint
CREATE INDEX `work_schedule_department_day` ON `work_schedules` (`department_id`,`day`);