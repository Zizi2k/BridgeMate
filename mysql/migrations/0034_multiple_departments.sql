ALTER TABLE account_departments DROP PRIMARY KEY, ADD PRIMARY KEY (user_id,department_id);
--> statement-breakpoint
ALTER TABLE attendance_entries ADD COLUMN department_id VARCHAR(36) NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE attendance_entries a LEFT JOIN account_departments d ON d.user_id=a.user_id
LEFT JOIN payroll_entries p ON p.scope_id='team:attendance'
 AND JSON_UNQUOTE(JSON_EXTRACT(p.data,'$.recipientId'))=a.user_id
 AND JSON_UNQUOTE(JSON_EXTRACT(p.data,'$.period'))=LEFT(a.day,7)
SET a.department_id=COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(p.data,'$.departmentId')),''),d.department_id,'');
--> statement-breakpoint
ALTER TABLE attendance_entries DROP INDEX attendance_user_day, ADD UNIQUE KEY attendance_user_day (user_id,department_id,regular_day);
