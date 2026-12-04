# Academia · Propuesta de medios RC1

Las tres correcciones se aplicaron exclusivamente en LOCAL durante consolidación 05. El SQL de revisión `docs/sql/academy_media_rc1_candidate.sql` conserva sus comprobaciones previas y la reversión de ensayo. El cotejo de LOCAL con el respaldo verificado conservó los 18 recursos, sus identificadores, metadatos, publicación y portada personalizada de Betaflight. Cambiaron las tres portadas, el destino de FPV Logic y las fechas de actualización de esas tres fichas.

| Ficha | Hallazgo | Propuesta |
|---|---|---|
| FPV Logic | Portada HTTP 404 y enlace al App ID 2365690. | Portada HTTP 200 JPEG y destino oficial de FPV LOGIC de UT STUDIO en el App ID 2398030. [Ficha oficial](https://store.steampowered.com/app/2398030/FPV_LOGIC/). |
| FPV Labs | Portada HTTP 404. El destino existente identifica el App ID 4038160. | Portada HTTP 200 JPEG del mismo producto. [Ficha oficial](https://store.steampowered.com/app/4038160/FPV_Labs_Drone_Simulator/). |
| VelociDrone | La portada referencia el App ID 1278060, que corresponde a FPV SkyDive de ORQA. | Imagen de la licencia base en la tienda oficial de VelociDrone. HTTP 200 PNG de 372 396 bytes. [Tienda de VelociDrone](https://www.velocidrone.com/shop). [Ficha de FPV SkyDive](https://store.steampowered.com/app/1278060/). |

En LOCAL se obtuvieron HTTP 200 en las tres imágenes y destinos. La aplicación en otro entorno requiere autorización específica y un nuevo cotejo con su contenido. El script rechaza la aplicación si detecta una edición posterior de cualquiera de las tres fichas.
