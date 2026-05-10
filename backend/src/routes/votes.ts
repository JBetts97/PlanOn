import express from "express";
import { authenticate } from "../middleware/auth";
import {
  vote,
  unvote,
  getVotingResults,
  getAttendeeVotes,
  resetVoting
} from "../controllers/votes";

const router = express.Router();

router.post("/vote", authenticate, vote);
router.delete("/vote/:voteType/:optionId", authenticate, unvote);
router.get("/:eventId/results", getVotingResults);
router.get("/:eventId/attendee-votes/:attendeeId", getAttendeeVotes);
router.post("/reset/:eventId", authenticate, resetVoting);

export default router;
