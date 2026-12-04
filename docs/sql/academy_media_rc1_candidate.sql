-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Content candidate. Review output and obtain authorization before replacing ROLLBACK with COMMIT.
BEGIN;

DO $$
DECLARE updated integer;
BEGIN
  WITH proposed(slug, old_cover, old_link, new_cover, new_link) AS (
    VALUES
      ('fpv-logic',
       'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/2365690/capsule_616x353.jpg',
       'https://store.steampowered.com/app/2365690/FPV_Logic/',
       'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2398030/header.jpg?t=1749571580',
       'https://store.steampowered.com/app/2398030/FPV_LOGIC/'),
      ('fpv-labs-drone-simulator',
       'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/4038160/capsule_616x353.jpg',
       'https://store.steampowered.com/app/4038160/FPV_Labs_Drone_Simulator/',
       'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4038160/3bcb4a873245c2930b81ffabbf46c1415c7226f0/header.jpg?t=1779918591',
       'https://store.steampowered.com/app/4038160/FPV_Labs_Drone_Simulator/'),
      ('velocidrone-fpv-racing-simulator',
       'https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/1278060/header.jpg',
       'https://www.velocidrone.com/',
       'https://www.velocidrone.com/assets/images/velocidrone_product1.png',
       'https://www.velocidrone.com/')
  )
  UPDATE public.academy_resources r
  SET cover_url = p.new_cover, external_url = p.new_link
  FROM proposed p
  WHERE r.slug = p.slug AND r.resource_type = 'simulator'
    AND r.cover_path IS NULL AND r.cover_url = p.old_cover AND r.external_url = p.old_link;
  GET DIAGNOSTICS updated = ROW_COUNT;
  IF updated <> 3 THEN RAISE EXCEPTION 'Academy media changed since review. Expected exactly three matching rows'; END IF;
END;
$$;

SELECT slug, cover_url, external_url FROM public.academy_resources
WHERE slug IN ('fpv-logic','fpv-labs-drone-simulator','velocidrone-fpv-racing-simulator')
ORDER BY slug;

ROLLBACK;
