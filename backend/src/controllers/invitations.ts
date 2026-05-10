import { Request, Response } from "express";
import { prisma } from "../db";

// Generate a random token for invitation
export const generateToken = () => {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < 32; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
};

export const createInvitation = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, email } = req.body;

    if (!eventId || !email) {
      return res.status(400).json({ error: "Event ID and email are required" });
    }

    // Check if attendee already exists for this event
    const existingAttendee = await prisma.attendee.findUnique({
      where: { eventId_email: { eventId, email } },
    });

    if (existingAttendee) {
      return res.status(400).json({ error: "Already invited to this event" });
    }

    // Check if user exists with this email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Generate a shareable token
    const token = generateToken();

    // Create the attendee invitation
    const invitation = await prisma.attendee.create({
      data: {
        email,
        eventId,
        status: user ? "ACCEPTED" : "PENDING", // Auto-accept if user exists
        invitedById: userId,
        userId: user?.id || null,
        token,
      },
      include: {
        event: {
          select: { id: true, title: true },
        },
      },
    });

    res.status(201).json({
      ...invitation,
      token,
      inviteLink: `${process.env.FRONTEND_URL}/invite/${token}`,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to create invitation" });
  }
};

export const getInvitation = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    // Find attendee by token
    const attendee = await prisma.attendee.findFirst({
      where: {
        token,
        status: "PENDING",
      },
      include: {
        event: true,
        invitedBy: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    if (!attendee) {
      return res.status(404).json({ error: "Invitation not found" });
    }

    res.json(attendee);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch invitation" });
  }
};

export const acceptInvitation = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    const updated = await prisma.attendee.updateMany({
      where: {
        token,
        status: "PENDING",
      },
      data: {
        status: "ACCEPTED",
      },
    });

    if (updated.count === 0) {
      return res.status(404).json({ error: "Invitation not found or already processed" });
    }

    const result = await prisma.attendee.findMany({
      where: {
        token,
        status: "ACCEPTED",
      },
      include: {
        event: true,
      },
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to accept invitation" });
  }
};

export const rejectInvitation = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    const updated = await prisma.attendee.updateMany({
      where: {
        token,
        status: "PENDING",
      },
      data: {
        status: "REJECTED",
      },
    });

    if (updated.count === 0) {
      return res.status(404).json({ error: "Invitation not found or already processed" });
    }

    res.json({ message: "Invitation rejected" });
  } catch (error) {
    res.status(500).json({ error: "Failed to reject invitation" });
  }
};

export const getEventAttendees = async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const attendees = await prisma.attendee.findMany({
      where: {
        eventId,
      },
      select: {
        id: true,
        email: true,
        status: true,
        invitedAt: true,
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        invitedAt: "desc",
      },
    });

    res.json(attendees);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch attendees" });
  }
};

export const deleteInvitation = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, attendeeId } = req.params;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { creatorId: true },
    });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event owner can delete invitations" });
    }

    await prisma.attendee.delete({
      where: { id: attendeeId },
    });

    res.json({ message: "Invitation deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete invitation" });
  }
};