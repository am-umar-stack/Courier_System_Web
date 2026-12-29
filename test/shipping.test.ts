import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingSchema, canMove, quote } from "../shared/shipping";

const booking = {
  senderName: "Ayesha Khan", senderPhone: "0300 1234567",
  receiverName: "Bilal Raza", receiverPhone: "+92 333-7654321",
  fromCity: "Karachi", toCity: "Lahore", weightKg: 2,
};

test("quote charges by weight with a minimum", () => {
  assert.equal(quote(0.1), 299);
  assert.equal(quote(2), 749);
});

test("parcels only move forward, and final statuses stay final", () => {
  assert.ok(canMove("REQUESTED", "BOOKED"));
  assert.ok(canMove("IN_TRANSIT", "CANCELLED"));
  assert.ok(!canMove("IN_TRANSIT", "BOOKED"));
  assert.ok(!canMove("BOOKED", "BOOKED"));
  assert.ok(!canMove("DELIVERED", "CANCELLED"));
  assert.ok(!canMove("CANCELLED", "DELIVERED"));
});

test("booking accepts common phone formats and stores one", () => {
  assert.equal(bookingSchema.parse(booking).senderPhone, "03001234567");
  assert.equal(bookingSchema.parse(booking).receiverPhone, "+923337654321");
});

test("booking rejects bad input and unknown fields", () => {
  for (const bad of [{ senderPhone: "12345" }, { toCity: "Atlantis" }, { weightKg: 0 }, { weightKg: 51 }, { weightKg: NaN }, { price: 1 }]) {
    assert.equal(bookingSchema.safeParse({ ...booking, ...bad }).success, false, JSON.stringify(bad));
  }
});
