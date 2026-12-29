import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";
import {
  bookingSchema, canMove, loginSchema, quote, reviewSchema, statusSchema, type TrackedParcel,
} from "../shared/shipping";
import { db } from "./db";
import { currentAdmin, newTrackingNo, requireAdmin, sameOriginWrites, signIn, signOut } from "./security";

const MINUTE = 60_000;

const limiter = (limit: number, windowMs: number, error: string, skipSuccessfulRequests = false) =>
  rateLimit({ limit, windowMs, skipSuccessfulRequests, standardHeaders: "draft-7", legacyHeaders: false, message: { error } });

/** "Fatima Ahmed" becomes "Fatima A." so a tracking link never exposes a full name. */
export function maskName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${[...last][0]}.` : first;
}

export function createApp() {
  const app = express();
  // Behind a proxy, set TRUST_PROXY to the number of proxies so rate limits see the real client address.
  app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 0));
  app.use(
    helmet({
      // Vite's dev server needs inline scripts; the built site does not.
      contentSecurityPolicy:
        process.env.NODE_ENV !== "development"
          ? {
              useDefaults: false,
              directives: {
                defaultSrc: ["'self'"],
                imgSrc: ["'self'", "data:"],
                styleSrc: ["'self'"],
                styleSrcAttr: ["'unsafe-inline'"],
                objectSrc: ["'none'"],
                baseUri: ["'none'"],
                formAction: ["'self'"],
                frameAncestors: ["'none'"],
              },
            }
          : false,
    }),
  );

  const api = express.Router();
  app.use("/api", api);
  api.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  api.use(sameOriginWrites);
  api.use(express.json({ limit: "10kb" }));

  // ---- Public ----

  api.post("/shipments", limiter(20, 60 * MINUTE, "Too many bookings. Try again in an hour."), async (req, res) => {
    const booking = bookingSchema.parse(req.body);
    const price = quote(booking.weightKg);
    const { trackingNo } = await db.shipment.create({
      data: { ...booking, price, trackingNo: newTrackingNo(), events: { create: { status: "REQUESTED", location: booking.fromCity } } },
    });
    res.status(201).json({ trackingNo, price });
  });

  api.get("/track/:trackingNo", limiter(60, 5 * MINUTE, "Too many searches. Try again in a few minutes."), async (req, res) => {
    const parcel = await db.shipment.findUnique({
      where: { trackingNo: String(req.params.trackingNo).trim().toUpperCase() },
      include: { events: { orderBy: { createdAt: "asc" }, select: { status: true, location: true, createdAt: true } } },
    });
    if (!parcel) {
      res.status(404).json({ error: "No parcel has that tracking number. Check it against your booking slip." });
      return;
    }
    const tracked: TrackedParcel = {
      trackingNo: parcel.trackingNo,
      status: parcel.status,
      sender: maskName(parcel.senderName),
      receiver: maskName(parcel.receiverName),
      fromCity: parcel.fromCity,
      toCity: parcel.toCity,
      weightKg: parcel.weightKg,
      createdAt: parcel.createdAt.toISOString(),
      events: parcel.events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
    };
    res.json(tracked);
  });

  api.get("/reviews", async (_req, res) => {
    res.json(await db.review.findMany({ where: { approved: true }, orderBy: { createdAt: "desc" }, take: 50 }));
  });

  api.post("/reviews", limiter(5, 60 * MINUTE, "Too many reviews. Try again in an hour."), async (req, res) => {
    await db.review.create({ data: reviewSchema.parse(req.body) });
    res.status(201).json({ ok: true });
  });

  // ---- Session ----

  api.get("/session", async (req, res) => {
    res.json({ admin: await currentAdmin(req) });
  });

  api.post("/session", limiter(5, 15 * MINUTE, "Too many attempts. Try again in 15 minutes.", true), async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    if (await signIn(email, password, res)) res.json({ admin: { email } });
    else res.status(401).json({ error: "That email and password do not match." });
  });

  api.delete("/session", async (req, res) => {
    await signOut(req, res);
    res.json({ ok: true });
  });

  // ---- Admin: every route below needs a session ----

  const admin = express.Router();
  api.use("/admin", requireAdmin, admin);

  // shortcut: newest 500 parcels, no paging; add a cursor when the desk handles more than that
  admin.get("/shipments", async (_req, res) => {
    res.json(await db.shipment.findMany({ orderBy: { createdAt: "desc" }, take: 500, omit: { updatedAt: true } }));
  });

  admin.patch("/shipments/:id", async (req, res) => {
    const { status, location } = statusSchema.parse(req.body);
    const parcel = await db.shipment.findUnique({ where: { id: req.params.id } });
    if (!parcel) {
      res.status(404).json({ error: "That parcel no longer exists." });
      return;
    }
    // Matching on the old status stops two people from moving the same parcel at once.
    const moved =
      canMove(parcel.status, status) &&
      (await db.$transaction(async (tx) => {
        const { count } = await tx.shipment.updateMany({ where: { id: parcel.id, status: parcel.status }, data: { status } });
        if (count) await tx.shipmentEvent.create({ data: { shipmentId: parcel.id, status, location } });
        return count === 1;
      }));
    if (moved) res.json({ ok: true });
    else res.status(409).json({ error: "The parcel cannot move to that status. Refresh to see its latest one." });
  });

  admin.delete("/shipments/:id", async (req, res) => {
    await db.shipment.deleteMany({ where: { id: req.params.id } });
    res.json({ ok: true });
  });

  admin.get("/reviews", async (_req, res) => {
    res.json(await db.review.findMany({ orderBy: [{ approved: "asc" }, { createdAt: "desc" }], take: 500 }));
  });

  admin.post("/reviews/:id/approve", async (req, res) => {
    const { count } = await db.review.updateMany({ where: { id: req.params.id }, data: { approved: true } });
    if (count) res.json({ ok: true });
    else res.status(404).json({ error: "That review no longer exists." });
  });

  admin.delete("/reviews/:id", async (req, res) => {
    await db.review.deleteMany({ where: { id: req.params.id } });
    res.json({ ok: true });
  });

  api.use((_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof z.ZodError) {
      const fields = Object.fromEntries(err.issues.map((i) => [i.path.join("."), i.message]));
      res.status(400).json({ error: "Check the highlighted fields.", fields });
      return;
    }
    // Body parser errors carry a 4xx status. Anything else is ours: log it, and tell the client nothing.
    const status = err?.status >= 400 && err?.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? "Something broke on our side. Try again." : "That request could not be read." });
  };
  api.use(onError);

  return app;
}
