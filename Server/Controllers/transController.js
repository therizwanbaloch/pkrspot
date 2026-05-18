import { executeQuery } from "../config/db.js";

const allowedWallets = ["PKR", "USD", "GBP"];


export const getGatewayNames = async (req, res) => {
  try {
    const methods = await executeQuery(
      `SELECT METHOD_ID, GATEWAY 
       FROM DEPOSIT_METHODS
       ORDER BY METHOD_ID DESC`
    );

    const formatted = methods.map((m) => ({
      id: m.METHOD_ID,
      gateway: m.GATEWAY
    }));

    res.json({ success: true, methods: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getGatewayDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await executeQuery(
      `SELECT 
          METHOD_ID,
          GATEWAY,
          CURRENCY,
          ADDRESS,
          DBMS_LOB.SUBSTR(INSTRUCTIONS, 4000, 1) AS INSTRUCTIONS,
          NVL(MIN_AMOUNT, 0) AS MIN_AMOUNT,
          NVL(MAX_AMOUNT, 0) AS MAX_AMOUNT
       FROM DEPOSIT_METHODS
       WHERE METHOD_ID = :id`,
      { id: Number(id) }
    );

    if (!result || result.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Method not found"
      });
    }

    const r = result[0];

    res.json({
      success: true,
      method: {
        id: r.METHOD_ID,
        gateway: r.GATEWAY || "",
        currency: r.CURRENCY || "",
        address: r.ADDRESS || "",
        instructions: typeof r.INSTRUCTIONS === "string"
          ? r.INSTRUCTIONS
          : "",
        minAmount: Number(r.MIN_AMOUNT || 0),
        maxAmount: Number(r.MAX_AMOUNT || 0)
      }
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};


export const createDeposit = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { methodId, amount, transactionId } = req.body;

    const amountNum = Number(amount);


    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access",
      });
    }


    if (!amountNum || amountNum <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid amount",
      });
    }

    
    if (!transactionId || transactionId.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Transaction ID is required",
      });
    }


    const methodResult = await executeQuery(
      `SELECT *
       FROM DEPOSIT_METHODS
       WHERE METHOD_ID = :methodId`,
      { methodId: Number(methodId) }
    );

    if (!methodResult.length) {
      return res.status(404).json({
        success: false,
        message: "Selected deposit method not found",
      });
    }

    const method = methodResult[0];

    
    if (
      amountNum < Number(method.MIN_AMOUNT) ||
      amountNum > Number(method.MAX_AMOUNT)
    ) {
      return res.status(400).json({
        success: false,
        message: `Amount must be between ${method.MIN_AMOUNT} and ${method.MAX_AMOUNT}`,
      });
    }

    
    const transactionRef = "TRX" + Date.now();


    const toWallet = (method.ADDRESS || "").substring(0, 255);
    const paymentApp = (method.CURRENCY || "").substring(0, 50);
    const cleanTxId = transactionId.trim().substring(0, 100);

    
    await executeQuery(
      `INSERT INTO TRANSACTIONS
       (TRANSACTION_REF, USER_ID, TYPE, TO_WALLET, AMOUNT,
        TRANSACTION_ID, PAYMENT_APP, STATUS, CREATED_AT)
       VALUES
       (:transactionRef, :userId, 'deposit', :toWallet, :amount,
        :transactionId, :paymentApp, 'pending', SYSDATE)`,
      {
        transactionRef,
        userId,
        toWallet,
        amount: amountNum,
        transactionId: cleanTxId,
        paymentApp,
      }
    );

    return res.status(201).json({
      success: true,
      message: "Deposit request submitted. Awaiting admin approval.",
    });

  } catch (error) {
    console.error("Deposit Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};



export const withdraw = async (req, res) => {
  try {
    const userId = Number(req.user.id);

    const {
      wallet,
      amount,
      methodId,
      holderName,
      accountNumber,
    } = req.body;

    const amountNum = Number(amount);

    if (!wallet || !amountNum || amountNum <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid withdrawal data",
      });
    }

    
    const column = `${wallet}_BALANCE`;

    const userResult = await executeQuery(
      `SELECT ${column} AS BALANCE FROM USERS WHERE USER_ID = :userId`,
      { userId }
    );

    if (!userResult.length) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const balance = Number(userResult[0].BALANCE || 0);

    if (balance < amountNum) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }


    const methodResult = await executeQuery(
      `SELECT NAME FROM WITHDRAWAL_METHODS WHERE METHOD_ID = :id`,
      { id: Number(methodId) }
    );

    const methodName =
      methodResult.length > 0 ? methodResult[0].NAME : "Unknown";

    
    await executeQuery(
      `UPDATE USERS
       SET ${column} = ${column} - :amount
       WHERE USER_ID = :userId`,
      {
        amount: amountNum,
        userId,
      }
    );

    const fee = amountNum * 0.01;
    const finalAmount = amountNum - fee;

    const transactionRef = `WD-${Date.now()}`;

    
    await executeQuery(
      `INSERT INTO TRANSACTIONS
        (TRANSACTION_REF,
         USER_ID,
         TYPE,
         FROM_WALLET,
         AMOUNT,
         CONVERTED_AMOUNT,
         PAYMENT_APP,
         HOLDER_NAME,
         ACCOUNT_NUMBER,
         STATUS,
         CREATED_AT)
       VALUES
        (:transactionRef,
         :userId,
         'withdraw',
         :wallet,
         :amount,
         :finalAmount,
         :paymentApp,
         :holderName,
         :accountNumber,
         'pending',
         SYSDATE)`,
      {
        transactionRef,
        userId,
        wallet,
        amount: amountNum,
        finalAmount,
        paymentApp: methodName,
        holderName,
        accountNumber,
      }
    );

    return res.json({
      success: true,
      message: "Withdrawal submitted successfully",
      fee,
      finalAmount,
    });

  } catch (error) {
    console.error("Withdraw Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const recentTransactions = async (req, res) => {
  try {
    const userId = Number(req.user.id || req.user.USER_ID);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not found in request",
      });
    }

    const transactions = await executeQuery(
      `
      SELECT
        TRANSACTION_ID,
        USER_ID,
        TYPE,
        FROM_WALLET,
        TO_WALLET,
        AMOUNT,
        CONVERTED_AMOUNT,
        TRANSACTION_REF,
        STATUS,
        TO_CHAR(CREATED_AT, 'YYYY-MM-DD"T"HH24:MI:SS') AS CREATED_AT
      FROM TRANSACTIONS
      WHERE USER_ID = :userId
      ORDER BY CREATED_AT DESC
      FETCH FIRST 10 ROWS ONLY
      `,
      { userId }
    );

    
    const formatted = transactions.map((t) => ({
      id: t.TRANSACTION_ID,
      userId: t.USER_ID,
      type: t.TYPE,
      fromWallet: t.FROM_WALLET || null,
      toWallet: t.TO_WALLET || null,
      amount: Number(t.AMOUNT || 0),
      convertedAmount: Number(t.CONVERTED_AMOUNT || 0),
      transactionRef: t.TRANSACTION_REF,
      status: t.STATUS,
      createdAt: t.CREATED_AT, 
    }));

    res.json({
      success: true,
      transactions: formatted,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



export const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await executeQuery(
      `SELECT * 
       FROM TRANSACTIONS
       WHERE LOWER(TRANSACTION_REF) = LOWER(:id)`,
      { id }
    );

    if (!result.length) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({ success: true, transaction: result[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};




export const getConversionAmount = async (req, res) => {
  try {
    const { from, to, amount } = req.body;
    const userId = Number(req.user.id);
    const amountNum = Number(amount);

    if (!allowedWallets.includes(from) || !allowedWallets.includes(to)) {
      return res.status(400).json({ message: "Invalid currency" });
    }

    const column = `${from}_BALANCE`;

    const wallet = await executeQuery(
      `SELECT ${column} AS BALANCE
       FROM USERS
       WHERE USER_ID = :userId`,
      { userId }
    );

    if (!wallet.length || wallet[0].BALANCE < amountNum) {
      return res.status(400).json({
        message: "Insufficient balance or wallet not found"
      });
    }

    const rate = await executeQuery(
      `SELECT RATE 
       FROM RATES
       WHERE FROM_CURRENCY = :fromCurrency
       AND TO_CURRENCY = :toCurrency`,
      {
        fromCurrency: from,
        toCurrency: to
      }
    );

    if (!rate.length) {
      return res.status(404).json({ message: "Rate not found" });
    }

    res.json({
      success: true,
      receiveAmount: amountNum * rate[0].RATE
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};



export const performExchange = async (req, res) => {
  try {
    const { from, to, amount } = req.body;
    const userId = Number(req.user.id);
    const amountNum = Number(amount);

    // 1. Validate inputs
    if (!allowedWallets.includes(from) || !allowedWallets.includes(to)) {
      return res.status(400).json({ message: "Invalid currency" });
    }

    if (!amountNum || amountNum <= 0) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    if (from === to) {
      return res.status(400).json({ message: "Cannot exchange same currency" });
    }

    const fromColumn = `${from}_BALANCE`;
    const toColumn = `${to}_BALANCE`;

    // 2. Get user balances
    const wallet = await executeQuery(
      `SELECT PKR_BALANCE, USD_BALANCE, GBP_BALANCE
       FROM USERS
       WHERE USER_ID = :userId`,
      { userId }
    );

    if (!wallet.length) {
      return res.status(404).json({ message: "User not found" });
    }

    const userWallet = wallet[0];

    const balances = {
      PKR: Number(userWallet.PKR_BALANCE || 0),
      USD: Number(userWallet.USD_BALANCE || 0),
      GBP: Number(userWallet.GBP_BALANCE || 0),
    };

    // 3. Check balance
    if (balances[from] < amountNum) {
      return res.status(400).json({
        message: `Insufficient ${from} balance`,
      });
    }

    // 4. Get exchange rate
    const rateRes = await executeQuery(
      `SELECT RATE
       FROM RATES
       WHERE UPPER(FROM_CURRENCY) = UPPER(:fromCurrency)
       AND UPPER(TO_CURRENCY) = UPPER(:toCurrency)`,
      {
        fromCurrency: from,
        toCurrency: to,
      }
    );

    if (!rateRes.length) {
      return res.status(404).json({
        message: `Rate not found for ${from} → ${to}`,
      });
    }

    const rateValue = Number(rateRes[0].RATE);

    const receiveAmount = amountNum * rateValue;

    // 5. Calculate new balances (IMPORTANT FIX)
    const newFromBalance = balances[from] - amountNum;
    const newToBalance = balances[to] + receiveAmount;

    // 6. SAFE UPDATE (NO ARITHMETIC IN SQL)
    await executeQuery(
      `UPDATE USERS
       SET ${from}_BALANCE = :fromBal,
           ${to}_BALANCE = :toBal
       WHERE USER_ID = :userId`,
      {
        fromBal: newFromBalance,
        toBal: newToBalance,
        userId,
      }
    );

    // 7. Transaction reference
    const transactionRef = `EX-${Date.now()}`;

    // 8. Insert transaction log
    await executeQuery(
      `INSERT INTO TRANSACTIONS
       (USER_ID, TYPE, FROM_WALLET, TO_WALLET,
        AMOUNT, CONVERTED_AMOUNT, RATE,
        TRANSACTION_REF, STATUS, CREATED_AT)
       VALUES
       (:userId, 'exchange', :fromWallet, :toWallet,
        :amount, :receiveAmount, :rate,
        :transactionRef, 'completed', SYSDATE)`,
      {
        userId,
        fromWallet: from,
        toWallet: to,
        amount: amountNum,
        receiveAmount,
        rate: rateValue,
        transactionRef,
      }
    );

    return res.json({
      success: true,
      receiveAmount,
    });

  } catch (error) {
    console.error("Exchange error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};