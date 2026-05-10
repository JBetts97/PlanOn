import express from "express";
import { authenticate } from "../middleware/auth";
import { 
  getEvents, 
  createEvent, 
  getEventById, 
  updateEvent, 
  deleteEvent,
  addDateOption,
  addAccommodation,
  addActivity,
  confirmEvent,
  deleteDateOption,
  deleteAccommodation,
  deleteActivity,
} from "../controllers/events";

const router = express.Router();

router.get("/", getEvents);
router.post("/", authenticate, createEvent);
router.get("/:id", getEventById);
router.put("/:id", authenticate, updateEvent);
router.delete("/:id", authenticate, deleteEvent);
router.post("/:eventId/date-options", authenticate, addDateOption);
router.delete("/:eventId/date-options/:optionId", authenticate, deleteDateOption);
router.post("/:eventId/accommodations", authenticate, addAccommodation);
router.delete("/:eventId/accommodations/:optionId", authenticate, deleteAccommodation);
router.post("/:eventId/activities", authenticate, addActivity);
router.delete("/:eventId/activities/:optionId", authenticate, deleteActivity);
router.post("/:eventId/confirm", authenticate, confirmEvent);

export default router;
