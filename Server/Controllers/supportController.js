import { executeQuery } from "../config/db.js";


export const createTicket = async (req, res) => {
  try {
    const userId = req.user.id;
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    await executeQuery(
      `INSERT INTO SUPPORT_TICKETS (USER_ID, SUBJECT, MESSAGE)
       VALUES (:userId, :subject, :message)`,
      {
        userId,
        subject,
        message: String(message), // 🔥 FORCE STRING (IMPORTANT FIX)
      }
    );

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
    });

  } catch (error) {
    console.error("CREATE TICKET ERROR:", error); 
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUserTickets = async (req, res) => {
  try {
    const userId = Number(req.user.id);

    const tickets = await executeQuery(
      `SELECT 
          TICKET_ID,
          USER_ID,
          SUBJECT,
          MESSAGE,
          STATUS,
          TO_CHAR(CREATED_AT, 'YYYY-MM-DD HH24:MI:SS') AS CREATED_AT
       FROM SUPPORT_TICKETS
       WHERE USER_ID = :userId
       ORDER BY CREATED_AT DESC`,
      { userId }
    );

    return res.status(200).json({
      success: true,
      tickets: tickets || [],
    });

  } catch (error) {
    console.error("Tickets Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const getTicketDetails = async (req, res) => {
  try {
    const userId = req.user.id;
    const ticketId = req.params.ticketId;

    const ticket = await executeQuery(
      `SELECT * FROM SUPPORT_TICKETS
       WHERE TICKET_ID = :ticketId
       AND USER_ID = :userId`,
      {
        ticketId,
        userId,
      }
    );

    if (!ticket || ticket.length === 0) {
      return res.status(404).json({
        message: "Ticket not found or access denied",
      });
    }

    res.status(200).json({
      success: true,
      ticket: ticket[0],
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error",
    });
  }
};



export const updateTicketStatus = async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { status, adminReply } = req.body;

    
    if (!["resolved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status value",
      });
    }

    const ticket = await executeQuery(
      `SELECT * FROM SUPPORT_TICKETS WHERE TICKET_ID = :id`,
      { id: ticketId }
    );

    if (!ticket || ticket.length === 0) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    await executeQuery(
      `UPDATE SUPPORT_TICKETS
       SET STATUS = :status,
           ADMIN_REPLY = :adminReply
       WHERE TICKET_ID = :id`,
      {
        status,
        adminReply: adminReply || "",
        id: ticketId,
      }
    );

    res.status(200).json({
      message: `Ticket marked as ${status}`,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Server error",
    });
  }
};