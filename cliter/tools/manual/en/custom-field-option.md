---
route: /tools/custom-field-option
---

# Custom field options

This screen holds the choices offered by custom fields of type **Select** and **Multiple select**. Each option belongs to a field definition and has a code and a label that can be translated. To see how options fit into the whole custom-fields process, see [Custom fields: groups](/manual/tools.custom-field-group).

## View the options

Open **Options** under **Fields** in the tool menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each option, its **Row ID**, the **Definition** it belongs to, its **Code** and its **Label** in the language you are using. You can search by **Definition**, **Code** and **Label**. If there are no results, the message "No custom field options found." appears.

## Edit the label of an option

To open the form and save it, see [Forms](/manual/general.03-formularios). These are the fields of this screen:

1. **Code**: required, up to 64 characters. It identifies the option within its definition and cannot be changed once created.
2. **Label**: optional, up to 128 characters. It is the name people see when choosing the option.

If you try to change the **Code** of an existing option, the screen does not save and warns that the code is immutable after creation.

## Translate the label

The label is stored per language. An option with no label in a language shows that language in red in the translations menu.

1. On the option row, click the languages icon (next to the three-dot menu).
2. Choose the language you want to add or correct.
3. Type the **Label** in that language. The **Code** is locked: only the label is translated.
4. Click **Save**.

The option is translated and you return to the list.

## Delete a translation

1. Open the translation of a language that is not the main one, as explained in the previous section.
2. Click **Delete translation**.
3. Read the confirmation notice and click **Delete translation** to confirm, or **Cancel** to leave it as it is.

The label in that language disappears and the option keeps existing in the other languages.

## Delete an option

To delete a row and confirm the notice, see [Lists](/manual/general.02-listados#general.02-listados.eliminar-una-fila).
