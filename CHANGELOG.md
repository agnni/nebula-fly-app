# Changelog

## Nebula Fly V2 · Analítica opcional en producción

- Añadida analítica básica de GA4 para el dominio oficial con consentimiento explícito ES/EN y retirada desde el aviso de privacidad. Registra visitas y aperturas de módulos públicos con una carga fija y sin datos de cuentas ni ubicaciones precisas.
- El envío de servidor por Measurement Protocol deniega el uso publicitario. Se promovió `ad73b5f` en Vercel después de verificar la regla del Firewall. `7318262` sigue disponible para reversión y conserva su etiqueta `v2.0.0`.
- GA4 registra vistas y aperturas de módulos. Esta integración aún omite los metadatos de sesión e interacción necesarios para contabilizar usuarios activos de forma fiable.

## Nebula Fly v2.0.0 · 2026-12-04

- Publicada en producción la compilación firmada de `7318262` en el dominio existente. La etiqueta estable firmada `v2.0.0` está publicada en GitHub y apunta a esa compilación. Se conservaron los perfiles históricos y el progreso.
- Verificados Academia, la cuenta fundadora P001, XP, rangos, progreso, Admin V2 y la comunicación Realtime entre clientes autorizados. Las comprobaciones públicas de Auth y Storage respondieron correctamente.
- Las escrituras se abrieron a las 14:23:16, hora de Ciudad de México. Se retiraron las guardas temporales y se liberaron los bloqueos de la ventana.
- `nebulafly.app` quedó activo como dominio oficial de producción. El propietario confirmó el acceso en PC y móvil, las ocho pruebas de autenticación y la prueba funcional de Realtime entre ambos dominios. El alias anterior de Vercel sigue operativo como respaldo directo.
- Se conservó el piloto dedicado a pruebas funcionales en producción con su rol convencional. La observación sobre la salida de salas quedó registrada para V3.

## Consolidación final LOCAL posterior a RC1 · 2026-12-03

- Geovanni Lima aprobó funcionalmente toda la aplicación en LOCAL, incluidas las portadas de Academia, Spots, el perfil topográfico, la zona de Fresnel y la ayuda visual.
- Validación local final aprobada. ESLint registra cero errores y cero advertencias. Realtime entrega correctamente después de la señal de disponibilidad de Postgres Changes.
- El siguiente checkpoint firmado queda preparado para revisión. El tag `v2.0.0-rc.1` se conserva y la publicación en DEV espera la separación autorizada de variables de Vercel.

## Pulido visual posterior al checkpoint RC1 · LOCAL

- Completadas las diez portadas de configuradores mediante nueve ilustraciones originales y la portada personalizada existente de Betaflight. Admin V2 mantiene la edición por URL HTTPS.
- Añadida una ayuda desplegable bilingüe de Spots para distinguir el enlace RF de dos puntos de la medición de rutas con más puntos.
- El autor aprobó el perfil topográfico y RF & Flight Intelligence existentes, incluida la zona de Fresnel con dos puntos. Los nuevos elementos visuales quedan disponibles para su revisión LOCAL.

## Nebula Fly V2.0 RC1 · 2026-12-03

- Geovanni Lima completed and approved visual and functional review in LOCAL.
- Global Admin V2 navigation restores the selected sector after authorization. Pilot management, historical recovery, founder protection and future IRL rank recalculation are recorded as ordered RC1 migrations.
- The 18 original Academy resources were verified in LOCAL. The three approved simulator covers and the FPV Logic destination were corrected in LOCAL.
- The eight original public regulation entries were restored in LOCAL and independently verified. The separate public seed replays without overwriting existing rows.
- The ES/EN interface, live weather, loaded-session offline behavior and tools were verified during consolidation. V3 proposals remain in the roadmap.
- DEV validation and deployment configuration review await authorization. ESLint still reports 33 errors and 20 warnings.

## Earlier checkpoint

- `checkpoint-v2-20261203` (`ae01fad`) includes the original V2 foundation.
- NDCP v1.0 and MIT attribution were established before RC1 consolidation.
