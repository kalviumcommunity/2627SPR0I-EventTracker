CREATE TABLE duty_updates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    duty_id UUID NOT NULL
        REFERENCES duties(id) ON DELETE CASCADE,

    user_id UUID NOT NULL
        REFERENCES users(id),

    status VARCHAR(20) NOT NULL
        CHECK (status IN ('Pending', 'In Progress', 'Completed')),

    comment VARCHAR(2000) NOT NULL
        CHECK (LENGTH(TRIM(comment)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_duty_updates_duty_created
    ON duty_updates(duty_id, created_at DESC);

CREATE INDEX idx_duty_updates_user
    ON duty_updates(user_id);