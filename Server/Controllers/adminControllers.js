import jwt from "jsonwebtoken";
import { executeQuery } from "../config/db.js";
import oracledb from "oracledb";






//get all users

export const getAllUsers = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    
    const users = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, PKR_BALANCE, USD_BALANCE, GBP_BALANCE, CREATED_AT
       FROM USERS
       ORDER BY CREATED_AT DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit }
    );

    
    const countResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL FROM USERS`
    );

    const totalUsers = countResult[0].TOTAL;

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      users,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      totalUsers
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error fetching users",
      error: error.message
    });
  }
};




export const getPendingTickets = async (req, res) => {
  try {
    const tickets = await executeQuery(
      `SELECT *
       FROM SUPPORT_TICKETS
       WHERE STATUS = 'pending'
       ORDER BY CREATED_AT DESC`
    );

    if (!tickets || tickets.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No pending tickets found",
        tickets: [],
      });
    }

    res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch pending tickets",
      error: error.message,
    });
  }
};


// search users by email

export const searchUsersByEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide an email to search"
      });
    }

    const users = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, PKR_BALANCE, USD_BALANCE, GBP_BALANCE, CREATED_AT
       FROM USERS
       WHERE LOWER(EMAIL) LIKE LOWER(:email)
       ORDER BY CREATED_AT DESC`,
      {
        email: `%${email}%`
      }
    );

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      users,
      totalUsers: users.length
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while searching users",
      error: error.message
    });
  }
};


export const getRecentUsers = async (req, res) => {
  try {
    const users = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, CREATED_AT
       FROM USERS
       ORDER BY CREATED_AT DESC
       FETCH FIRST 5 ROWS ONLY`
    );

    res.json({
      success: true,
      users
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};




export const getAllTickets = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    const ticketsRaw = await executeQuery(
      `SELECT TICKET_ID, USER_ID, SUBJECT, MESSAGE, STATUS, CREATED_AT
       FROM SUPPORT_TICKETS
       ORDER BY CREATED_AT DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit }
    );

    const count = await executeQuery(
      `SELECT COUNT(*) AS TOTAL FROM SUPPORT_TICKETS`
    );

    const totalTickets = count[0].TOTAL;

    // 🔥 HARD FIX FOR ORACLE CLOB / STREAM
    const tickets = await Promise.all(
      ticketsRaw.map(async (t) => {
        let msg = t.MESSAGE;

        try {
          // CASE 1: Oracle LOB (most common)
          if (msg && typeof msg.getData === "function") {
            msg = await msg.getData();
          }
          // CASE 2: stream / object
          else if (msg && typeof msg === "object") {
            msg = msg.toString ? msg.toString() : JSON.stringify(msg);
          }
        } catch (e) {
          msg = "";
        }

        return {
          TICKET_ID: t.TICKET_ID,
          USER_ID: t.USER_ID,
          SUBJECT: t.SUBJECT,
          MESSAGE: msg || "",
          STATUS: t.STATUS,
          CREATED_AT: t.CREATED_AT,
        };
      })
    );

    return res.json({
      success: true,
      tickets,
      currentPage: page,
      totalPages: Math.ceil(totalTickets / limit),
      totalTickets,
    });
  } catch (error) {
    console.error("getAllTickets error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching tickets",
      error: error.message,
    });
  }
};


export const approveTransaction = async (req, res) => {
  try {
    const id = req.params.id;

    console.log("Approving transaction:", id);

    // 1. FIND TRANSACTION
    const txResult = await executeQuery(
      `SELECT * FROM TRANSACTIONS 
       WHERE TRANSACTION_ID = :id OR TRANSACTION_REF = :id`,
      { id }
    );

    if (!txResult.length) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    const tx = txResult[0];

    if (tx.STATUS === "approved") {
      return res.status(400).json({
        success: false,
        message: "Already approved",
      });
    }

    // 2. GET USER
    const userResult = await executeQuery(
      `SELECT * FROM USERS WHERE USER_ID = :id`,
      { id: tx.USER_ID }
    );

    if (!userResult.length) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 3. WALLET FIX (IMPORTANT)
    const wallet = (tx.FROM_WALLET || tx.PAYMENT_APP || "").toUpperCase();

    const walletMap = {
      PKR: "PKR_BALANCE",
      USD: "USD_BALANCE",
      GBP: "GBP_BALANCE",
      USDT: "USD_BALANCE",
    };

    const column = walletMap[wallet];

    if (!column) {
      return res.status(400).json({
        success: false,
        message: `Invalid wallet type: ${wallet}`,
      });
    }

    // 4. ONLY DEPOSIT ADD BALANCE
    if (tx.TYPE === "deposit") {
      await executeQuery(
        `UPDATE USERS
         SET ${column} = ${column} + :amount
         WHERE USER_ID = :id`,
        {
          amount: tx.AMOUNT,
          id: tx.USER_ID,
        }
      );
    }

    // 5. UPDATE STATUS
    await executeQuery(
      `UPDATE TRANSACTIONS
       SET STATUS = 'approved'
       WHERE TRANSACTION_ID = :id OR TRANSACTION_REF = :id`,
      { id }
    );

    return res.json({
      success: true,
      message: "Transaction approved successfully",
    });

  } catch (error) {
    console.error("Approve error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const rejectTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    const txResult = await executeQuery(
      `SELECT * FROM TRANSACTIONS
       WHERE TRANSACTION_ID = :id OR TRANSACTION_REF = :id`,
      { id }
    );

    if (!txResult.length) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found"
      });
    }

    const tx = txResult[0];

    if (tx.STATUS === "rejected") {
      return res.status(400).json({
        success: false,
        message: "Already rejected"
      });
    }

    if (tx.STATUS === "approved") {
      return res.status(400).json({
        success: false,
        message: "Cannot reject approved transaction"
      });
    }

    const walletMap = {
      PKR: "PKR_BALANCE",
      USD: "USD_BALANCE",
      GBP: "GBP_BALANCE"
    };

    // ✅ REFUND ONLY IF WITHDRAW
    if (tx.TYPE === "withdraw") {
      const wallet = (tx.FROM_WALLET || "").toUpperCase();
      const column = walletMap[wallet];

      if (!column) {
        return res.status(400).json({
          success: false,
          message: "Invalid wallet type"
        });
      }

      await executeQuery(
        `UPDATE USERS
         SET ${column} = ${column} + :amount
         WHERE USER_ID = :userId`,
        {
          amount: tx.AMOUNT,
          userId: tx.USER_ID
        }
      );
    }

    await executeQuery(
      `UPDATE TRANSACTIONS
       SET STATUS = 'rejected'
       WHERE TRANSACTION_ID = :id OR TRANSACTION_REF = :id`,
      { id }
    );

    return res.status(200).json({
      success: true,
      message: "Transaction rejected successfully"
    });

  } catch (error) {
    console.error("Reject error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};


export const getAllTransactions = async (req, res) => {
  try {
    let { page = 1, limit = 20, type } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    // base query
    let query = `
      SELECT *
      FROM TRANSACTIONS
      WHERE 1=1
    `;

    const params = { offset, limit };

    // optional filter (deposit / withdraw / exchange)
    if (type) {
      query += ` AND LOWER(TYPE) = LOWER(:type)`;
      params.type = type;
    }

    query += `
      ORDER BY CREATED_AT DESC
      OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY
    `;

    const transactions = await executeQuery(query, params);

    // total count
    let countQuery = `SELECT COUNT(*) AS TOTAL FROM TRANSACTIONS WHERE 1=1`;

    const countParams = {};

    if (type) {
      countQuery += ` AND LOWER(TYPE) = LOWER(:type)`;
      countParams.type = type;
    }

    const countResult = await executeQuery(countQuery, countParams);

    const total = countResult[0].TOTAL;

    return res.status(200).json({
      success: true,
      message: "Transactions fetched successfully",
      transactions,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalTransactions: total
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error fetching transactions",
      error: error.message
    });
  }
};


export const getAllDeposits = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    // 1. get deposits
    const deposits = await executeQuery(
      `SELECT *
       FROM TRANSACTIONS
       WHERE TYPE = 'deposit'
       ORDER BY CREATED_AT DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit }
    );

    // 2. count total deposits
    const countResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL
       FROM TRANSACTIONS
       WHERE TYPE = 'deposit'`
    );

    const total = countResult[0].TOTAL;

    res.status(200).json({
      success: true,
      message: "All deposits fetched successfully",
      deposits,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalDeposits: total
    });

  } catch (error) {
    console.error("Error fetching deposits:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

export const getPendingDeposits = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    const pendingDeposits = await executeQuery(
      `SELECT 
          t.TRANSACTION_REF,
          t.USER_ID,
          u.NAME AS USER_NAME,
          u.EMAIL AS USER_EMAIL,
          t.AMOUNT,
          t.TRANSACTION_ID,
          t.TO_WALLET,
          t.PAYMENT_APP,
          t.STATUS,
          t.CREATED_AT
       FROM TRANSACTIONS t
       JOIN USERS u ON u.USER_ID = t.USER_ID
       WHERE t.TYPE = 'deposit'
       AND t.STATUS = 'pending'
       ORDER BY t.CREATED_AT DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit }
    );

    const countResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL
       FROM TRANSACTIONS
       WHERE TYPE = 'deposit'
       AND STATUS = 'pending'`
    );

    const total = countResult[0].TOTAL;

    return res.json({
      success: true,
      message: "Pending deposits fetched successfully",
      pendingDeposits,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalPendingDeposits: total,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};

export const getAllWithdrawals = async (req, res) => {
  try {
    let { page = 1, limit = 20 } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 20;

    const offset = (page - 1) * limit;

    // 1. fetch withdrawals
    const withdrawals = await executeQuery(
      `SELECT *
       FROM TRANSACTIONS
       WHERE TYPE = 'withdraw'
       ORDER BY CREATED_AT DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit }
    );

    // 2. total count
    const countResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL
       FROM TRANSACTIONS
       WHERE TYPE = 'withdraw'`
    );

    const total = countResult[0].TOTAL;

    res.status(200).json({
      success: true,
      message: "All withdrawals fetched successfully",
      withdrawals,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalWithdrawals: total
    });

  } catch (error) {
    console.error("Error fetching withdrawals:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};


export const getPendingWithdraws = async (req, res) => {
  try {
    const withdrawals = await executeQuery(
      `SELECT 
          T.TRANSACTION_ID,
          T.TRANSACTION_REF,
          T.USER_ID,
          T.AMOUNT,
          T.FROM_WALLET,
          T.STATUS,
          T.CREATED_AT,
          T.PAYMENT_APP,
          T.HOLDER_NAME,
          T.ACCOUNT_NUMBER,
          U.NAME,
          U.EMAIL
       FROM TRANSACTIONS T
       JOIN USERS U ON U.USER_ID = T.USER_ID
       WHERE T.TYPE = 'withdraw'
       AND T.STATUS = 'pending'
       ORDER BY T.CREATED_AT DESC`
    );

    const response = withdrawals.map((tx) => ({
      transactionId: tx.TRANSACTION_ID || tx.TRANSACTION_REF,
      status: tx.STATUS,
      amount: tx.AMOUNT,
      fromWallet: tx.FROM_WALLET,

      methodName: tx.PAYMENT_APP || "Unknown Method",

      holderName: tx.HOLDER_NAME || "N/A",
      accountNumber: tx.ACCOUNT_NUMBER || "N/A",

      createdAt: tx.CREATED_AT,

      user: {
        id: tx.USER_ID,
        name: tx.NAME,
        email: tx.EMAIL,
      },
    }));

    return res.json({
      success: true,
      withdrawals: response,
    });

  } catch (error) {
    console.error("Pending withdraw fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getTicketDetailsAdmin = async (req, res) => {
  try {
    const ticketId = req.params.id;

    const result = await executeQuery(
      `SELECT 
          T.TICKET_ID,
          T.USER_ID,
          T.SUBJECT,
          T.MESSAGE,
          T.STATUS,
          T.CREATED_AT,
          U.NAME,
          U.EMAIL
       FROM SUPPORT_TICKETS T
       JOIN USERS U ON U.USER_ID = T.USER_ID
       WHERE T.TICKET_ID = :ticketId`,
      { ticketId }
    );

    if (!result.length) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found"
      });
    }

    const t = result[0];

    res.status(200).json({
      success: true,
      ticket: {
        ticketId: t.TICKET_ID,
        subject: t.SUBJECT,
        message: t.MESSAGE,
        status: t.STATUS,
        createdAt: t.CREATED_AT,

        user: {
          id: t.USER_ID,
          name: t.NAME,
          email: t.EMAIL
        }
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};



export const getDashboardStats = async (req, res) => {
  try {
    // 1. Total users
    const usersResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL FROM USERS`
    );

    // 2. Total transactions
    const txResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL FROM TRANSACTIONS`
    );

    // 3. Total deposits
    const depositResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL 
       FROM TRANSACTIONS 
       WHERE TYPE = 'deposit'`
    );

    // 4. Total withdrawals
    const withdrawResult = await executeQuery(
      `SELECT COUNT(*) AS TOTAL 
       FROM TRANSACTIONS 
       WHERE TYPE = 'withdraw'`
    );

    res.json({
      success: true,
      totalUsers: usersResult[0].TOTAL,
      totalTransactions: txResult[0].TOTAL,
      totalDeposits: depositResult[0].TOTAL,
      totalWithdraws: withdrawResult[0].TOTAL,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};



export const createDepositMethod = async (req, res) => {
  try {
    const {
      gateway,
      currency,
      address,
      depositUrl,
      instructions,
      minAmount,
      maxAmount
    } = req.body;

    const min = Number(minAmount);
    const max = Number(maxAmount);

    
    if (!gateway || !currency || !address || !min || !max) {
      return res.status(400).json({
        success: false,
        message: "Gateway, currency, address, minAmount and maxAmount are required."
      });
    }

    if (min > max) {
      return res.status(400).json({
        success: false,
        message: "minAmount cannot be greater than maxAmount."
      });
    }


    const safeInstructions =
      typeof instructions === "string"
        ? instructions
        : JSON.stringify(instructions || "");


    await executeQuery(
      `INSERT INTO DEPOSIT_METHODS
       (METHOD_ID, GATEWAY, CURRENCY, ADDRESS, DEPOSIT_URL, INSTRUCTIONS, MIN_AMOUNT, MAX_AMOUNT, CREATED_AT)
       VALUES
       (DEPOSIT_METHODS_SEQ.NEXTVAL, :gateway, :currency, :address, :depositUrl, :instructions, :minAmount, :maxAmount, SYSDATE)`,

      {
        gateway,
        currency,
        address,
        depositUrl,
        instructions: safeInstructions,
        minAmount: min,
        maxAmount: max
      }
    );

    res.status(201).json({
      success: true,
      message: "Deposit method created successfully"
    });

  } catch (err) {
    console.error("Error creating deposit method:", err);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};


export const getDepositMethods = async (req, res) => {
  try {
    const methods = await executeQuery(
      `SELECT 
          METHOD_ID,
          GATEWAY,
          CURRENCY,
          ADDRESS,
          DEPOSIT_URL,
          INSTRUCTIONS,
          MIN_AMOUNT,
          MAX_AMOUNT,
          CREATED_AT
       FROM DEPOSIT_METHODS
       ORDER BY METHOD_ID DESC`
    );

    res.status(200).json({
      success: true,
      methods
    });

  } catch (err) {
    console.error("Error fetching deposit methods:", err);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};


export const updateDepositMethod = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      gateway,
      currency,
      minAmount,
      maxAmount,
      address,
      instructions,
      depositUrl
    } = req.body;

    // 1. Check if method exists
    const existing = await executeQuery(
      `SELECT * FROM DEPOSIT_METHODS WHERE METHOD_ID = :id`,
      { id }
    );

    if (!existing.length) {
      return res.status(404).json({
        success: false,
        message: "Deposit method not found"
      });
    }


    await executeQuery(
      `UPDATE DEPOSIT_METHODS
       SET 
         GATEWAY = NVL(:gateway, GATEWAY),
         CURRENCY = NVL(:currency, CURRENCY),
         MIN_AMOUNT = NVL(:minAmount, MIN_AMOUNT),
         MAX_AMOUNT = NVL(:maxAmount, MAX_AMOUNT),
         ADDRESS = NVL(:address, ADDRESS),
         INSTRUCTIONS = NVL(:instructions, INSTRUCTIONS),
         DEPOSIT_URL = NVL(:depositUrl, DEPOSIT_URL)
       WHERE METHOD_ID = :id`,
      {
        id,
        gateway,
        currency,
        minAmount,
        maxAmount,
        address,
        instructions,
        depositUrl
      }
    );

    // 3. Fetch updated record
    const updated = await executeQuery(
      `SELECT * FROM DEPOSIT_METHODS WHERE METHOD_ID = :id`,
      { id }
    );

    res.json({
      success: true,
      message: "Deposit method updated successfully",
      method: updated[0]
    });

  } catch (err) {
    console.error("Update deposit method error:", err);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};





export const deleteDepositMethod = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Check if method exists
    const method = await executeQuery(
      `SELECT METHOD_ID 
       FROM DEPOSIT_METHODS 
       WHERE METHOD_ID = :id`,
      { id }
    );

    if (!method.length) {
      return res.status(404).json({
        success: false,
        message: "Deposit method not found"
      });
    }

    
    await executeQuery(
      `DELETE FROM DEPOSIT_METHODS 
       WHERE METHOD_ID = :id`,
      { id }
    );

    return res.json({
      success: true,
      message: "Deposit method deleted successfully"
    });

  } catch (err) {
    console.error("DELETE METHOD ERROR:", err);

    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};




export const getDepositById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await executeQuery(
      `SELECT *
       FROM TRANSACTIONS
       WHERE TYPE = 'deposit'
       AND LOWER(TRANSACTION_REF) = LOWER(:id)`,
      { id }
    );

    if (!result.length) {
      return res.status(404).json({
        success: false,
        message: "Deposit not found"
      });
    }

    return res.status(200).json({
      success: true,
      deposit: result[0]
    });

  } catch (err) {
    console.error("Error finding deposit by ID:", err);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};



export const getTransactionDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const isNumeric = !isNaN(id);

    
    const txResult = await executeQuery(
      `SELECT * 
       FROM TRANSACTIONS 
       WHERE ${isNumeric ? "TRANSACTION_ID = :id" : "TRANSACTION_REF = :id"}`,
      { id }
    );

    if (!txResult.length) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    const tx = txResult[0];

    
    const userResult = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, PKR_BALANCE, USD_BALANCE, GBP_BALANCE
       FROM USERS
       WHERE USER_ID = :userId`,
      { userId: tx.USER_ID }
    );

    const user = userResult[0] || null;


    let method = null;

    if (tx.TYPE === "deposit") {
      const methodResult = await executeQuery(
        `SELECT *
         FROM DEPOSIT_METHODS
         WHERE GATEWAY = :gateway OR CURRENCY = :currency`,
        {
          gateway: tx.PAYMENT_APP,
          currency: tx.PAYMENT_APP,
        }
      );

      method = methodResult[0] || null;
    }

    
    const response = {
      transaction: {
        id: tx.TRANSACTION_ID,
        ref: tx.TRANSACTION_REF,
        type: tx.TYPE,
        amount: tx.AMOUNT,
        status: tx.STATUS,
        transactionId: tx.TRANSACTION_ID,
        paymentApp: tx.PAYMENT_APP,
        toWallet: tx.TO_WALLET,
        fromWallet: tx.FROM_WALLET,
        createdAt: tx.CREATED_AT,
      },

      user: user
        ? {
            id: user.USER_ID,
            name: user.NAME,
            email: user.EMAIL,
            balances: {
              PKR: user.PKR_BALANCE,
              USD: user.USD_BALANCE,
              GBP: user.GBP_BALANCE,
            },
          }
        : null,

      method: method
        ? {
            id: method.METHOD_ID,
            gateway: method.GATEWAY,
            currency: method.CURRENCY,
            address: method.ADDRESS,
            minAmount: method.MIN_AMOUNT,
            maxAmount: method.MAX_AMOUNT,
          }
        : null,
    };

    return res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Transaction Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const getTransactionByTransactionId = async (req, res) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId || transactionId.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Transaction ID is required"
      });
    }

    const result = await executeQuery(
      `SELECT *
       FROM TRANSACTIONS
       WHERE LOWER(TRANSACTION_REF) = LOWER(:transactionId)`,
      {
        transactionId: transactionId.trim()
      }
    );

    if (!result.length) {
      return res.status(404).json({
        success: false,
        message: "No transaction found with this Transaction ID"
      });
    }

    return res.status(200).json({
      success: true,
      transaction: result[0]
    });

  } catch (err) {
    console.log("Error finding transaction:", err);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};




export const getWithdrawalMethods = async (req, res) => {
  try {
    const methods = await executeQuery(
      `SELECT *
       FROM WITHDRAWAL_METHODS
       ORDER BY METHOD_ID DESC`
    );

    return res.status(200).json({
      success: true,
      methods
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch methods",
      error: error.message
    });
  }
};




export const createWithdrawalMethod = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Method name is required"
      });
    }


    await executeQuery(
      `INSERT INTO WITHDRAWAL_METHODS
       (METHOD_ID, NAME, CREATED_AT)
       VALUES
       (WITHDRAWAL_METHODS_SEQ.NEXTVAL, :name, SYSDATE)`,
      { name: name.trim() }
    );

    return res.status(201).json({
      success: true,
      message: "Withdrawal method created successfully"
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to create method",
      error: error.message
    });
  }
};


// delete withdrawal method

export const deleteWithdrawalMethod = async (req, res) => {
  try {
    const { id } = req.params;


    const method = await executeQuery(
      `SELECT METHOD_ID 
       FROM WITHDRAWAL_METHODS 
       WHERE METHOD_ID = :id`,
      { id }
    );

    if (!method.length) {
      return res.status(404).json({
        success: false,
        message: "Method not found"
      });
    }

  
    await executeQuery(
      `DELETE FROM WITHDRAWAL_METHODS 
       WHERE METHOD_ID = :id`,
      { id }
    );

    return res.status(200).json({
      success: true,
      message: "Withdrawal method deleted successfully"
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete method",
      error: error.message
    });
  }
};