# RC1 · Inventario para validar DEV

Referencia de desarrollo `develop` desde `8fee854`, con cambios locales pendientes de revisión y publicación. Ejecutar esta secuencia únicamente en DEV o un proyecto desechable expresamente autorizado. La fase 06 se ejecutó solo en LOCAL.

Para un DEV vacío, el orden reproducible actualizado está en DEV_BOOTSTRAP.md. El baseline de aplicación se instala antes de las dos migraciones firmadas. La inicialización de DEV remoto requiere autorización separada.

Estado de ejecución: baseline, migraciones y catálogos instalados en el DEV autorizado. SQL, Auth, REST, Storage y Realtime aprobaron las comprobaciones descritas en TEST_REPORT.md. El cambio de interfaz para esperar la confirmación de Realtime está en LOCAL. La migración defensiva independiente y la validación en Preview requieren autorización. No repetir el bootstrap sobre este DEV.

| Orden | Artefacto o dependencia | Condición de uso |
|---|---|---|
| 1 | Esquema base Nebula y plataforma Supabase | Verificar el destino y el respaldo privado. Usar el esquema base aprobado, Auth administrado por Supabase, PostgreSQL compatible con 17 y PostgREST. La secuencia es incremental y presupone el esquema base. |
| 2 | `supabase/bootstrap/rc1_regulations_prerequisite.sql` | Aplicar si faltan Normatividad o sugerencias en un esquema Nebula existente. Conserva tablas y datos presentes. |
| 3 | `supabase/bootstrap/rc1_preflight.sql` | En modo de solo lectura, confirmar tablas de pilotos, Academia, retos, rangos, entregas, Comunidad, Spots, salas, Normatividad y sugerencias. Revisar funciones de autorización, protección, XP y recuperación. Resolver colisiones con un hook previo de PostgREST o códigos históricos activos. |
| 4 | `supabase/migrations/20261204003923_rc1_pilot_access_and_recovery.sql` | Primera migración. Sesiones, protección de atributos, administración de cuentas, recuperación y auditoría. |
| 5 | `supabase/migrations/20261204011255_rc1_founder_auth_protection.sql` | Segunda migración. Requiere la primera. Protege al fundador en Auth y resuelve el rango IRL con los umbrales existentes. Ambas versiones constan en LOCAL. |
| 6 | `supabase/seeds/regulations_original.sql` | Aplicar explícitamente tras verificar el esquema. Esperar ocho fichas originales y cero inserciones al repetir. Una diferencia en una fila existente exige revisar el conflicto con el autor. |
| 7 | `docs/FOUNDER_ENROLLMENT.md` | Enrolar por separado una identidad de ensayo verificada si la prueba lo requiere. Ningún usuario de LOCAL forma parte del seed ni de las migraciones. |
| 8 | `docs/sql/academy_media_rc1_candidate.sql` | Las tres correcciones de medios están verificadas en LOCAL. Su aplicación en DEV requiere autorización y cotejo del destino. |
| 9 | `supabase/tests/rc1_pilot_access.sql` y revisión en Chrome | Usar cuentas sintéticas desechables y transacciones revertidas. Verificar Auth, recuperación, XP, rangos y protección del fundador. |

## Dependencias y aceptación

- Usar el lockfile del proyecto y Next.js 16.4.6. Configurar la URL y clave pública del Supabase del ensayo. Mantener las credenciales administrativas fuera del cliente y de archivos versionados.
- Comprobar el catálogo base de Academia, los retos Freestyle, las funciones de salas compartidas y de Comunidad, incluido `toggle_post_like`. Revisar permisos y RLS de los flujos existentes. Mantener los servicios de medios y clima con la configuración aprobada del entorno.
- Verificar ocho fichas de Normatividad en ES y EN, 18 recursos de Academia y 60 retos por modalidad. Probar recuperación de navegación Admin V2, sesión revocada y herramientas representativas. Comparar conteos y huellas de los datos ya presentes antes y después.
- Ejecutar TypeScript, build, ESLint y `git diff --check`. Consolidación 06 registró 33 errores y 20 advertencias de ESLint. Confirmar el SHA desplegado en DEV para que los resultados sean comparables.
- Conciliar el historial solo para migraciones verificadas. Mantener la revisión jurídica separada y seguir el plan de reversión incremental de DEPLOYMENT.md. Conservar los datos de cada entorno y evitar un reset sobre bases activas.
