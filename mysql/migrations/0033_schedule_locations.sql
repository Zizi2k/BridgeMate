CREATE TABLE work_schedule_locations (
 id VARCHAR(36) PRIMARY KEY,
 department_id VARCHAR(36) NOT NULL,
 name VARCHAR(120) NOT NULL,
 address VARCHAR(500) NOT NULL DEFAULT '',
 active INT NOT NULL DEFAULT 1,
 updated_by VARCHAR(36) NOT NULL,
 updated_at VARCHAR(32) NOT NULL,
 INDEX schedule_location_department (department_id, active),
 UNIQUE INDEX schedule_location_name (department_id, name)
);
ALTER TABLE work_schedules ADD COLUMN location_id VARCHAR(36) NOT NULL DEFAULT '';
ALTER TABLE work_schedule_capacities ADD COLUMN location_id VARCHAR(36) NOT NULL DEFAULT '', DROP PRIMARY KEY, ADD PRIMARY KEY (department_id, location_id, day);
