-- KrishiMitra Phase 2 additive migration (MySQL 8+)
-- Back up the chatbot database before applying. Existing tables are not dropped.
USE chatbot;

CREATE TABLE IF NOT EXISTS expert_ratings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  query_id BIGINT NOT NULL,
  farmer_id BIGINT NOT NULL,
  expert_id BIGINT NOT NULL,
  rating TINYINT NOT NULL,
  comment VARCHAR(1500),
  points_awarded INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_rating_query UNIQUE (query_id),
  CONSTRAINT fk_rating_query FOREIGN KEY (query_id) REFERENCES expert_queries(id) ON DELETE CASCADE,
  CONSTRAINT fk_rating_farmer FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_rating_expert FOREIGN KEY (expert_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_rating_range CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS expert_point_transactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  expert_id BIGINT NOT NULL,
  query_id BIGINT NOT NULL,
  points INT NOT NULL,
  reason VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_expert_points_query UNIQUE (query_id),
  CONSTRAINT fk_points_expert FOREIGN KEY (expert_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_points_query FOREIGN KEY (query_id) REFERENCES expert_queries(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, is_read, created_at);
