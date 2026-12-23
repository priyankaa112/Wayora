# 🌍 Wayora - Smart AI Travel Planner & Budget Optimizer

Wayora is a full-stack, responsive travel planning and itinerary generation platform built with **Next.js**, **TypeScript**, **PostgreSQL**, **Prisma ORM**, a **Hybrid AI and Rule-Based Recommendation Engine**, and a **Persistent AI Copilot**.

Wayora integrates official travel APIs for flights, real-time flight tracking, accommodations, attractions, weather, and transit. When API credentials are missing or unconfigured, Wayora utilizes deterministic, typed fallback datasets clearly marked with **`[🟡 DEMO DATA]`** labels, guaranteeing **zero fabricated prices or hallucinated seat availability**.

---

## 🌟 Key Features

1. **Multi-Step Trip Creation Wizard (`/plan`)**:
   - **Step 1: Destinations & Dates**: Departure origin, destination city, travel dates with automatic duration calculation.
   - **Step 2: Travelers & Group Composition**: Solo, Couple/Romance, Family with children, or Group of Friends.
   - **Step 3: Budget & Currency Allocation**: Custom total budget amount, multi-currency support (USD, EUR, GBP, INR, JPY, CAD, AUD), and travel tiers (Backpacker / Moderate / Luxury).
   - **Step 4: Interests & Travel Pacing**: Multi-select interests (Culture, Food, Nature, Adventure, Wellness, Nightlife, Shopping) and travel pace (Relaxed: 2 sights/day, Balanced: 3-4 sights/day, Packed: 5+ sights/day).
   - **Step 5: Preferences & Constraints**: Lodging type (Hotel, Boutique, Resort, Hostel, Apartment), transit preference, dietary notes, and mobility/accessibility flags.
   - **Step 6: Review & Instant Generation**: Summary preview and one-click hybrid synthesis.

2. **Day-by-Day Itinerary Management (`/trip/[id]`)**:
   - Structured day-by-day timeline with **Morning**, **Afternoon**, and **Evening** time slots.
   - Realistic duration and estimated cost per stop.
   - Walking and transit duration estimates calculated between consecutive stops.
   - Interactive activity cards: swap for alternative spots, remove, mark visited, or add custom activities.

3. **Algorithmic Budget Optimizer**:
   - Real-time percentage breakdowns across **Flights & Transit**, **Stays & Lodging**, **Dining & Food**, **Activities & Tickets**, and **Safety Buffer Reserves**.
   - One-click smart reallocation presets:
     - ⚖️ *Balanced Allocation*
     - ✨ *Luxury Stays + Saver Flights*
     - 🎟️ *Max Sightseeing & Tours*
     - 🍣 *Foodie Gourmet Focus*
     - 💰 *Maximum Savings Reserve*
   - Interactive adjustment sliders and real-time over-budget warnings.

4. **Interactive Leaflet Route Maps**:
   - Client-side interactive OpenStreetMap (OSM) vector tile rendering.
   - Numbered, color-coded markers for each stop (Morning: Cyan, Afternoon: Amber, Evening: Purple, Hotel: Indigo).
   - Dynamic polyline routing connecting the sequential stops of each day.
   - Filter by day to view individual day routes.

5. **Persistent AI Copilot Chatbot**:
   - Floating persistent assistant available across the trip workspace.
   - Natural language refinement commands:
     - *"Make Day 2 more relaxed"* (replaces fast-paced stops with a leisurely tea lounge/garden pause).
     - *"Suggest indoor backup for rain on Day 1"* (swaps outdoor sights for covered galleries/museums).
     - *"Add an authentic dinner on Day 3"* (adds a regional chef's bistro to the evening slot).
     - *"Make this trip more kid-friendly"* (inserts hands-on discovery exhibits and parks).
     - *"Optimize budget to save $200"* (reallocates flights and transit).
   - Real-time mutations update the trip dashboard immediately and persist conversation history to the database.

6. **Live vs. Demo Data Transparency Guarantee**:
   - Every flight offer, hotel recommendation, and activity displays a visual badge:
     - `[🟢 LIVE: Amadeus API]` / `[🟢 LIVE: AviationStack]`
     - `[🟡 DEMO: Wayora Simulator]`
   - Hover popovers explain the data source and configuration state.
   - Built-in API Transparency Modal (`/api/providers/status`) displays live status across all 6 provider integrations.

7. **Flight Status Radar Tracker (`/flight-tracker`)**:
   - Real-time radar lookup by flight number.
   - Departure and arrival airport codes, terminals, gates, scheduled/estimated times, baggage carousel.
   - Live telemetry: latitude, longitude, altitude, ground speed, and heading.

8. **Saved Trips Dashboard (`/trips`)**:
   - Manage, reopen, clone, or delete saved itineraries.
   - Search by destination or title.
   - One-click JSON import and export.
   - Print-friendly PDF export format.

---

## 🛠️ Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (Strict typing)
- **Styling**: Vanilla CSS Design System with CSS variables, Glassmorphism, Google Fonts (`Outfit` & `Plus Jakarta Sans`)
- **Database ORM**: Prisma 5.22
- **Supported Databases**:
  - **PostgreSQL** (`prisma/schema.postgres.prisma` for production deployment on Supabase, Neon, AWS RDS, Railway, Docker)
  - **SQLite** (`prisma/schema.prisma` for zero-configuration, instant out-of-the-box local development)
- **Maps**: Leaflet 1.9 & OpenStreetMap
- **Icons**: Lucide React
- **Test Suite**: Node.js Native Test Runner with TypeScript execution via `tsx`

---

## 📋 Environment Configuration (`.env`)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Description | Default / Mode |
|---|---|---|
| `DATABASE_URL` | SQLite or PostgreSQL connection string | `file:./dev.db` (Local SQLite) |
| `GEMINI_API_KEY` | Google Gemini API key for AI reasoning | Empty (falls back to Rule Engine) |
| `OPENAI_API_KEY` | Optional OpenAI API key | Empty |
| `AMADEUS_CLIENT_ID` | Amadeus API key for live flights & hotels | Empty (falls back to labeled demo data) |
| `AMADEUS_CLIENT_SECRET` | Amadeus API secret | Empty |
| `AVIATIONSTACK_API_KEY` | AviationStack key for live flight radar | Empty (falls back to labeled demo radar) |
| `GOOGLE_PLACES_API_KEY` | Google Places API key for attractions | Empty (falls back to curated knowledge) |
| `GOOGLE_MAPS_API_KEY` | Google Maps Platform API key for real-time maps, places, geocoding & directions | Empty (Leaflet/OpenStreetMap used by default) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Client-side Google Maps JavaScript API key (exposed to browser for map tiles) | Empty (Leaflet/OpenStreetMap used by default) |
| `OPENWEATHER_API_KEY` | OpenWeatherMap key for 7-day weather | Empty (falls back to seasonal averages) |
| `MAPBOX_ACCESS_TOKEN` | Optional Mapbox token | Empty (OpenStreetMap tiles used by default) |

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Initialize Database Schema
Wayora comes pre-configured with SQLite for zero-setup local execution:
```bash
npx prisma generate
npx prisma db push
```

#### For PostgreSQL in Production:
Update `DATABASE_URL` in `.env` to your PostgreSQL connection string:
```bash
DATABASE_URL="postgresql://user:password@localhost:5432/wayora?schema=public"
```
And point Prisma to the PostgreSQL schema:
```bash
npx prisma db push --schema=prisma/schema.postgres.prisma
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run the Test Suite
Wayora includes 13 unit and integration tests covering the rule-based engine, budget optimization, geographic clustering, provider adapters, and chat intent parsing:
```bash
npm test
```

### 5. Build for Production
```bash
npm run build
npm start
```

---

## 🧪 Verified Test Suite

```
✔ Flight Adapter Fallback and Labeling
✔ Flight Radar Tracker Simulation
✔ Hotel Adapter Tier Matching
✔ Weather Adapter Forecast Fallback
✔ Chat Engine Intent: Relaxed Pace Refinement
✔ Chat Engine Intent: Kid-Friendly Adjustment
✔ Chat Engine Intent: Rain & Indoor Backup
✔ Chat Engine Intent: Budget Reduction Strategy
✔ Distance and Transit Heuristics (Haversine formula)
✔ Rule-based Initial Budget Allocation
✔ Budget Optimizer Presets
✔ Pacing Rules (Relaxed, Balanced, Packed)
✔ Geographic Clustering and Sequencing
```

---

## 🗺️ Google Maps Integration

Wayora defaults to Leaflet + OpenStreetMap for interactive itinerary maps. To enable **real-time Google Maps data** (live tiles, traffic-aware routes, Places search, geocoding), configure the Google Maps Platform keys:

1. Get API keys from [Google Cloud Console](https://console.cloud.google.com/):
   - **Maps JavaScript API** (for map tiles on the client)
   - **Places API** (for real-time points of interest)
   - **Directions API** (for traffic-aware driving routes)
   - **Geocoding API** (for address ↔ coordinates)

2. Add to `.env`:
   ```
   GOOGLE_MAPS_API_KEY=your-server-side-key
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-client-side-key
   ```

3. In the trip detail page (**Section C: Map & Routes**), toggle between **OSM** (Leaflet/OpenStreetMap) and **Google Maps**. Google Maps mode shows:
   - Real-time traffic-aware route durations between stops
   - Live Google Maps tiles and markers
   - Traffic-adjusted transit times (standard vs. in-traffic)
   - Place data from Google Places API (when `GOOGLE_PLACES_API_KEY` is also set)

All Google Maps API calls are proxied through Next.js server routes (`/api/google-maps/directions`) so server-side keys never leak to the client bundle.

---

## 🔒 Security & Architecture Principles

- **Zero Client-Side Secret Leaks**: All third-party API credentials (`GEMINI_API_KEY`, `AMADEUS_CLIENT_SECRET`, `AVIATIONSTACK_API_KEY`) remain strictly on the server within Next.js API route handlers.
- **Resilient Persistence**: The database repository automatically syncs with Prisma and maintains a local cache backup to prevent data loss or server errors.
- **Truthful Availability Guarantee**: Wayora never fabricates live pricing or availability. Demo data is explicitly tagged, and live data requires authentic provider credentials.
#   W a y o r a  
 