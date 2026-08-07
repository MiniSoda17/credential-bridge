-- Demo seed data carried over from the original frontend mock so the UI has
-- something to show out of the box. Safe to delete once real data exists.
INSERT INTO credentials (student_name, institution, program, issued_on, status) VALUES
    ('Sari Wijaya', 'Universitas Indonesia', 'B.Sc. Computer Science', '2023-07-15', 'VERIFIED'),
    ('Nguyen Van An', 'Vietnam National University', 'B.A. Economics', '2024-02-01', 'PENDING');
