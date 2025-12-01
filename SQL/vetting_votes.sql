CREATE TABLE IF NOT EXISTS `vetting_votes` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `record_id`    INT          NOT NULL,              
  `vote`         ENUM('agree','disagree') NOT NULL,
  `corrections`  JSON         NULL,                 
  `user_id`      VARCHAR(255) NULL,                
  `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_vetting_votes_record_id`   (`record_id`),
  KEY `idx_vetting_votes_record_vote` (`record_id`,`vote`)
) ENGINE=InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE       = utf8mb4_unicode_ci;

