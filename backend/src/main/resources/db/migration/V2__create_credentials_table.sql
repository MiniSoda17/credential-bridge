CREATE TABLE credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_name VARCHAR(255) NOT NULL,
    institution VARCHAR(255) NOT NULL,
    program VARCHAR(255) NOT NULL,
    issued_on DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('VERIFIED', 'PENDING', 'REVOKED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
