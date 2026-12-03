const express = require("express");
const { pool } = require("../config/db");
const authenticateToken = require("../middleware/auth");
const { isValidUUID } = require("../utils/dutyValidation");

const router = express.Router();

router.use(authenticateToken);

// GET THE LATEST 50 MESSAGES FOR A BOARD
router.get("/boards/:boardId", async (req, res) => {
  try {
    const { boardId } = req.params;

    if (!isValidUUID(boardId)) {
      return res.status(400).json({
        message: "Invalid board ID.",
      });
    }

    // Check whether the board exists.
    const boardResult = await pool.query(
      "SELECT id FROM boards WHERE id = $1",
      [boardId]
    );

    if (boardResult.rows.length === 0) {
      return res.status(404).json({
        message: "Board not found.",
      });
    }

    // Only board members can view its chat history.
    const membershipResult = await pool.query(
      `SELECT 1
       FROM board_members
       WHERE board_id = $1 AND user_id = $2`,
      [boardId, req.user.id]
    );

    if (membershipResult.rows.length === 0) {
      return res.status(403).json({
        message: "You are not a member of this board.",
      });
    }

    // Fetch the latest 50, then return them oldest to newest.
    const result = await pool.query(
      `SELECT *
       FROM (
         SELECT
           bm.id,
           bm.board_id,
           bm.sender_id,
           bm.content,
           bm.created_at,
           u.name AS sender_name,
           u.picture AS sender_picture
         FROM board_messages bm
         INNER JOIN users u ON u.id = bm.sender_id
         WHERE bm.board_id = $1
         ORDER BY bm.created_at DESC, bm.id DESC
         LIMIT 50
       ) AS recent_messages
       ORDER BY created_at ASC, id ASC`,
      [boardId]
    );

    return res.status(200).json({
      messages: result.rows.map((message) => ({
        id: message.id,
        boardId: message.board_id,
        senderId: message.sender_id,
        senderName: message.sender_name,
        senderPicture: message.sender_picture || "",
        content: message.content,
        createdAt: message.created_at,
      })),
    });
  } catch (error) {
    console.error("Fetch board messages error:", error);

    return res.status(500).json({
      message: "Could not fetch chat messages.",
    });
  }
});

module.exports = router;
