// src/controllers/authController.js
import User from "../models/User.js";
import { successResponse, errorResponse } from "../utils/apiResponse.js";

/**
 * Login handler - compatible with AppSheet API
 */
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return errorResponse(res, "Username and password are required", 400);
    }

    const user = await User.findOne({ username }).lean();

    if (!user) {
      return errorResponse(res, "Invalid username or password", 401);
    }

    // Note: In production, use bcrypt for password hashing
    if (user.password !== password) {
      return errorResponse(res, "Invalid username or password", 401);
    }

    // Return user data (AppSheet compatible format)
    const userData = {
      ...user,
      _id: user._id.toString(),
    };

    successResponse(res, [userData], "Login successful");
  } catch (error) {
    errorResponse(res, error.message, 500);
  }
};

/**
 * Get current user
 */
export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];

    if (!userId) {
      return errorResponse(res, "User ID not provided", 400);
    }

    const user = await User.findById(userId).lean();

    if (!user) {
      return errorResponse(res, "User not found", 404);
    }

    successResponse(res, user);
  } catch (error) {
    errorResponse(res, error.message, 500);
  }
};
