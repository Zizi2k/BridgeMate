CREATE TABLE work_schedule_closures (department_id VARCHAR(36) NOT NULL, week VARCHAR(10) NOT NULL, closed_by VARCHAR(36) NOT NULL, closed_at VARCHAR(32) NOT NULL, PRIMARY KEY(department_id,week));
