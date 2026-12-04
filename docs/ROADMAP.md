# Roadmap
V2: NDCP, Academy recovery, ES/EN, module polish, security and admin user management, regression and release. Future: independent Rate Lab improvements, DJI Transition Lab, Engineering Lab expansion, Knowledge CMS, Academy and diagnostics. Preserve detailed future specifications as they are approved.

## Future pilot administration and historical recovery

These features are planned for separate review and implementation.

- Temporarily suspend pilots and manage account blocking and reactivation.
- Support safe user deletion and protect the founding administrator from unauthorized suspension, blocking, removal and loss of the last administrative account.
- Allow historical pilots to request recovery from the app. Require administrative approval before sending a single-use recovery code that expires after seven days.
- Preserve historical progress, rankings and profile associations through an approved recovery.
- Audit administrative actions, approvals and account changes without recording recovery codes or credentials.

Preserve existing RLS, Auth and server-side authorization controls. Review session revocation, safe handling of account dependencies, code expiry and single use, and explicit audit and retention rules before implementation. Verify negative authorization and founder protection in an approved test environment before release.

## V3 proposals

These priorities are provisional and subject to user feedback and field testing. Each proposal requires separate implementation approval.

### V3 observations

- **Room exit and membership.** During a V2 functional test, the interface returned to individual mode after a reported room exit, while a read-only review still found membership and board entries in two rooms. One room was closed. Reproduce the exit against the intended room and verify the final membership and board state. The cause and expected closed-room behavior remain to be established. Review is deferred to a separately authorized V3 milestone.

### P1

- **Nebula Offline & Sync Engine** adds a PWA, Service Worker, IndexedDB, activity persistence, a synchronization queue, retries, duplicate prevention, per-user isolation and server-side XP validation.
- **Nebula Feedback Hub** collects bug reports and suggestions, with voting and progress tracking.
- **Nebula Hangar** tracks drones, components, configurations, firmware and maintenance, with integration into existing tools.
- **Nebula Flight Readiness** adds customizable checklists and integrates pre-flight tools.

### P2

- **Nebula Transition Lab** helps pilots move between DJI, traditional FPV and simulators while preserving muscle memory. Rate Lab remains independent.
- **Nebula Flight Log** records sessions, flights, batteries, exercises and incidents, with offline support.
- **Nebula Battery Passport** tracks battery history, cycles, measurements, internal resistance and QR identification.
- **Nebula Flight Sessions** supports group sessions, turns, timers, VTX coordination and statistics.
- **Engineering Lab V2** expands propulsion, energy, camera and RF tools.
- **Nebula Knowledge Hub** combines the technical library, components, diagnostics and maintenance with a unified administration CMS.
- **Rate Lab Evolution** adds profiles, import, export and community configurations.

### P3

- **Nebula Blackbox Lab** provides educational analysis of flight logs, vibration, setpoint tracking and PID behavior.
