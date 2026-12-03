CREATE TABLE board_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    board_id UUID NOT NULL
        REFERENCES boards(id) ON DELETE CASCADE,

    sender_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    content VARCHAR(2000) NOT NULL
        CHECK (LENGTH(TRIM(content)) > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Retrieve messages belonging to a board in chronological order
CREATE INDEX idx_board_messages_board_created
    ON board_messages(board_id, created_at, id);

-- Find messages sent by a particular user
CREATE INDEX idx_board_messages_sender
    ON board_messages(sender_id);
