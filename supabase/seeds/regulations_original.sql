-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Original public regulations catalogue supplied by the project owner.
-- Source CSV SHA-256: 161d9b5eb534fcfbdc70c85fa9e031689c325363f81920f2ba924f08bd4fc3fd
-- Apply explicitly on an authorized target with the RC1 regulations schema.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL standard_conforming_strings = on;

CREATE TEMP TABLE rc1_regulations_source (LIKE public.regulations) ON COMMIT DROP;

INSERT INTO pg_temp.rc1_regulations_source
  (id, country_code, country, authority, summary, tips, rules_url, map_url, map_label, orden, updated_at)
VALUES
  ('041aa8ec-8861-4eb6-98f5-62a09d007238', 'cl', 'Chile', 'DGAC · DAN 151 / DAN 91', 'Drones < 750g fabricados en polietileno/material blando pueden operar en áreas pobladas hasta 50m de altura sin credencial; drones mayores requieren registro y credencial RPAS.', 'Prohibido volar a menos de 2 km de aeródromos o sobre instalaciones estratégicas.', 'https://www.dgac.gob.cl/rpas-drones/', 'https://www.dji.com/cl/flysafe/geo-map', 'Mapa Zonas GEO Chile', 7, '2026-11-30 03:19:35.297871+00'),
  ('169bf05a-614b-4191-9db0-f29b4c8a9318', 'ar', 'Argentina', 'ANAC · Resolución 880/2019', 'Registro obligatorio ante ANAC para VANT/SVANT recreativos > 500g y todos los comerciales. Altura máxima 122m en zonas no controladas.', 'Se exige seguro de responsabilidad civil para categorías superiores y prohibición en parques nacionales sin autorización APN.', 'https://www.argentina.gob.ar/anac/vant-svant', 'https://www.dji.com/ar/flysafe/geo-map', 'Mapa Zonas GEO Argentina', 8, '2026-11-30 03:19:35.297871+00'),
  ('1ae6eede-e046-4820-9399-d987f90d4c2a', 'mx', 'México', 'AFAC · NOM-107-SCT3-2019', 'Drones recreativos < 250g no requieren registro, pero deben volar bajo VLOS (línea de vista), máx. 122m (400 ft) de altura y a más de 9.2 km de aeropuertos. De 250g a 25kg requieren registro de folio ante AFAC.', 'En zonas naturales (CONANP) o monumentos históricos (INAH) se requiere permiso previo de filmación.', 'https://www.gob.mx/afac/acciones-y-programas/rpas-drones', 'https://www.dji.com/mx/flysafe/geo-map', 'Mapa Zonas GEO / Restricciones México', 1, '2026-11-30 03:19:35.297871+00'),
  ('1d5313f9-a20f-4034-a0b4-625e5d1f2315', 'eu', 'Unión Europea / España', 'EASA · AESA (Categoría Abierta A1/A3)', 'Registro obligatorio como operador UAS si el dron lleva cámara o pesa > 250g. Altura máxima 120m AGL, prohibido sobrevolar concentraciones de personas.', 'En España es obligatorio contar con seguro de responsabilidad civil y revisar zonas ZEPA/parques naturales en ENAIRE.', 'https://www.seguridadaerea.gob.es/es/ambitos/drones', 'https://drones.enaire.es/', 'Mapa Oficial ENAIRE Drones', 3, '2026-11-30 03:19:35.297871+00'),
  ('392b9ed5-3ce2-4dce-bf14-7e7e0190e4e7', 'gb', 'Reino Unido / Escocia', 'UK CAA · Drone and Model Aircraft Code', 'Se requiere Flyer ID y Operator ID para drones con cámara (>100g) o >250g. Altura máxima 120m (400 ft) y distancia mínima de 50m de personas no involucradas.', 'En Escocia revisa restricciones locales de fauna y castillos (Historic Environment Scotland).', 'https://register-drones.caa.co.uk/drone-code', 'https://www.nats.aero/ae-public/drone-assist/', 'Mapa Oficial NATS Drone Assist UK', 4, '2026-11-30 03:19:35.297871+00'),
  ('86e70407-c7b0-4649-847d-8d2bcfd467b3', 'co', 'Colombia', 'Aerocivil · RAC 100', 'Categoría Abierta para aeronaves desde 250g hasta 25kg. Prohibido volar cerca de bases militares, aeropuertos, estaciones de policía o de noche sin permiso especial.', 'Altura máxima 123m (400 ft) y distancia mínima de 50m de edificaciones o personas.', 'https://www.aerocivil.gov.co/autoridad-de-la-aviacion-civil/certificacion-y-licenciamiento/uas-drones', 'https://www.dji.com/co/flysafe/geo-map', 'Mapa Zonas Restringidas Colombia', 6, '2026-11-30 03:19:35.297871+00'),
  ('9824f055-4ceb-4a48-bca6-f51a266c4a5f', 'pl', 'Polonia', 'ULC · Urząd Lotnictwa Cywilnego (EASA)', 'Operación bajo normativa europea EASA. En Polonia es obligatorio realizar check-in de vuelo en la aplicación oficial DroneTower antes de despegar.', 'Verifica zonas CTR de aeropuertos y parques nacionales en PANSA UTM antes de armar motores.', 'https://ulc.gov.pl/en/drones', 'https://utm.pansa.pl/', 'Mapa Oficial PANSA UTM / DroneTower', 5, '2026-11-30 03:19:35.297871+00'),
  ('e26d700c-19c2-4248-9259-91eac0a71bf4', 'us', 'Estados Unidos', 'FAA · Recreational (TRUST) & Part 107', 'Obligatorio aprobar el certificado gratuito TRUST para vuelo recreativo, respetar espacio aéreo controlado mediante autorización LAANC y contar con Remote ID activo en drones > 250g.', 'Parques Nacionales (NPS) tienen prohibición estricta de despegue y aterrizaje.', 'https://www.faa.gov/uas/recreational_flyers', 'https://faa.maps.arcgis.com/apps/webappviewer/index.html?id=9c2e4406710048e19806ebf6a06754ad', 'Mapa Oficial FAA UAS Facility Maps', 2, '2026-11-30 03:19:35.297871+00');

LOCK TABLE public.regulations IN SHARE ROW EXCLUSIVE MODE;

WITH inserted AS (
  INSERT INTO public.regulations
    (id, country_code, country, authority, summary, tips, rules_url, map_url, map_label, orden, updated_at)
  SELECT id, country_code, country, authority, summary, tips, rules_url, map_url, map_label, orden, updated_at
  FROM pg_temp.rc1_regulations_source
  ORDER BY orden
  ON CONFLICT DO NOTHING
  RETURNING 1
)
SELECT count(*) AS regulations_inserted FROM inserted;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_temp.rc1_regulations_source AS source
    LEFT JOIN public.regulations AS target ON target.id = source.id
    WHERE to_jsonb(target) IS DISTINCT FROM to_jsonb(source)
  ) THEN
    RAISE EXCEPTION 'An original regulation differs from the target. The seed does not overwrite existing data.';
  END IF;
END;
$$;

COMMIT;
