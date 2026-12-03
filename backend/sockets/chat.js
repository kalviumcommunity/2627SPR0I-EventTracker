const { pool } = require("../config/db");

const ROOM_PREFIX = "board:";

function isValidUUID(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value
  );
}

function sendAck(ack, response) {
  if (typeof ack === "function") {
    ack(response);
  }
}

function registerChatHandlers(io) {
  io.on("connection", (socket) => {
    console.log("Authenticated chat connection established.");

    socket.data.joinedBoards = new Set();

    // JOIN A BOARD'S CHAT
    socket.on("board:join", async (payload, ack) => {
      try {
        const boardId = payload?.boardId;

        if (!isValidUUID(boardId)) {
          return sendAck(ack, {
            success: false,
            message: "Invalid board ID.",
          });
        }

        const membership = await pool.query(
          `SELECT 1
           FROM board_members
           WHERE board_id = $1 AND user_id = $2`,
          [boardId, socket.user.id]
        );

        if (membership.rows.length === 0) {
          return sendAck(ack, {
            success: false,
            message: "You are not a member of this board.",
          });
        }

        const room = `${ROOM_PREFIX}${boardId}`;

        await socket.join(room);
        socket.data.joinedBoards.add(boardId);

        return sendAck(ack, {
          success: true,
          message: "Joined board chat successfully.",
        });
      } catch (error) {
        console.error("Join board chat error:", error);

        return sendAck(ack, {
          success: false,
          message: "Could not join this board's chat.",
        });
      }
    });

    // LEAVE A BOARD'S CHAT
    socket.on("board:leave", async (payload, ack) => {
      const boardId = payload?.boardId;

      if (!isValidUUID(boardId)) {
        return sendAck(ack, {
          success: false,
          message: "Invalid board ID.",
        });
      }

      const room = `${ROOM_PREFIX}${boardId}`;

      await socket.leave(room);
      socket.data.joinedBoards.delete(boardId);

      return sendAck(ack, {
        success: true,
        message: "Left board chat.",
      });
    });

    // SEND A MESSAGE
    socket.on("chat:send", async (payload, ack) => {
      try {
        const boardId = payload?.boardId;
        const content =
          typeof payload?.content === "string"
            ? payload.content.trim()
            : "";

        if (!isValidUUID(boardId)) {
          return sendAck(ack, {
            success: false,
            message: "Invalid board ID.",
          });
        }

        if (!socket.data.joinedBoards.has(boardId)) {
          return sendAck(ack, {
            success: false,
            message: "Join this board's chat before sending messages.",
          });
        }

        if (!content || content.length > 2000) {
          return sendAck(ack, {
            success: false,
            message: "Message must contain 1–2000 characters.",
          });
        }

        // Insert only if the sender is still a member of this board.
        // This also prevents a removed member from sending messages.
        const result = await pool.query(
          `INSERT INTO board_messages (
             board_id,
             sender_id,
             content
           )
           SELECT
             bm.board_id,
             bm.user_id,
             $3
           FROM board_members bm
           WHERE bm.board_id = $1
             AND bm.user_id = $2
           RETURNING
             id,
             board_id,
             sender_id,
             content,
             created_at`,
          [boardId, socket.user.id, content]
        );

        if (result.rows.length === 0) {
          const room = `${ROOM_PREFIX}${boardId}`;

          await socket.leave(room);
          socket.data.joinedBoards.delete(boardId);

          return sendAck(ack, {
            success: false,
            message: "You are no longer a member of this board.",
          });
        }

        const savedMessage = result.rows[0];

        const userResult = await pool.query(
          `SELECT name, picture
           FROM users
           WHERE id = $1`,
          [socket.user.id]
        );

        const user = userResult.rows[0];

        const message = {
          id: savedMessage.id,
          boardId: savedMessage.board_id,
          senderId: savedMessage.sender_id,
          senderName: user?.name || "Unknown user",
          senderPicture: user?.picture || "",
          content: savedMessage.content,
          createdAt: savedMessage.created_at,
        };

        // Broadcast the saved message to all members in this board room.
        io.to(`${ROOM_PREFIX}${boardId}`).emit(
          "chat:message",
          message
        );

        return sendAck(ack, {
          success: true,
          message: "Message sent successfully.",
        });
      } catch (error) {
        console.error("Send chat message error:", error);

        return sendAck(ack, {
          success: false,
          message: "Could not send your message.",
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("Chat connection disconnected.");
    });
  });
}

module.exports = registerChatHandlers;
