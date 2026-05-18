import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { executeQuery } from "../config/db.js";

export const Register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    const existing = await executeQuery(
      "SELECT USER_ID FROM USERS WHERE EMAIL = :email",
      { email }
    );

    if (existing && existing.length > 0) {
      return res.status(400).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await executeQuery(
      `INSERT INTO USERS (NAME, EMAIL, PASSWORD)
       VALUES (:name, :email, :password)`,
      {
        name,
        email,
        password: hashedPassword,
      }
    );


    const result = await executeQuery(
      `SELECT USER_ID, NAME, EMAIL FROM USERS WHERE EMAIL = :email`,
      { email }
    );

    const user = result?.[0];

    if (!user) {
      return res.status(500).json({
        message: "User created but not fetched",
      });
    }


    const token = jwt.sign(
      { id: user.USER_ID, email: user.EMAIL },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );


    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user.USER_ID,
        name: user.NAME,
        email: user.EMAIL,
      },
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// LOGIN 

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "All fields are required" });

  
    const result = await executeQuery(
      "SELECT * FROM USERS WHERE EMAIL = :email",
      { email }
    );

    if (result.length === 0)
      return res.status(401).json({ message: "Invalid credentials" });

    const user = result[0];


    const isMatch = await bcrypt.compare(password, user.PASSWORD);

    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });

    
    const token = jwt.sign(
      { id: user.USER_ID, email: user.EMAIL },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.USER_ID,
        name: user.NAME,
        email: user.EMAIL,
      },
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};