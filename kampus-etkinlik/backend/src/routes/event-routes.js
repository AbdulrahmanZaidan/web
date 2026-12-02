import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getUpcomingEvents,
  updateEvent,
} from "../controllers/event-controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.get("/", getEvents);
// Sabit adres /:id'den önce: yoksa "upcoming" bir id sanılır ve 404 döner.
router.get("/upcoming", getUpcomingEvents);
router.get("/:id", getEventById);
// Okuma serbest; yazma token ister (önce requireAuth, sonra controller).
router.post("/", requireAuth, createEvent);
router.patch("/:id", requireAuth, updateEvent);
router.delete("/:id", requireAuth, deleteEvent);

export default router;
