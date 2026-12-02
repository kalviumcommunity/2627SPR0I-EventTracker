
const express = require("express");
const { pool } = require("../config/db");
const authenticateToken = require("../middleware/auth");

const {
  isValidUUID,
  validateDutyFields,
} = require("../utils/dutyValidation");

const router = express.Router();

router.use(authenticateToken);

const VALID_STATUSES = ["Pending", "In Progress", "Completed"];

async function findMembership(boardId, userId) {
  const result = await pool.query(
    `SELECT
       b.id,
       b.name,
       bm.role
     FROM boards b
     JOIN board_members bm ON bm.board_id = b.id
     WHERE b.id = $1 AND bm.user_id = $2`,
    [boardId, userId]
  );

  if (result.rows.length === 0) {
    const boardResult = await pool.query(
      "SELECT id FROM boards WHERE id = $1",
      [boardId]
    );

    if (boardResult.rows.length === 0) {
      return {
        error: { status: 404, message: "Board not found." },
      };
    }

    return {
      error: {
        status: 403,
        message: "You are not a member of this board.",
      },
    };
  }

  return {
    board: result.rows[0],
    membership: { role: result.rows[0].role },
  };
}

async function validateVolunteer(boardId, volunteerId) {
  const result = await pool.query(
    `SELECT 1
     FROM board_members
     WHERE board_id = $1
       AND user_id = $2
       AND role = 'volunteer'`,
    [boardId, volunteerId]
  );

  return result.rows.length > 0;
}

function serializeDuty(duty, currentUserRole, currentUserId) {
  return {
    id: duty.id,
    boardId: duty.board_id,
    boardName: duty.board_name,
    createdBy: duty.created_by,
    currentUserRole,
    canEdit:
      currentUserRole === "organiser" ||
      (currentUserRole === "volunteer" &&
        duty.assigned_volunteer_id === currentUserId),
    canDelete: currentUserRole === "organiser",
    title: duty.title,
    description: duty.description,
    assignedVolunteer: {
      id: duty.assigned_volunteer_id,
      name: duty.volunteer_name,
      email: duty.volunteer_email,
      picture: duty.volunteer_picture,
    },
    dueDate: duty.due_date,
    status: duty.status,
    priority: duty.priority,
    createdAt: duty.created_at,
    updatedAt: duty.updated_at,
  };
}

function serializeUpdate(update) {
  return {
    id: update.id,
    dutyId: update.duty_id,
    userId: update.user_id,
    userName: update.user_name,
    userPicture: update.user_picture,
    status: update.status,
    comment: update.comment,
    createdAt: update.created_at,
  };
}

async function getDutyDetails(dutyId) {
  const result = await pool.query(
    `SELECT
       d.*,
       b.name AS board_name,
       u.name AS volunteer_name,
       u.email AS volunteer_email,
       u.picture AS volunteer_picture
     FROM duties d
     JOIN boards b ON b.id = d.board_id
     JOIN users u ON u.id = d.assigned_volunteer_id
     WHERE d.id = $1`,
    [dutyId]
  );

  return result.rows[0] || null;
}

// List duties for a board. Any current board member may view them.
router.get("/boards/:boardId", async (req, res) => {
  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to view duties.",
      });
    }

    const { boardId } = req.params;

    if (!isValidUUID(boardId)) {
      return res.status(400).json({ message: "Invalid board ID." });
    }

    const access = await findMembership(boardId, req.user.id);

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    const result = await pool.query(
      `SELECT
         d.*,
         b.name AS board_name,
         u.name AS volunteer_name,
         u.email AS volunteer_email,
         u.picture AS volunteer_picture
       FROM duties d
       JOIN boards b ON b.id = d.board_id
       JOIN users u ON u.id = d.assigned_volunteer_id
       WHERE d.board_id = $1
       ORDER BY d.created_at DESC`,
      [boardId]
    );

    return res.status(200).json({
      duties: result.rows.map((duty) =>
        serializeDuty(duty, access.membership.role, req.user.id)
      ),
    });
  } catch (error) {
    console.error("Fetch board duties error:", error);

    return res.status(500).json({
      message: "Could not fetch board duties.",
    });
  }
});

// Create a duty. Only the board organiser can create one.
// Its initial status is also recorded in the progress history.
router.post("/boards/:boardId", async (req, res) => {
  const client = await pool.connect();

  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to create a duty.",
      });
    }

    const { boardId } = req.params;

    if (!isValidUUID(boardId)) {
      return res.status(400).json({ message: "Invalid board ID." });
    }

    const access = await findMembership(boardId, req.user.id);

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    if (access.membership.role !== "organiser") {
      return res.status(403).json({
        message: "Only the board organiser can create duties.",
      });
    }

    const validated = validateDutyFields(req.body || {});

    if (validated.error) {
      return res.status(400).json({ message: validated.error });
    }

    const {
      assignedVolunteerId,
      ...fields
    } = validated.fields;

    if (!(await validateVolunteer(boardId, assignedVolunteerId))) {
      return res.status(400).json({
        message: "The assigned volunteer must be a member of this board.",
      });
    }

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO duties (
         board_id,
         assigned_volunteer_id,
         created_by,
         title,
         description,
         due_date,
         status,
         priority
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, status`,
      [
        boardId,
        assignedVolunteerId,
        req.user.id,
        fields.title,
        fields.description,
        fields.dueDate,
        fields.status,
        fields.priority,
      ]
    );

    const newDuty = result.rows[0];

    await client.query(
      `INSERT INTO duty_updates (
         duty_id,
         user_id,
         status,
         comment
       )
       VALUES ($1, $2, $3, $4)`,
      [
        newDuty.id,
        req.user.id,
        newDuty.status,
        `Duty created and assigned. Initial status: ${newDuty.status}.`,
      ]
    );

    await client.query("COMMIT");

    const duty = await getDutyDetails(newDuty.id);

    return res.status(201).json({
      message: "Duty created successfully.",
      duty: serializeDuty(
        duty,
        access.membership.role,
        req.user.id
      ),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create duty error:", error);

    return res.status(500).json({
      message: "Could not create duty.",
    });
  } finally {
    client.release();
  }
});

// Fetch one duty. Only members of its board may view it.
router.get("/:dutyId", async (req, res) => {
  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to view this duty.",
      });
    }

    const { dutyId } = req.params;

    if (!isValidUUID(dutyId)) {
      return res.status(400).json({ message: "Invalid duty ID." });
    }

    const duty = await getDutyDetails(dutyId);

    if (!duty) {
      return res.status(404).json({ message: "Duty not found." });
    }

    const access = await findMembership(
      duty.board_id,
      req.user.id
    );

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    return res.status(200).json({
      duty: serializeDuty(
        duty,
        access.membership.role,
        req.user.id
      ),
    });
  } catch (error) {
    console.error("Fetch duty error:", error);

    return res.status(500).json({
      message: "Could not fetch this duty.",
    });
  }
});

// Fetch progress history for a duty.
// Any member of the duty's board may view it.
router.get("/:dutyId/updates", async (req, res) => {
  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to view progress history.",
      });
    }

    const { dutyId } = req.params;

    if (!isValidUUID(dutyId)) {
      return res.status(400).json({ message: "Invalid duty ID." });
    }

    const duty = await getDutyDetails(dutyId);

    if (!duty) {
      return res.status(404).json({ message: "Duty not found." });
    }

    const access = await findMembership(
      duty.board_id,
      req.user.id
    );

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    const result = await pool.query(
      `SELECT
         du.id,
         du.duty_id,
         du.user_id,
         du.status,
         du.comment,
         du.created_at,
         u.name AS user_name,
         u.picture AS user_picture
       FROM duty_updates du
       JOIN users u ON u.id = du.user_id
       WHERE du.duty_id = $1
       ORDER BY du.created_at DESC`,
      [dutyId]
    );

    return res.status(200).json({
      updates: result.rows.map(serializeUpdate),
    });
  } catch (error) {
    console.error("Fetch duty updates error:", error);

    return res.status(500).json({
      message: "Could not fetch progress history.",
    });
  }
});

// Post a progress update.
// Organisers may post updates for any duty on their board.
// Volunteers may post updates only for duties assigned to them.
// The duty status and history entry are saved together.
router.post("/:dutyId/updates", async (req, res) => {
  const client = await pool.connect();

  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to post a progress update.",
      });
    }

    const { dutyId } = req.params;

    if (!isValidUUID(dutyId)) {
      return res.status(400).json({ message: "Invalid duty ID." });
    }

    const duty = await getDutyDetails(dutyId);

    if (!duty) {
      return res.status(404).json({ message: "Duty not found." });
    }

    const access = await findMembership(
      duty.board_id,
      req.user.id
    );

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    const isOrganiser = access.membership.role === "organiser";
    const isAssignedVolunteer =
      access.membership.role === "volunteer" &&
      duty.assigned_volunteer_id === req.user.id;

    if (!isOrganiser && !isAssignedVolunteer) {
      return res.status(403).json({
        message: "You cannot post updates for this duty.",
      });
    }

    const { status, comment } = req.body || {};

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Choose a valid duty status.",
      });
    }

    if (
      typeof comment !== "string" ||
      !comment.trim() ||
      comment.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "A progress comment is required (maximum 2000 characters).",
      });
    }

    await client.query("BEGIN");

    await client.query(
      `UPDATE duties
       SET status = $1, updated_at = NOW()
       WHERE id = $2`,
      [status, dutyId]
    );

    const result = await client.query(
      `INSERT INTO duty_updates (
         duty_id,
         user_id,
         status,
         comment
       )
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         duty_id,
         user_id,
         status,
         comment,
         created_at`,
      [dutyId, req.user.id, status, comment.trim()]
    );

    await client.query("COMMIT");

    const userResult = await pool.query(
      "SELECT name, picture FROM users WHERE id = $1",
      [req.user.id]
    );

    const update = {
      ...result.rows[0],
      user_name: userResult.rows[0]?.name || "Unknown user",
      user_picture: userResult.rows[0]?.picture || "",
    };

    const updatedDuty = await getDutyDetails(dutyId);

    return res.status(201).json({
      message: "Progress update posted successfully.",
      update: serializeUpdate(update),
      duty: serializeDuty(
        updatedDuty,
        access.membership.role,
        req.user.id
      ),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Post duty update error:", error);

    return res.status(500).json({
      message: "Could not post progress update.",
    });
  } finally {
    client.release();
  }
});
// Organisers may edit any board duty.
// Volunteers may edit only their assigned duty's description and status.
// Any status change is automatically added to the progress history.
router.put("/:dutyId", async (req, res) => {
  const client = await pool.connect();

  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to update this duty.",
      });
    }

    const { dutyId } = req.params;

    if (!isValidUUID(dutyId)) {
      return res.status(400).json({ message: "Invalid duty ID." });
    }

    const duty = await getDutyDetails(dutyId);

    if (!duty) {
      return res.status(404).json({ message: "Duty not found." });
    }

    const access = await findMembership(
      duty.board_id,
      req.user.id
    );

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    const isOrganiser = access.membership.role === "organiser";

    const isAssignedVolunteer =
      access.membership.role === "volunteer" &&
      duty.assigned_volunteer_id === req.user.id;

    if (!isOrganiser && !isAssignedVolunteer) {
      return res.status(403).json({
        message: "You cannot update this duty.",
      });
    }

    const body = req.body || {};

    if (
      isAssignedVolunteer &&
      Object.keys(body).some(
        (field) => !["description", "status"].includes(field)
      )
    ) {
      return res.status(403).json({
        message:
          "Volunteers may only update their assigned duty's description and status.",
      });
    }

    if (Object.keys(body).length === 0) {
      return res.status(400).json({
        message: "Provide at least one duty field to update.",
      });
    }

    const validated = validateDutyFields(body, true, duty.due_date);

    if (validated.error) {
      return res.status(400).json({ message: validated.error });
    }

    const {
      assignedVolunteerId,
      ...updates
    } = validated.fields;

    if (
      assignedVolunteerId &&
      !(await validateVolunteer(duty.board_id, assignedVolunteerId))
    ) {
      return res.status(400).json({
        message: "The assigned volunteer must be a member of this board.",
      });
    }

    const columnNames = {
      title: "title",
      description: "description",
      dueDate: "due_date",
      status: "status",
      priority: "priority",
    };

    const updateEntries = Object.entries(updates);

    if (assignedVolunteerId) {
      updateEntries.push([
        "assignedVolunteerId",
        assignedVolunteerId,
      ]);
    }

    if (updateEntries.length === 0) {
      return res.status(400).json({
        message: "No valid duty fields were provided.",
      });
    }

    const setClauses = [];
    const values = [];

    for (const [field, value] of updateEntries) {
      const column = columnNames[field] || (
        field === "assignedVolunteerId"
          ? "assigned_volunteer_id"
          : null
      );

      if (!column) continue;

      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    }

    if (setClauses.length === 0) {
      return res.status(400).json({
        message: "No valid duty fields were provided.",
      });
    }

    const nextStatus = updates.status || duty.status;
    const statusChanged = nextStatus !== duty.status;

    values.push(dutyId);

    await client.query("BEGIN");

    await client.query(
      `UPDATE duties
       SET ${setClauses.join(", ")},
           updated_at = NOW()
       WHERE id = $${values.length}`,
      values
    );

    if (statusChanged) {
      await client.query(
        `INSERT INTO duty_updates (
           duty_id,
           user_id,
           status,
           comment
         )
         VALUES ($1, $2, $3, $4)`,
        [
          dutyId,
          req.user.id,
          nextStatus,
          `Status changed from ${duty.status} to ${nextStatus}.`,
        ]
      );
    }

    await client.query("COMMIT");

    const updatedDuty = await getDutyDetails(dutyId);

    return res.status(200).json({
      message: "Duty updated successfully.",
      duty: serializeDuty(
        updatedDuty,
        access.membership.role,
        req.user.id
      ),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update duty error:", error);

    return res.status(500).json({
      message: "Could not update this duty.",
    });
  } finally {
    client.release();
  }
});

// Delete a duty. Only the board organiser can delete it.
// Its progress history is deleted automatically by ON DELETE CASCADE.
router.delete("/:dutyId", async (req, res) => {
  try {
    if (!req.user.id) {
      return res.status(401).json({
        message: "Please log in to delete this duty.",
      });
    }

    const { dutyId } = req.params;

    if (!isValidUUID(dutyId)) {
      return res.status(400).json({ message: "Invalid duty ID." });
    }

    const duty = await getDutyDetails(dutyId);

    if (!duty) {
      return res.status(404).json({ message: "Duty not found." });
    }

    const access = await findMembership(
      duty.board_id,
      req.user.id
    );

    if (access.error) {
      return res
        .status(access.error.status)
        .json({ message: access.error.message });
    }

    if (access.membership.role !== "organiser") {
      return res.status(403).json({
        message: "Only the board organiser can delete duties.",
      });
    }

    await pool.query("DELETE FROM duties WHERE id = $1", [dutyId]);

    return res.status(200).json({
      message: "Duty deleted successfully.",
    });
  } catch (error) {
    console.error("Delete duty error:", error);

    return res.status(500).json({
      message: "Could not delete this duty.",
    });
  }
});

module.exports = router;
