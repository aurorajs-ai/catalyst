---
route: /common/administrative-area-level-3
---

# Administrative areas level 3

Level 3 areas are the third division of a country (municipalities, cities). Each one hangs from a level 2 area.

Lists and forms work as in the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## Create an administrative area level 3

Check that the [level 2 area](/manual/common.administrative-area-level-2) it belongs to exists.

1. Click **New Administrative area level 3**.
2. Choose the **Country**, the **Administrative area level 1** and the **Administrative area level 2** (required). Choose areas of the same country and the same branch. Fill in **Code**, **Name** and **Slug** (required) and, optionally, the other fields (next table).
3. Click **Create**.

The area appears in the list.

| Field | What it is |
| --- | --- |
| **Country** | Country the area belongs to. Required. |
| **Administrative area level 1** | Level 1 area of the branch. Required. |
| **Administrative area level 2** | Level 2 area it hangs from. Required. |
| **Code** | Code of the area, for example `M`. Up to 8 characters. |
| **External ID** | Identifier in an external system. Optional, up to 64 characters. |
| **Name** | Name of the area, up to 128 characters. |
| **Slug** | Version of the name without spaces or capitals, for web addresses. Up to 128 characters. |
| **Latitude**, **Longitude**, **Zoom**, **Map type** | Center point and map view of the area. **Map type** offers **Roadmap**, **Satellite**, **Hybrid** and **Terrain**. Optional. |

This name is not translated: each area has a single name.
