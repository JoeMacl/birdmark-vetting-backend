CREATE TABLE IF NOT EXISTS `vetting_decisions` (
  `record_id`   INT NOT NULL,                                      
  `status`      ENUM('pending','vetted','conflict') NOT NULL DEFAULT 'pending',
  `decided_at`  TIMESTAMP NULL,                                 
  `decided_by`  VARCHAR(255) NULL,                                
  `applied`     JSON NULL,                                         

  PRIMARY KEY (`record_id`),
  KEY `idx_vetting_decisions_status` (`status`)
) ENGINE=InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE       = utf8mb4_unicode_ci;


