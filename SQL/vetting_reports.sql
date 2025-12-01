CREATE TABLE IF NOT EXISTS vetting_reports (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  record_id        INT NOT NULL,
  message          TEXT NULL,
  context          JSON NULL,
  reporter_user_id INT NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vetting_reports_record_id (record_id)
) ENGINE=InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
