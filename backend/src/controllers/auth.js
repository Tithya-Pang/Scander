import { createSupabaseClient, adminSupabase } from "../config/supabase.js";

import {
  loginStaff,
  updateStaffProfile,
} from "../services/auth.js";

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const result = await loginStaff(
      email.trim(),
      password
    );

    if (result.status !== 200) {
      return res.status(result.status).json({
        message: result.message,
      });
    }

    return res.status(200).json({
      message: "Login successful",
      ...result.data,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  return res.status(200).json({
    user: req.user,
  });
};

// ==========================================
// UPDATE STAFF PROFILE
// ==========================================

export const updateMe = async (req, res) => {
  try {
    const { full_name } = req.body || {};

    if (
      typeof full_name !== "string" ||
      !full_name.trim() || full_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Full name is required",
      });
    }

    const staff = await updateStaffProfile(
      req.user.id,
      full_name.trim()
    );

    if (!staff) {
      return res.status(404).json({
        message: "Staff profile not found",
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: staff.staff_id,
        email: req.user.email,
        full_name: staff.full_name,
        role: staff.role,
        restaurant_id: staff.restaurant_id,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);

    return res.status(500).json({
      message: "Failed to update profile",
    });
  }
};

// Reauthenticate using a separate client; never change another user's password.
export async function changePassword(req,res) {
  const {current_password,new_password}=req.body||{};
  if(typeof current_password!=="string"||!current_password||typeof new_password!=="string"||new_password.length<12||new_password.length>128||new_password===current_password) return res.status(400).json({message:"Choose a different password of 12–128 characters."});
  try {
    const client=createSupabaseClient();
    const {data,error}=await client.auth.signInWithPassword({email:req.user.email,password:current_password});
    if(error||data?.user?.id!==req.user.id) return res.status(400).json({message:"Current password is incorrect or verification failed."});
    const changed=await client.auth.updateUser({password:new_password});
    if(changed.error){ await client.auth.signOut({scope:"local"}); return res.status(400).json({message:"Password change rejected by the authentication service."}); }
    const signedOut=await client.auth.signOut({scope:"global"});
    return res.json({message:"Password changed. Sign in again.",sessions_revoked:!signedOut.error});
  } catch { return res.status(503).json({message:"Password operation could not be confirmed. Try signing in again before retrying."}); }
}
export async function logout(req,res) {
  try {
    const {error}=await adminSupabase.auth.admin.signOut(req.headers.authorization.split(" ")[1],"local");
    if(error) return res.status(503).json({message:"Server logout could not be confirmed."});
    return res.status(204).end();
  } catch { return res.status(503).json({message:"Server logout could not be confirmed."}); }
}
