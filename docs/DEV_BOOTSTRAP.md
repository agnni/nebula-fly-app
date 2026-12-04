# Nebula Fly V2.0 RC1 · Inicialización de DEV

Paquete para un Supabase vacío, con autorización independiente para ejecutar en DEV remoto. La aplicación aprobada se identifica por `v2.0.0-rc.1` y el commit `dbed0637be83837f3a85b6c273cde3d3e045862f`. Los archivos nuevos de esta preparación acompañan ese checkpoint sin cambiarlo.

## Orden

| Paso | Artefacto | Verificación |
|---|---|---|
| 0 | Plataforma Supabase con PostgreSQL 17, Auth, PostgREST y Realtime | Confirmar entorno y versión. Verificar que `public` esté vacío, que existan `auth.users`, `auth.sessions` y la publicación `supabase_realtime`. Si ya hay tablas de Nebula, detenerse y seguir un plan incremental. |
| 1 | `supabase/bootstrap/migrations/20261204022454_nebula_dev_baseline.sql` | Aplicar explícitamente con el ejecutor SQL aprobado. Registrar ruta, huella y orden en el acta de DEV. El nombre y la carpeta identifican una migración previa a la cola firmada de RC1, aunque su marca de tiempo sea posterior. El archivo es transaccional y rechaza un esquema de aplicación ocupado. |
| 2 | `supabase/bootstrap/rc1_preflight.sql` | Ejecutar en solo lectura. Confirmar tablas, funciones, roles de Supabase, espacio privado, políticas históricas requeridas y disponibilidad del destino. |
| 3 | `supabase/migrations/20261204003923_rc1_pilot_access_and_recovery.sql` | Aplicar primero en la cola de RC1. Verificar acceso de sesión, RLS y recovery. |
| 4 | `supabase/migrations/20261204011255_rc1_founder_auth_protection.sql` | Aplicar después. Verificar protección del fundador de ensayo, Auth y rangos. Las dos versiones quedan en el historial CLI. |
| 5 | `supabase/seeds/academy_freestyle_public.sql` | Aplicar explícitamente. Debe haber 18 recursos de Academia, 6 rangos y 120 retos, 60 por modalidad. Los enlaces operativos de entrega de Drive se omiten en DEV. Al repetir, compara los catálogos y preserva filas previas. |
| 6 | `supabase/seeds/regulations_original.sql` | Aplicar explícitamente. Deben quedar ocho fichas originales y cero nuevas al repetir. Conservar las fechas y enlaces de origen. |
| 7 | `supabase/tests/dev_bootstrap_checks.sql`, `supabase/tests/rc1_pilot_access.sql` y comprobaciones HTTP | Ejecutar la verificación de catálogos y permisos y la suite reversible de RC1. Probar API, acceso Auth, catálogo en ambos idiomas, revocación y salas. Crear cuentas sintéticas exclusivas de DEV para pruebas de interfaz. |

Ejecutar las migraciones firmadas únicamente después del paso 1. `supabase migration up` usa la cola incremental de RC1, por lo que conviene mantener el baseline en su directorio específico. Evitar `db reset` sobre LOCAL validado o sobre cualquier entorno existente. El bootstrap antiguo de Normatividad queda como ayuda para un Nebula parcialmente inicializado. El baseline nuevo ya incluye esas tablas.

### Ejecución para la futura ventana autorizada

Desde la raíz del checkout revisado, usar un servicio PostgreSQL dedicado a DEV, configurado en privado, y la referencia explícita del mismo proyecto en Supabase CLI. Antes de escribir, cotejar el host y el proyecto de ambas conexiones con el acta de autorización. Detener la secuencia ante cualquier código de salida distinto de cero.

```powershell
$env:PGSERVICE = 'nebula-dev-approved'
$devRef = '<referencia DEV confirmada>'
psql -X -w -v ON_ERROR_STOP=1 -c '\conninfo'
supabase migration list "--remote=$devRef"

psql -X -w -v ON_ERROR_STOP=1 -f 'supabase/bootstrap/migrations/20261204022454_nebula_dev_baseline.sql'
psql -X -w -v ON_ERROR_STOP=1 -f 'supabase/bootstrap/rc1_preflight.sql'
supabase migration up "--remote=$devRef"
supabase migration list "--remote=$devRef"

psql -X -w -v ON_ERROR_STOP=1 -f 'supabase/seeds/academy_freestyle_public.sql'
psql -X -w -v ON_ERROR_STOP=1 -f 'supabase/seeds/regulations_original.sql'
psql -X -w -v ON_ERROR_STOP=1 -f 'supabase/tests/dev_bootstrap_checks.sql'
```

El bloque documenta el orden. Ejecutar y comprobar cada línea antes de pasar a la siguiente. Conservar la evidencia del preflight, verificar que la cola contiene solo las dos versiones aprobadas y registrarlas una vez instaladas. Repetir los dos seeds únicamente para comprobar idempotencia. La suite de escritura reversible de RC1 y las pruebas de Auth con identidades ficticias se completan primero en un ensayo desechable. Aplicación web y variables de Vercel tienen autorizaciones separadas.

## Dependencias y aislamiento

El baseline incluye 13 tablas públicas y cuatro tablas privadas anteriores a RC1. La cola firmada añade cuatro tablas privadas. El esquema reproduce RLS, roles de API, funciones, disparadores, dependencias de rangos y la publicación de Realtime para salas en vivo. Se declaran concesiones de aplicación para impedir que los valores por defecto de un stack vacío amplíen los permisos efectivos.

Supabase administra los esquemas Auth y Storage. El catálogo aprobado usa portadas HTTPS y no requiere restaurar buckets ni objetos. Autorizar por separado cualquier futuro bucket y sus políticas por camino y rol. Configurar Auth con sitios y redirects de DEV, verificando que los correos y URLs de recuperación del entorno de ensayo no apunten a PROD. No copiar identidades, sesiones, datos de pilotos, códigos de recuperación, solicitudes, entregas, auditoría, salas, objetos de Storage ni credenciales.

Para reproducir el ensayo, crear un proyecto Supabase CLI temporal con nombre exclusivo, API y base en puertos distintos de 45321 y 45322, y seeds automáticos deshabilitados. Arrancar la plataforma limpia, sin las migraciones de la app en su cola. Verificar etiqueta de proyecto, nombre de contenedor, host y puerto antes de cada escritura. Aplicar el baseline y el preflight. Copiar al proyecto temporal las dos migraciones tal como están en el tag firmado y aplicar la cola ahí. Al terminar, retirar únicamente el stack temporal y sus propios volúmenes. Mantener el servidor LOCAL en 3055.

## Vercel y aceptación

El preflight confirmó que `main` corresponde a Production y `develop` a Preview, con el par de Supabase compartido entre ambos. Antes de publicar, obtener autorización para conservar el par PROD solo en Production y configurar una URL y clave de cliente del proyecto DEV en Preview. Revisar overrides de rama, SSO y construcción automática. Conservar Production sin cambios de rama o publicación. Registrar los hosts y ámbitos, sin copiar claves a documentación o logs.

Después de la separación y la autorización de push, verificar que el Preview del SHA firmado sirve los tres catálogos y que las peticiones REST, Auth y Storage apuntan al host DEV. Detenerse ante un host distinto o un cambio de SHA. Confirmar permisos y recuperación con cuentas ficticias, funcionamientos de Comunidad y salas, y la evidencia de lint y seguridad aplicable. El runbook de enrolamiento del fundador se ejecuta aparte y sobre una identidad verificada del entorno.

El DEV autorizado ya tiene el baseline, ambas migraciones y los seeds. La entrega de eventos de sala se confirmó después de la señal de disponibilidad de Postgres Changes. Para la futura separación autorizada de Vercel, abrir **Project → Settings → Environment Variables** y conservar el par de PROD solo en **Production**. Crear el par de DEV con los mismos nombres solo en **Preview** para `develop`, revisar sobrescrituras de rama y mantener a las demás ramas sin acceso a PROD. Si el editor de variables sensibles no conserva el valor, obtener el par de cliente directamente del proyecto Supabase correspondiente antes de reemplazarlo. Usar una clave de cliente publicable. Verificar el SHA y los hosts de REST, Auth, Storage y WebSocket en el nuevo Preview. Las variables de Vercel se aplican en un nuevo despliegue. Revisar el acceso a los Previews antiguos que conservaron la configuración compartida. [Gestión de variables de Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables)

## Reversión

1. Si falla el baseline antes de confirmar su transacción, abortar, comprobar que el esquema de aplicación sigue vacío y verificar que el historial se conserva. Corregir y repetir primero en el ensayo aislado.
2. Si falla una migración posterior o un seed, detener la publicación. Registrar el último archivo confirmado, el historial, el inventario de objetos y las huellas. Una ejecución posterior se reanuda desde el primer archivo pendiente, tras revisar los objetos efectivos y resolver el fallo.
3. Si hay que retirar una aplicación ya confirmada, preparar una corrección hacia delante o un SQL inverso revisado para el objeto y entorno concretos. En un ensayo desechable se puede reconstruir esa instancia. En DEV compartido, respaldar y conservar las escrituras nuevas, ensayar la reversión antes de autorizarla y validar los objetos y permisos antes de conciliar el historial.
4. Para revertir la web, elegir un Preview anterior cuyo backend DEV se haya verificado. Si no lo hay, retirar el acceso al alias de ensayo con autorización. Un Preview que apunte a PROD queda fuera de la reversión de DEV.
