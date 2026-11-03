---
route: /common/country
---

# Countries

The country catalog holds each country with its ISO codes, its phone prefix, its map position and its name translated into each language. It is used by the people who administer geographic data; the rest of the application reads these countries to offer them in its forms.

Lists and forms work as in the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

A new installation comes with an initial catalog of countries, translated into every language, and of level 1 administrative areas. Level 2 and 3 areas are added by hand.

## Create a country

1. Click **New Country**.
2. Fill in the required fields: **Iso3166Alpha2**, **Iso3166Alpha3**, **Iso3166Numeric**, **Name** and **Slug**.
3. Fill in the rest if you need it (next table).
4. Click **Create**.

The country appears in the list, with its translation in the main language.

| Field | What it is |
| --- | --- |
| **Iso3166Alpha2** | Two-letter code, for example `ES`. |
| **Iso3166Alpha3** | Three-letter code, for example `ESP`. |
| **Iso3166Numeric** | Three-digit numeric code, for example `724`. Type leading zeros when needed. |
| **External ID** | Identifier in an external system. Optional, up to 64 characters. |
| **Prefix** | International phone prefix, for example `+34`. Optional, up to 5 characters. |
| **Image** | Address of the flag image. Optional. |
| **Sort** | Position of the country in lists. Optional. |
| **Latitude**, **Longitude**, **Zoom**, **MapType** | Center point and map view of the country. **MapType** offers **Roadmap**, **Satellite**, **Hybrid** and **Terrain**. Optional. |
| **Name** | Name of the country in the language you are editing, up to 128 characters. |
| **Slug** | Version of the name without spaces or capitals, for web addresses, for example `spain`. Up to 128 characters. |
| **AdministrativeAreaLevel1**, **AdministrativeAreaLevel2**, **AdministrativeAreaLevel3** | What this country calls each level, for example "Region", "Province" and "Municipality". Up to 64 characters. Optional. |

## Translate a country

Each row of the list has a menu with the languages icon. It shows the panel languages with their flag: **Edit** if the country already has a translation in that language, **New** if it does not. The icon and the languages without a translation are shown in red, so you can see at a glance what is missing.

1. In the country's row, open the languages menu.
2. Choose the language.
3. Fill in **Name** and **Slug**, and the names of the three levels if you want.
4. Click **Create** (or **Save** when editing).

In a translation that is not in the main language, only the translatable texts can be edited: **Name**, **Slug** and the names of the three levels. The other fields are shown locked because they are shared by every language and are changed from the main language.

To remove a translation, open it with **Edit**, click **Delete translation** and confirm. Only that language's translation disappears. By contrast, **Delete** on a country from the row menu removes it together with all its translations.

## Complete a country's geography
<!-- process: complete-country-geography -->

For a country to have its administrative divisions, add them from the most general to the most detailed, because each level needs the previous one.

1. If the country does not exist, [create it on this screen](#common.country.create-a-country). Countries of the initial catalog already exist.
2. If the country uses divisions, [create its level 1 areas](/manual/common.administrative-area-level-1#common.administrative-area-level-1.create-an-administrative-area-level-1).
3. If more detail is needed, [create its level 2 areas](/manual/common.administrative-area-level-2#common.administrative-area-level-2.create-an-administrative-area-level-2).
4. If still more is needed, [create its level 3 areas](/manual/common.administrative-area-level-3#common.administrative-area-level-3.create-an-administrative-area-level-3).

Steps 2 to 4 are optional: each country uses the levels it needs.
