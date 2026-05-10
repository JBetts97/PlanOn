import express from "express";
import { authenticate } from "../middleware/auth";
import {
  createInvitation,
  getInvitation,
  acceptInvitation,
  rejectInvitation,
  getEventAttendees,
  deleteInvitation
} from "../controllers/invitations";

const router = express.Router();

router.post("/", authenticate, createInvitation);
router.get("/:token", getInvitation);
router.post("/:token/accept", acceptInvitation);
router.post("/:token/reject", rejectInvitation);
router.get("/:eventId/attendees", getEventAttendees);
router.delete("/:eventId/attendees/:attendeeId", authenticate, deleteInvitation);

export default router;
