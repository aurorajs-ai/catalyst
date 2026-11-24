---
route: /common/lang
---

# Langs

The language catalog describes every language the application knows: its name, its codes and its flag. It is used by the people who administer the installation.

Lists and forms work as in the rest of the application: see [Lists](/manual/general.02-listados) and [Forms](/manual/general.03-formularios).

## What this catalog decides and what it does not

A new installation comes with five languages in the catalog. Existing ones are neither recreated nor modified when the application restarts.

Adding or editing a language here does **not** change the panel languages. The panel language selector and the flags used to translate data (for example, the translations of a [country](/manual/common.country)) show only the languages the technical team has configured in the installation, in the order they configured them. The catalog supplies each language's name and flag. A language configured in the installation that is not in the catalog does not appear.

The **IsActive** switch does not decide whether a language appears in the panel: it says whether translated data can be saved in that language.

## Create a language

1. Click **New Lang**.
2. Fill in **Name**, **Iso6392**, **Iso6393**, **Ietf** and **Dir** (required) and, optionally, **Image**, **External ID** and **Sort**.
3. Turn on **IsActive** if translated data can already be saved in this language.
4. Click **Create**.

The language appears in the list.

| Field | What it is |
| --- | --- |
| **Name** | Name of the language in its own tongue, for example `Español`. Up to 128 characters. |
| **Image** | Country code of the flag that represents the language, for example `es` or `us`. If it is not a known flag, the name is shown. |
| **Iso6392** | Two-letter code, for example `es`. |
| **Iso6393** | Three-letter code, for example `spa`. |
| **Ietf** | Language and region tag, five characters, for example `es-ES`. |
| **External ID** | Identifier in an external system. Optional, up to 64 characters. |
| **Dir** | **Ltr** (left to right) or **Rtl** (right to left). |
| **Sort** | Position in the catalog's language lists. Optional. |
