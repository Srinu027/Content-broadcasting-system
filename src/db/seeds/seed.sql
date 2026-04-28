-- =============================================
-- Seed Data: Demo Users
-- =============================================
-- All passwords are: password123
-- Bcrypt hash generated with 10 salt rounds

INSERT INTO users (id, name, email, password_hash, role) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Principal Admin', 'principal@school.com', '$2b$10$Ul6rcx84u.ndJgJJKoHxuOKheoX47ePt5TyBtz4wMyPgwpqEI18Vq', 'principal'),
  ('00000000-0000-0000-0000-000000000002', 'Teacher One',     'teacher1@school.com',  '$2b$10$Ul6rcx84u.ndJgJJKoHxuOKheoX47ePt5TyBtz4wMyPgwpqEI18Vq', 'teacher'),
  ('00000000-0000-0000-0000-000000000003', 'Teacher Two',     'teacher2@school.com',  '$2b$10$Ul6rcx84u.ndJgJJKoHxuOKheoX47ePt5TyBtz4wMyPgwpqEI18Vq', 'teacher')
ON CONFLICT DO NOTHING;
