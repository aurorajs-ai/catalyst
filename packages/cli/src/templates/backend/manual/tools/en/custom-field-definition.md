---
route: /tools/custom-field-definition
---

# Custom field definitions

Each definition describes one custom field: its name, its type and how it behaves on the form of the entity that shows it. Every definition belongs to a group. This screen is used by the people who administer custom fields.

## View the definitions

Open **Fields** in the tool menu (under **Custom fields**). To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each definition, its **Key**, **Group**, **Label**, **Type**, **Decimal places**, whether it is **Required**, **Searchable** and **Filterable**, its **Sort** and its **Classes**. If there are no results, the message "No custom field definitions found." appears.

## Create a definition

Before you start, the [group](/manual/tools.custom-field-group) the definition will belong to must exist. To open the form, fill it in and save it, see [Forms](/manual/general.03-formularios). These are the fields of this screen:

1. **Key**: identifies the field and must be unique. It cannot exceed 64 characters. Once the definition is created, the key cannot be changed.
2. **Group**: choose the group the field belongs to. It is required.
3. **Label**: the text users will see next to the field. It is optional and cannot exceed 128 characters. It is written in the main language; for the others, see [Translate the label of a definition](/manual/tools.custom-field-definition#tools.custom-field-definition.translate-the-label-of-a-definition).
4. **Type**: decides what data the field accepts (see [Choose the field type](/manual/tools.custom-field-definition#tools.custom-field-definition.choose-the-field-type)). It is required and cannot be changed after the definition is created.
5. **Decimal places**: used only with the **Number** type. It sets how many decimals the value is rounded to.
6. **Required**: turn it on to make filling in the field mandatory when the record is saved. If you turn it on when records without that value already exist, changes to those records cannot be saved until someone fills it in.
7. **Searchable**: turn it on so the content of the field is taken into account in the search box of the entity's list. It only makes sense with the **Text**, **Select** and **Multiple select** types.
8. **Filterable**: turn it on to be able to filter the entity's list by this field.
9. **Sort**: a number that sets the position of the field within its group. Fields are shown from lowest to highest; those with no sort value go last, and ties are shown in creation order.
10. **Classes**: optional. Adjusts the width of the field on the form with style classes, for example `md:col-span-4`. Leave it empty to use the usual width.

If the key already exists, the screen warns you that a record with that key exists and nothing is saved.

The definition appears in the list. For the fields of its group to show on an entity, the group must be associated with it (see [Groups](/manual/tools.custom-field-group)).

## Choose the field type

The **Type** decides which control people see when they fill in the field:

| Type | What is stored |
| --- | --- |
| **Text** | Free text. |
| **Number** | A number; it is rounded to the **Decimal places** set. |
| **Date** | A date. |
| **Boolean** | Yes or no. |
| **Select** | One option among those of the definition. |
| **Multiple select** | Several options among those of the definition. |
| **Encrypted** | A text that is stored encrypted and never shown again. |

The options of **Select** and **Multiple select** are created in [Options](/manual/tools.custom-field-option), once the definition exists.

The type is chosen when the definition is created. To use another type, create a new definition.

## Edit a definition

1. Open the three-dot menu of the row and choose **Edit**.
2. Change the fields you need. **Type** appears disabled and the **Key** does not accept changes.
3. Press **Save**.

For the detail of editing and saving, see [Forms](/manual/general.03-formularios). If you try to change the key, the screen warns you that it cannot be changed after creation and does not save the change.

## Translate the label of a definition

The first column of icons in the list includes a languages icon. If a language has no translation yet, the icon is shown in red.

1. Press the languages icon of the row.
2. Choose the language: **New** appears if it has no translation yet and **Edit** if it already has one.
3. Type the **Label** in that language.
4. Press **Create** or **Save**.

In a language that is not the main one you can only change the **Label**; the other fields appear disabled.
