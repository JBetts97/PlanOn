import { Request, Response } from "express";
import { authenticate } from "../middleware/auth";
import { prisma } from "../db";

const getUserId = (req: Request): string | null => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return null;
  try {
    const jwt = require("jsonwebtoken");
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };
    return decoded.id;
  } catch {
    return null;
  }
};

const isEventOwner = async (eventId: string, userId: string): Promise<boolean> => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  return event?.creatorId === userId;
};

export const getEvents = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.json([]);
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user) {
      return res.json([]);
    }

    const events = await prisma.event.findMany({
      where: {
        isActive: true,
        OR: [
          { creatorId: userId },
          { attendees: { some: { email: user.email } } },
        ],
      },
      include: {
        creator: { select: { id: true, email: true, name: true } },
        _count: {
          select: { attendees: true },
        },
      },
      orderBy: { startDate: "desc" },
    });

    res.json(events);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

export const createEvent = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { title, description, startDate, endDate, maxAttendees, dateType } = req.body;

    if (!title) {
    return res.status(400).json({ error: "Title required" });
    }
    
    if (dateType === "FIXED" && !startDate) {
      return res.status(400).json({ error: "Start date required for fixed date events" });
    }

    const event = await prisma.event.create({
      data: {
        title,
        description,
        dateType: dateType || "FLEXIBLE",
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        maxAttendees: parseInt(maxAttendees) || 100,
        creatorId: userId,
      },
    });

    // Auto-create date options for FIXED events if dates provided
    if (dateType === "FIXED" && startDate) {
      const dateOptionsToCreate = [
        { proposedFrom: startDate, proposedTo: endDate || null, title: "Event date", eventId: event.id },
      ];
      await prisma.dateOption.createMany({ data: dateOptionsToCreate });
    }

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ error: "Failed to create event" });
  }
};

export const getEventById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = getUserId(req);

    if (!userId) {
      return res.status(404).json({ error: "Event not found" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Event not found" });
    }

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, email: true, name: true } },
        dateOptions: true,
        accommodations: true,
        activities: true,
        attendees: {
          select: {
            id: true,
            email: true,
            status: true,
            invitedAt: true,
            user: {
              select: {
                id: true,
                name: true,
              },
            },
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
        },
      },
    });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (userId !== event.creatorId) {
      const attendee = await prisma.attendee.findFirst({
        where: {
          eventId: id,
          email: user.email,
        },
      });

      if (!attendee) {
        return res.status(404).json({ error: "Event not found" });
      }
    }

    res.json(event);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch event" });
  }
};

export const updateEvent = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event owner can update this event" });
    }

    const updatedEvent = await prisma.event.update({
      where: { id },
      data: req.body,
    });

    res.json(updatedEvent);
  } catch (error) {
    res.status(500).json({ error: "Failed to update event" });
  }
};

export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { id } = req.params;
    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event owner can delete this event" });
    }

    // Delete related records first to avoid foreign key constraint violations
    await prisma.activity.deleteMany({ where: { eventId: id } });
    await prisma.accommodation.deleteMany({ where: { eventId: id } });
    await prisma.dateOption.deleteMany({ where: { eventId: id } });
    await prisma.vote.deleteMany({ where: { eventId: id } });

    await prisma.event.delete({ where: { id } });

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete event" });
  }
};

export const addDateOption = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId } = req.params;
    const { proposedFrom, proposedTo, title } = req.body;

    if (!proposedFrom) {
      return res.status(400).json({ error: "Proposed start date is required" });
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can add date options" });
    }

    const dateOption = await prisma.dateOption.create({
      data: {
        proposedFrom: new Date(proposedFrom),
        proposedTo: proposedTo ? new Date(proposedTo) : null,
        title: title || null,
        eventId,
      },
    });

    res.status(201).json(dateOption);
  } catch (error) {
    res.status(500).json({ error: "Failed to add date option" });
  }
};

export const addAccommodation = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId } = req.params;
    const { hotelName, address, price, amenities } = req.body;

    if (!hotelName || !price) {
      return res.status(400).json({ error: "Hotel name and price are required" });
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can add accommodations" });
    }

    const accommodation = await prisma.accommodation.create({
      data: {
        hotelName,
        address: address || null,
        price: parseFloat(price),
        amenities: amenities || null,
        eventId,
      },
    });

    res.status(201).json(accommodation);
  } catch (error) {
    res.status(500).json({ error: "Failed to add accommodation" });
  }
};

export const addActivity = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId } = req.params;
    const { title, time, location } = req.body;

    if (!title || !time) {
      return res.status(400).json({ error: "Title and time are required" });
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can add activities" });
    }

    const activity = await prisma.activity.create({
      data: {
        title,
        time: new Date(time),
        location: location || null,
        eventId,
      },
    });

    res.status(201).json(activity);
  } catch (error) {
    res.status(500).json({ error: "Failed to add activity" });
  }
};

export const confirmEvent = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId } = req.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can confirm this event" });
    }

    const confirmedEvent = await prisma.event.update({
      where: { id: eventId },
      data: { status: "CONFIRMED" },
    });

    res.json(confirmedEvent);
  } catch (error) {
    res.status(500).json({ error: "Failed to confirm event" });
  }
};

export const deleteDateOption = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, optionId } = req.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can delete date options" });
    }

    await prisma.vote.deleteMany({
      where: { optionId },
    });

    await prisma.dateOption.delete({ where: { id: optionId } });

    res.json({ message: "Date option deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete date option" });
  }
};

export const deleteAccommodation = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, optionId } = req.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can delete accommodations" });
    }

    await prisma.vote.deleteMany({
      where: { optionId },
    });

    await prisma.accommodation.delete({ where: { id: optionId } });

    res.json({ message: "Accommodation deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete accommodation" });
  }
};

export const deleteActivity = async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { eventId, optionId } = req.params;
    const event = await prisma.event.findUnique({ where: { id: eventId } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    if (event.creatorId !== userId) {
      return res.status(403).json({ error: "Only the event organiser can delete activities" });
    }

    await prisma.vote.deleteMany({
      where: { optionId },
    });

    await prisma.activity.delete({ where: { id: optionId } });

    res.json({ message: "Activity deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete activity" });
  }
};
