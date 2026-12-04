# Module registry
Geovanni Lima approved the consolidated Nebula Fly V2.0 RC1 in LOCAL on 2026-12-03. Module evidence below is scoped to the recorded LOCAL tests. See RC1_DEV_INVENTORY.md for the DEV validation matrix.

| Module | Evidence | Status |
|---|---|---|
| Academy Admin | `AcademyAdmin.tsx` | LOCAL CRUD and role checks passed in phase 1.5. The open sector restored after server verification in phase 05, including at 390 px. |
| Academy catalog | `academy.ts` | All 18 original LOCAL resources remain published. The three approved covers and FPV Logic destination were updated and verified in LOCAL against the backup. |
| Workshop | `WorkshopHub.tsx / WorkshopKnowledge.tsx` | LOCAL navigation verified and recovered UI visually approved by the owner. |
| Engineering | `EngineeringLab.tsx` | Propulsion recalculation passed with the app loaded and the browser offline. |
| Rate Lab | `RateLab.tsx` | V1.2 curve and table passed with the app loaded and the browser offline. |
| Battery | `BatteryCalculator.tsx` | 6S average and series/parallel tab passed with the app loaded and the browser offline. |
| Field Tools | `FieldTools.tsx` | Local stopwatch controls worked with the app loaded and the browser offline. Shared synchronization requires a connection. |
| Mission Planner | `MissionPlanner.tsx` | Offline route points persisted across reload after reconnection. Weather lookup requires network access. |
| Solar Planner | `SolarPlanner.tsx` | Solar position computed offline with the map already loaded. Automatic time zone and terrain queries require network access. |
| Map | `SpotMap.tsx` | Verify |
| VTX | `VtxCoordinator.tsx` | A local channel reservation worked with the app loaded and the browser offline. |
| Weather | `WeatherPreFlight.tsx / api/weather/route.ts` | Owner approved the live forecast interface. LOCAL passed forecast, geocoding and Kp checks in the preceding phase. |
| Regulations | `page.tsx / lib/i18n.ts / supabase/seeds/regulations_original.sql` | Eight original LOCAL entries restored and verified in Chrome, including both links in ES and EN at 1440 and 390 px. |
| Language | `LanguageProvider.tsx / LanguageSelector.tsx` | ES/EN navigation at 1440 and 390 px, reload persistence, and Academy Admin editor verified. See I18N.md for test scope. |
| Pilot accounts | `PilotAccountAdmin.tsx / supabase/migrations` | Owner approved ES/EN management. The verified test founder is enrolled in LOCAL. Rollback-only checks passed for lifecycle, Auth identity protection, recovery and exercise validation. |
