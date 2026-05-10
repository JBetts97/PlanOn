import express from "express";
import { authenticate } from "../middleware/auth";
import { register, login, getProfile, updateProfile, deleteAccount } from "../controllers/auth";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authenticate, getProfile);
router.put("/me", authenticate, updateProfile);
router.delete("/me", authenticate, deleteAccount);

export default router;
