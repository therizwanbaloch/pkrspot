import { executeQuery } from "../config/db.js";
import bcrypt from "bcryptjs";

export const getUserData = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized access – please log in again.",
      });
    }

    const result = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, PKR_BALANCE, USD_BALANCE, GBP_BALANCE
       FROM USERS
       WHERE USER_ID = :id`,
      { id: userId }
    );

    const user = result?.[0];

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });

  } catch (err) {
    console.error("Error fetching user data:", err);

    return res.status(500).json({
      success: false,
      message: "Server error. Please try again later.",
    });
  }
};



export const updateUserData = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { name, password } = req.body;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    
    const result = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL, PASSWORD FROM USERS WHERE USER_ID = :id`,
      { id: userId }
    );

    const user = result?.[0];

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    let updatedName = user.NAME;
    let updatedPassword = user.PASSWORD;

    
    if (name && name.trim() !== "") {
      updatedName = name.trim();
    }

    
    if (password && password.trim() !== "") {
      updatedPassword = await bcrypt.hash(password.trim(), 10);
    }


    await executeQuery(
      `UPDATE USERS
       SET NAME = :name,
           PASSWORD = :password
       WHERE USER_ID = :id`,
      {
        name: updatedName,
        password: updatedPassword,
        id: userId,
      }
    );

    return res.status(200).json({
      message: "Profile updated successfully",
    });

  } catch (err) {
    console.error(err);

    return res.status(500).json({
      message: "Server error",
    });
  }
};