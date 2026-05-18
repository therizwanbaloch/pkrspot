import { executeQuery } from "../config/db.js";



export const getRates = async (req, res) => {
  try {
    const rates = await executeQuery(
      `SELECT * FROM RATES ORDER BY UPDATED_AT DESC`
    );

    return res.status(200).json({
      success: true,
      message: "Rates fetched successfully",
      rates,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error while fetching rates",
    });
  }
};


export const createRate = async (req, res) => {
  try {
    const { fromCurrency, toCurrency, rate } = req.body;

    if (!fromCurrency || !toCurrency || !rate) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (isNaN(rate) || rate <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid rate value",
      });
    }

    
    const existing = await executeQuery(
      `SELECT * FROM RATES 
       WHERE FROM_CURRENCY = :fromCurrency 
       AND TO_CURRENCY = :toCurrency`,
      { fromCurrency, toCurrency }
    );

    
    if (existing.length > 0) {
      await executeQuery(
        `UPDATE RATES
         SET RATE = :rate,
             UPDATED_AT = CURRENT_TIMESTAMP
         WHERE FROM_CURRENCY = :fromCurrency
         AND TO_CURRENCY = :toCurrency`,
        { rate, fromCurrency, toCurrency }
      );

      return res.status(200).json({
        success: true,
        message: "Rate updated",
      });
    }


    await executeQuery(
      `INSERT INTO RATES (FROM_CURRENCY, TO_CURRENCY, RATE)
       VALUES (:fromCurrency, :toCurrency, :rate)`,
      { fromCurrency, toCurrency, rate }
    );

    return res.status(201).json({
      success: true,
      message: "Rate created",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};




export const updateRate = async (req, res) => {
  try {
    const { id } = req.params;
    const { fromCurrency, toCurrency, rate } = req.body;

    const result = await executeQuery(
      `SELECT * FROM RATES WHERE RATE_ID = :id`,
      { id }
    );

    if (!result || result.length === 0) {
      return res.status(404).json({
        message: "Rate not found",
      });
    }

    await executeQuery(
      `UPDATE RATES
       SET FROM_CURRENCY = :fromCurrency,
           TO_CURRENCY = :toCurrency,
           RATE = :rate,
           UPDATED_AT = CURRENT_TIMESTAMP
       WHERE RATE_ID = :id`,
      { fromCurrency, toCurrency, rate, id }
    );

    return res.status(200).json({
      message: "Rate updated successfully",
    });

  } catch (error) {
    return res.status(500).json({
      message: "Error updating rate",
      error: error.message,
    });
  }
};




export const deleteRate = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await executeQuery(
      `SELECT * FROM RATES WHERE RATE_ID = :id`,
      { id }
    );

    if (!result || result.length === 0) {
      return res.status(404).json({
        message: "Rate not found",
      });
    }

    await executeQuery(
      `DELETE FROM RATES WHERE RATE_ID = :id`,
      { id }
    );

    return res.status(200).json({
      message: "Rate deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      message: "Error deleting rate",
      error: error.message,
    });
  }
};