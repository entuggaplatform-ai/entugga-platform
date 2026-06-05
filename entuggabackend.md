# Entugga Safaris Backend Integration Analysis

This document outlines the detailed backend requirements for integrating Firebase Storage and Firestore across all screens of the Entugga Safaris platform.

## 1. Dashboard (`app/page.tsx`)
**Overview:** The command center for the application showing high-level stats, recent activities, and tasks.
**Firestore Requirements:**
- **Collection `stats` (or aggregated queries):** Fetch total itineraries, active bookings, tracking status, and revenue.
- **Collection `recent_activity`:** Store logs when an agent creates/updates an itinerary, books a reservation, or a safari starts.
- **Collection `tasks`:** Store an agent's daily tasks with fields `title`, `deadline`, and `status`.

## 2. Accommodation (`app/accommodation/page.tsx`)
**Overview:** Displays and manages lodge, camp, and hotel properties.
**Firestore Requirements:**
- **Collection `properties`:** Store lodge/camp details including:
  - `name`: string
  - `location`: string
  - `price`: number (per night)
  - `rating`: number
  - `reviews`: number
  - `imageRef`: string (reference to Firebase Storage)
  - `features`: array of strings (e.g., "WiFi", "Pool")
**Storage Requirements:**
- **`properties/{propertyId}/image.jpg`:** Store uploaded images for each accommodation property.

## 3. Itineraries (`app/itineraries/page.tsx`)
**Overview:** The drag-and-drop visual builder for creating day-by-day safari schedules.
**Firestore Requirements:**
- **Collection `itineraries`:** Store the generated itineraries.
  - `agentId`: string (User ID creating the itinerary)
  - `title`: string
  - `clientName`: string
  - `pax`: number
  - `days`: array of objects representing the schedule (day number, destination, activities, time)
  - `status`: string (e.g., "Draft", "Final", "Booked")
  - `createdDate`: timestamp
**Storage Requirements:**
- **`itineraries/{itineraryId}/export.pdf`:** Store generated PDF exports of finalized itineraries for quick retrieval or emailing to clients.

## 4. Reservations (`app/reservations/page.tsx`)
**Overview:** Manages guest bookings tied to completed itineraries.
**Firestore Requirements:**
- **Collection `reservations`:** 
  - `itineraryId`: string (Reference to `itineraries` collection)
  - `primaryGuestName`: string
  - `guests`: array of objects (names, ages, dietary requirements)
  - `startDate`: timestamp
  - `endDate`: timestamp
  - `status`: string (e.g., "Confirmed", "Pending", "Cancelled")
  - `paymentStatus`: string
  - `assignedGuide`: string

## 5. Costings (`app/costings/page.tsx`)
**Overview:** A dynamic calculator for the financial breakdown of a safari.
**Firestore Requirements:**
- **Collection `costings`:** 
  - `itineraryId`: string
  - `totalPax`: number
  - `markupPercentage`: number
  - `items`: array of line items (e.g., "Park Fees", "Transport", "Accommodation") with `cost`, `paxMultiplier`, and `dayMultiplier`.
  - `totalCost`, `totalRevenue`, `profit`: calculated fields stored for reporting.

## 6. Evaluations (`app/evaluations/page.tsx`)
**Overview:** Tracks post-safari feedback from guests regarding guides and lodges.
**Firestore Requirements:**
- **Collection `evaluations`:**
  - `reservationId` / `tripId`: string
  - `agentId`: string
  - `guideName`: string
  - `pax`: number
  - `guideRating`: number (1-5)
  - `accommodationRatings`: array of `{ lodgeId, rating }` 
  - `feedbackText`: string
  - `status`: string ("NEW", "REVIEWED")

## 7. Tracking (`app/tracking/page.tsx`)
**Overview:** Live GPS-style monitor for ongoing safaris.
**Firestore Requirements:**
- **Collection `tracked_trips`:** (Can also be a sub-collection of `reservations` or read directly from active `reservations`).
  - `reservationId`: string
  - `currentStatus`: string ("On Schedule", "Delayed")
  - `currentLocation`: geopoint or string label
  - `lastUpdated`: timestamp
