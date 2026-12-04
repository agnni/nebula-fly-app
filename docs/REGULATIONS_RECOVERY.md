# Normatividad · Recuperación del catálogo público

El autor confirmó ocho fichas originales en la versión anterior en Vercel. Su comprobación de solo lectura encontró ocho registros en PROD, tabla ausente en DEV remoto y cero registros en LOCAL. Se confirmó de nuevo el cero en LOCAL y se leyó, sin restaurarlo, el único bloque `regulations` del respaldo LOCAL del 2 de diciembre. También contiene cero filas.

## Exportación de origen

1. El responsable, usando acceso de lectura aprobado y una conexión que haya identificado como PROD, exporta únicamente el resultado de esta consulta. Exportar en JSON o CSV UTF-8, incluyendo encabezados si usa CSV. El archivo se guarda fuera del repositorio mientras se revisa.

   ```sql
   BEGIN READ ONLY;
   SELECT id, country_code, country, authority, summary, tips,
          rules_url, map_url, map_label, orden, updated_at
   FROM public.regulations
   ORDER BY orden, country, id;
   ROLLBACK;
   ```

2. Confirmar ocho filas y países e identificadores únicos. Comparar cada ficha con la versión anterior aprobada, incluidos acentos, orden, saltos de línea, autoridad, enlaces y mapas. Revisar que los campos seleccionados no contengan datos privados. Mantener los valores nulos y registrar una huella SHA-256 del archivo revisado. No exportar `regulation_feedback`, perfiles, cuentas, auditoría ni configuración.
3. Aplicar `supabase/seeds/regulations_original.sql` en el entorno autorizado y después de comprobar el esquema. El seed conserva las once columnas, incluidos UUID y fechas. Ignora conflictos al insertar y comprueba las filas completas en la misma transacción. Cancela la carga si un registro existente difiere y preserva los países ajenos al conjunto fuente.
4. En una base desechable con el esquema existente, verificar que la carga da ocho filas en una tabla vacía, una segunda ejecución agrega cero y un país preexistente conserva su contenido. Comparar los campos exportados con las filas resultantes y revisar las ocho fichas en el diseño actual, como visitante y piloto. Conservar los estados de carga, vacío, contenido y error en ES/EN.
5. Si se aprueba más adelante, distinguir la migración que crea el esquema en entornos que carecen de él del seed de datos. Obtener respaldo aprobado para el destino, registrar la validación y aplicar por entorno con autorización separada.

## Resultado de consolidación 06

La exportación aprobada se recuperó en LOCAL. Se insertaron ocho filas y cero al repetir. Coincidieron las once columnas del CSV, incluidas las fechas originales con precisión de microsegundos. Chrome verificó el catálogo en ES y EN a 1440 y 390 px. El CSV se conserva fuera del repositorio y el contenido jurídico permanece en su idioma original.

Una revisión jurídica de vigencia, fechas de consulta y fuentes se programa por separado. El bootstrap para DEV sin tablas se ensayó en LOCAL en la fase 05. PROD y DEV no se consultaron ni se modificaron durante la fase 06.
