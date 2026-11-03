---
route: /tools/custom-field-group
---

# Custom field groups

A group gathers the custom fields that are shown together on the form of an entity (for example, tags). This screen is used to create groups, order them and decide on which entities they appear. Custom fields let you add your own data to an entity without waiting for a new version of the application.

## View the groups

Open **Groups** under **Fields** in the tool menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each group, its **Row ID**, **Code**, **Label** in the language you are using, **Sort**, **Icon**, whether it is a **Tab**, its **Header classes** and its **Associated entities**. If there are no results, the message "No custom field groups found." appears.

## Create a group

To open the form, fill it in and save it, see [Forms](/manual/general.03-formularios). Press **New Group** and fill in these fields:

1. **Code**: required and unique, up to 64 characters. It identifies the group; you can change it later. If the group has no **Label** in your language, the code is shown instead.
2. **Label**: the title of the group, up to 128 characters. It is optional and is written in the main language; for the other languages, see [Translate the label of a group](#tools.custom-field-group.translate-the-label-of-a-group).
3. **Sort**: a number that sets the position of the group among the others. Groups are shown from lowest to highest; groups with no value go last and ties are shown in creation order.
4. **Icon**: optional. The web address (URL) of an image shown next to the group title. Without an image, only the title is shown.
5. **Tab**: turn it on so the group gets its own tab on the form. When off, the group is shown as a section. See [Choose how a group is shown](#tools.custom-field-group.choose-how-a-group-is-shown).
6. **Header classes**: optional, up to 510 characters. Style classes added to the header of the group's section. Leave it empty for the usual style.
7. **Associated entities**: choose the entities on whose form the group will appear. Only [active entities](/manual/tools.custom-field-entity#tools.custom-field-entity.activate-or-deactivate-an-entity) are offered.

A group with no **Associated entities** does not appear on any entity. If the **Code** already exists, the screen warns that a record with that value exists and nothing is saved.

The group appears in the list. It does not show any field yet: fields are created in [Definitions](/manual/tools.custom-field-definition#tools.custom-field-definition.create-a-definition).

## Choose how a group is shown

| Option | Where the group appears on the entity form |
| --- | --- |
| **Tab** on | In its own tab, after the tabs the form already has. If several groups have a tab, they follow **Sort**. |
| **Tab** off | As a section in the first tab, below the usual fields of the entity. |

If the form opens in a pop-up window, there are no tabs: every group is shown as a section, even with **Tab** on.

**Header classes** only affects groups shown as a section: a tab does not use that header.

## Edit a group

1. On the group's row, open the three-dot menu and choose **Edit**.
2. Change the fields you need.
3. Press **Save**.

The change shows on the form of the associated entities the next time it is opened. For the other form steps, see [Forms](/manual/general.03-formularios).

## Translate the label of a group

The group's **Label** can be written in each language of the application.

1. On the group's row, press the languages icon.
2. Choose the language: **New** appears if it has no translation yet and **Edit** if it already has one. Languages without a translation are marked in red.
3. Write the **Label** in that language. The other fields are disabled: only the label is translated.
4. Press **Create** or **Save**.

To remove a translation, open its form and press **Delete translation**.

## Delete a group

To delete a group, see [Lists](/manual/general.02-listados).

## Set up a custom field from start to finish

<!-- process: set-up-custom-field -->

This is the whole process, from creating the group to seeing the field on the form of an entity. Each step is done on a different screen of the **Fields** menu.

1. **Check that the entity is available.** In **Entities**, the entity must be **Active**; otherwise it cannot be chosen in the group. See [Activate or deactivate an entity](/manual/tools.custom-field-entity#tools.custom-field-entity.activate-or-deactivate-an-entity).
2. **Create the group** on this screen, as explained in [Create a group](#tools.custom-field-group.create-a-group). Choose the entity in **Associated entities** and decide whether the group has a **Tab**.
3. **Create the field** in **Definitions**, choosing this group in **Group**. See [Create a definition](/manual/tools.custom-field-definition#tools.custom-field-definition.create-a-definition). The **Type** cannot be changed afterwards.
4. **Create the options**, only if the field is of type **Select** or **Multiple select**. This is done in [Options](/manual/tools.custom-field-option).
5. **Open the entity form.** The group appears in its tab or as a section, with its fields from lowest to highest **Sort**.

If you turn on **Required** on a field, the entity cannot be saved without filling it in; records that already existed without that value cannot be saved either until someone fills it in.

A group can be associated with several entities: its fields are defined once and appear on all of them.
