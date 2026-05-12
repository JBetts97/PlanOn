import { Request, Response } from "express";
import { authenticate } from "../middleware/auth";
import { prisma } from "../db";

export const vote = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { optionId, eventId, voteType } = req.body;

    if (!optionId || !eventId || !voteType) {
      return res.status(400).json({ error: "Option ID, event ID, and vote type required" });
    }

    const existingVote = await prisma.vote.findFirst({
      where: {
        userId,
        voteType,
        optionId,
      },
    });

    if (existingVote) {
      return res.status(400).json({ error: "Already voted for this option" });
    }

    const vote = await prisma.vote.create({
      data: {
        userId,
        voterEmail: (req as any).email || undefined,
        eventId,
        voteType,
        optionId,
      },
    });

    // Check if all attendees have voted yes for this option to auto-confirm event
    if (voteType === "DATE") {
      const yesVotes = await prisma.vote.count({
        where: {
          eventId,
          voteType: "DATE",
          optionId,
        },
      });

      // Get all attendees (not just ACCEPTED - anyone invited can vote)
      const attendees = await prisma.attendee.findMany({
        where: { eventId },
      });

      const totalAttendees = attendees.length;
      if (totalAttendees > 0 && yesVotes >= totalAttendees) {
        // Mark the date option as selected
        await prisma.dateOption.update({
          where: { id: optionId },
          data: { selected: true },
        });

        // Update event status to confirmed and date type to fixed
        const dateOption = await prisma.dateOption.findUnique({
          where: { id: optionId },
        });

        await prisma.event.update({
          where: { id: eventId },
          data: { 
            status: "CONFIRMED",
            dateType: "FIXED",
            startDate: dateOption?.proposedFrom,
            endDate: dateOption?.proposedTo,
          },
        });
      }
    }

    res.status(201).json(vote);
  } catch (error) {
    res.status(500).json({ error: "Failed to submit vote" });
  }
};

export const unvote = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { optionId, voteType } = req.params;

    const deleted = await prisma.vote.deleteMany({
      where: {
        userId,
        voteType: voteType as any,
        optionId,
      },
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: "Vote not found" });
    }

    res.json({ message: "Vote removed successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to remove vote" });
  }
};

export const getVotingResults = async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const votes = await prisma.vote.groupBy({
      by: ["voteType", "optionId"],
      where: { eventId },
      _count: true,
      orderBy: { _count: { optionId: "desc" } },
    });

    const voterVotes = await prisma.vote.findMany({
      where: { eventId },
      select: {
        userId: true,
        voteType: true,
        optionId: true,
        voterEmail: true,
        voter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: {
        creatorId: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const attendees = await prisma.attendee.findMany({
      where: {
        eventId,
        status: "ACCEPTED",
      },
      select: {
        id: true,
        email: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const dateOptions = await prisma.dateOption.findMany({
      where: { eventId },
    });

    res.json({
      votes,
      voterVotes,
      attendees,
      totalAttendees: attendees.length + 1,
      eventCreator: event?.creator,
      dateOptions,
      isEventConfirmed: event?.creatorId ? ((await prisma.event.findUnique({ where: { id: eventId } }))?.status) === "CONFIRMED" : false,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch voting results" });
  }
};

export const getAttendeeVotes = async (req: Request, res: Response) => {
  try {
    const { eventId, attendeeId } = req.params;

    const votes = await prisma.vote.findMany({
      where: {
        eventId,
        userId: attendeeId,
      },
    });

    // Get all attendees for this event
    const attendees = await prisma.attendee.findMany({
      where: {
        eventId,
        status: "ACCEPTED",
      },
      select: {
        email: true,
      },
    });

    res.json({
      votes,
      attendees,
      isEventOwner: (req as any).userId === (await prisma.event.findUnique({ where: { id: eventId } }))?.creatorId,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch attendee votes" });
  }
};

export const resetVoting = async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    await prisma.vote.deleteMany({
      where: { eventId },
    });

    res.json({ message: "Voting reset successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to reset voting" });
  }
};
