import { z } from "zod";

// Zod speeds itself up with eval, which our Content-Security-Policy blocks.
z.config({ jitless: true });

// Rules used by both the browser and the server. The server always has the final say.

export const CITIES = [
  "Abbottabad", "Bahawalpur", "Dera Ghazi Khan", "Faisalabad", "Gilgit", "Gujranwala", "Gujrat",
  "Gwadar", "Hyderabad", "Islamabad", "Karachi", "Lahore", "Mardan", "Multan", "Muzaffarabad",
  "Peshawar", "Quetta", "Rahim Yar Khan", "Rawalpindi", "Sahiwal", "Sargodha", "Sialkot", "Sukkur",
] as const;

export const STATUSES = [
  "REQUESTED", "BOOKED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED",
] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  REQUESTED: "Pickup requested",
  BOOKED: "Booked",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const JOURNEY: Status[] = STATUSES.filter((s) => s !== "CANCELLED");

/** A parcel moves forward one or more stops, or is cancelled. Delivered and cancelled are final. */
export function canMove(from: Status, to: Status): boolean {
  if (from === "DELIVERED" || from === "CANCELLED") return false;
  return STATUSES.indexOf(to) > STATUSES.indexOf(from);
}

export const MAX_WEIGHT_KG = 50;

/** Price in whole rupees. */
export function quote(weightKg: number): number {
  return Math.max(299, Math.round(weightKg * 300 + 149));
}

const name = z.string().trim().min(2, "Enter at least 2 characters").max(60, "Keep it under 60 characters");
const phone = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\+92|0)3\d{9}$/, "Enter a mobile number like 0300 1234567"));
const city = z.enum(CITIES, { error: "Choose a city from the list" });

export const bookingSchema = z
  .object({
    senderName: name,
    senderPhone: phone,
    receiverName: name,
    receiverPhone: phone,
    fromCity: city,
    toCity: city,
    weightKg: z
      .number({ error: "Enter the weight in kilograms" })
      .min(0.1, "The lightest parcel is 0.1 kg")
      .max(MAX_WEIGHT_KG, `The heaviest parcel is ${MAX_WEIGHT_KG} kg`),
  })
  .strict();
export type Booking = z.infer<typeof bookingSchema>;

export const reviewSchema = z
  .object({
    name,
    rating: z.number().int().min(1, "Choose a rating").max(5),
    comment: z.string().trim().min(10, "Write at least 10 characters").max(500, "Keep it under 500 characters"),
  })
  .strict();

export const statusSchema = z
  .object({
    status: z.enum(STATUSES),
    location: z.enum(CITIES).optional(),
  })
  .strict();

export const loginSchema = z
  .object({ email: z.string().trim().toLowerCase().max(254), password: z.string().min(1).max(200) })
  .strict();

export interface TrackedParcel {
  trackingNo: string;
  status: Status;
  sender: string;
  receiver: string;
  fromCity: string;
  toCity: string;
  weightKg: number;
  createdAt: string;
  events: { status: Status; location: string | null; createdAt: string }[];
}

export interface AdminParcel extends Booking {
  id: string;
  trackingNo: string;
  status: Status;
  price: number;
  createdAt: string;
}

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}
