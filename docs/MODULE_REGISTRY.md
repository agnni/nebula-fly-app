# Module registry
Geovanni Lima confirmed final functional approval of the full Nebula Fly V2.0 application in LOCAL on 2026-12-03, including the final Academy and Spots visual improvements. Module evidence below is scoped to the recorded tests. See RC1_DEV_INVENTORY.md for the DEV validation matrix.

Production closeout for `v2.0.0` on 2026-12-04 verified Academy and service health independently. The owner approved Production sign-in, the historical P001 profile, XP, rank, progress, Admin V2 and Realtime room communication between authorized clients. See [TEST_REPORT.md](TEST_REPORT.md#v2-production-closeout--2026-12-04).

After the official domain transition, the owner confirmed the eight Production Auth checks on `nebulafly.app` and functional Realtime between the two origins. Independent Academy reads and Realtime transport passed from both origins. See [domain transition evidence](TEST_REPORT.md#official-domain-transition--2026-12-04) for the scope of these checks.

| Module | Evidence | Status |
|---|---|---|
| Academy Admin | `AcademyAdmin.tsx` | LOCAL CRUD and role checks passed in phase 1.5. The open sector restored after server verification in phase 05, including at 390 px. |
| Academy catalog | `academy.ts` | All 18 original LOCAL resources remain published. Ten configurator covers and eight simulator covers loaded in Chrome. A saved HTTPS cover takes priority over the bundled illustration. |
| Workshop | `WorkshopHub.tsx / WorkshopKnowledge.tsx` | LOCAL navigation verified and recovered UI visually approved by the owner. |
| Engineering | `EngineeringLab.tsx` | Propulsion recalculation passed with the app loaded and the browser offline. |
| Rate Lab | `RateLab.tsx` | V1.2 curve and table passed with the app loaded and the browser offline. |
| Battery | `BatteryCalculator.tsx` | 6S average and series/parallel tab passed with the app loaded and the browser offline. |
| Field Tools | `FieldTools.tsx` | Local stopwatch controls passed in Chrome. Two synthetic pilots verified room updates in LOCAL and DEV after Postgres Changes reported readiness. The LOCAL interface reconciles the room snapshot when the stream becomes active. |
| Mission Planner | `MissionPlanner.tsx` | Offline route points persisted across reload after reconnection. Weather lookup requires network access. |
| Solar Planner | `SolarPlanner.tsx` | Solar position computed offline with the map already loaded. Automatic time zone and terrain queries require network access. |
| Map | `SpotMap.tsx` | Owner confirmed the elevation profile and Fresnel with exactly two points. Contextual ES/EN help distinguishes RF link and route modes. |
| VTX | `VtxCoordinator.tsx` | A local channel reservation worked with the app loaded and the browser offline. |
| Weather | `WeatherPreFlight.tsx / api/weather/route.ts` | Owner approved the live forecast interface. LOCAL passed forecast, geocoding and Kp checks in the preceding phase. |
| Regulations | `page.tsx / lib/i18n.ts / supabase/seeds/regulations_original.sql` | Eight original LOCAL entries restored and verified in Chrome, including both links in ES and EN at 1440 and 390 px. |
| Language | `LanguageProvider.tsx / LanguageSelector.tsx` | ES/EN navigation at 1440 and 390 px, reload persistence, and Academy Admin editor verified. See I18N.md for test scope. |
| Pilot accounts | `PilotAccountAdmin.tsx / supabase/migrations` | Owner approved ES/EN management. The verified test founder is enrolled in LOCAL. Rollback-only checks passed for lifecycle, Auth identity protection, recovery and exercise validation. |
