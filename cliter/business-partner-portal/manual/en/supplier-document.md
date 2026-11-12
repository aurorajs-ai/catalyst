---
route: /business-partner-portal/supplier-document
---

# Supplier documents

Supplier documents are the files received before they become invoices: a PDF or an image that arrives by e-mail, by manual upload or from the supplier portal. This screen is the inbox of documents to process of the receiving company. Use it to upload documents, check their status and decide what to do with those that do not move on by themselves.

## View the document inbox

Open **Supplier Documents** in the **Business Partner Portal** group of the menu. To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados). If there are none, the screen shows "No supplier documents found.".

The list shows one document per row. The most useful columns for working the inbox are:

| Column | What it tells you |
| --- | --- |
| **Reception Channel** | How the document arrived: **Email**, **Manual** or **Portal**. |
| **Legal Entity** | The company that received the document. |
| **Business Partner** | The supplier, once identified. |
| **Status** | Where the document stands. |
| **Classification** | What the system decided after reading it: **Invoice**, **Doubtful** or **Not Invoice**. |
| **Rejection Notes** | The explanation written when it was rejected. |

The channels mean the following:

| Channel | Origin |
| --- | --- |
| **Email** | The system read it from the company mailbox. |
| **Manual** | A person uploaded it on this screen with **Upload**. |
| **Portal** | A supplier uploaded it from the portal. |

Documents from the **Email** and **Manual** channels arrive without an identified supplier; the system identifies it later, when it handles the document as an invoice.

These are the statuses you can see:

| Status | Meaning |
| --- | --- |
| **Uploaded** | Received and waiting for the system to read it. |
| **Processing** | The system is reading it. |
| **Processed** | Read, with no invoice yet. |
| **Discarded** | The system concluded that it is not an invoice. |
| **Error** | It could not be read. The **Error Code** and **Error Message** columns give the reason. |
| **Validated** | Marked as validated by a person. |
| **Rejected** | Rejected by a person; the supplier sees it as rejected. |
| **Pending Upload** | Record created without a file. |
| **Sent For Processing** | Intermediate status of the handling. |

The **Linked** status (a document with an invoice) does not appear in this list: when a document becomes an invoice it leaves the inbox and moves to [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header). The other statuses, including **Discarded**, **Rejected** and **Error**, stay visible so that someone can decide what to do with them.

To focus on what is pending, click **Filters** and filter by **Status** or **Reception Channel**.

## Upload documents

1. Click **Upload**.
2. In **Legal Entity**, choose the company that receives the documents. It applies to every file of this upload. If there is only one company, it is already chosen.
3. Drag the files into the box "Drag and drop files here, or", or click **Browse files** and select them. You can add several.
4. Check the list of files. To remove one, click the **X** on its row.
5. Click **Upload**.

The accepted formats are PDF, JPG and PNG. If you add a file of another format, the screen warns "Unsupported format (only PDF, JPG or PNG)" with the names concerned, and does not add it. **Upload** is enabled once there is a company and at least one file. **Cancel** closes the dialog without uploading anything.

When you click **Upload**, the dialog closes and the **Uploading** panel shows each file with its progress and, if it fails, the reason. Each file becomes a new document, with the **Manual** channel and no identified supplier. A file that fails does not stop the others.

When it ends, a notice summarises the result: "Document uploaded successfully" if all went well, "N of M files uploaded" if some failed, or "All files failed to upload" if all failed. The uploaded documents appear in the list with the **Uploaded** status.

## What happens to an uploaded document

After the upload the system reads each document on its own: there is nothing else to click. Reload the list to see the progress. The status changes like this:

1. **Uploaded**: the document waits for its turn.
2. **Processing**: the system is reading it.
3. The result depends on what the system concludes:
   - It is an invoice: the purchase invoice is created with its lines and taxes and the document is linked to it (**Linked**). It disappears from this list and the invoice appears in [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header). If a key piece of data is missing, the figures do not add up or the reading asks for a review, the classification is **Doubtful** and the invoice is left for review, with the reasons for the doubt.
   - It is not an invoice: the document moves to **Discarded**, with the **Not Invoice** classification, and stays in this list.
   - It could not be read: it moves to **Error**, with its **Error Code** and **Error Message**.

A document is read automatically only while it is **Uploaded**.

## Validate a document

1. On the document's row, open the three-dot menu.
2. Choose **Validate**.
3. In the **Validate supplier document** dialog, click **Validate**.

The notice "Document validated successfully" confirms it and the document moves to **Validated**. **Validate** is offered only for documents in the **Uploaded** status.

## Reject a document

1. On the document's row, open the three-dot menu.
2. Choose **Reject**.
3. In the **Reject supplier document** dialog, write the explanation in **Rejection Notes**. It is required: without text, the **Reject** button stays disabled.
4. Click **Reject**.

The notice "Document rejected successfully" confirms it. The document moves to **Rejected** and the supplier sees it as rejected, with that explanation. **Reject** is offered in the **Uploaded**, **Validated**, **Sent For Processing**, **Processing**, **Processed** and **Error** statuses. A rejected document can be recovered.

## Recover a rejected document

1. On the rejected document's row, open the three-dot menu.
2. Choose **Recover**.
3. In the **Recover supplier document** dialog, click **Recover**.

The notice "Document recovered successfully" confirms it. The document returns to the **Uploaded** status and its **Rejection Notes** are cleared. **Recover** is offered only for **Rejected** documents.

## Edit a document

1. On the document's row, open the three-dot menu.
2. Choose **Edit**.
3. Change the data you need in the **Supplier Document details** form.
4. Click **Save**.

The form gathers the document data: **Business Partner**, **Legal Entity**, **Reception Channel**, **Document Number**, **Document Type**, **Status**, **Classification**, the supplier invoice data (**Supplier Invoice Number**, **Supplier Invoice Date**, **Supplier Invoice Amount** and **Currency**), the linked **Purchase Invoice**, the dates of the handling, **Error Code**, **Error Message**, **Retry Count**, **Notes**, **Supplier Notes**, **Rejection Notes** and the **Archived** switch. **Reception Channel**, **Status** and **Retry Count** are required, and **Currency** takes a three-letter code.

**Notes** is for internal use: the supplier does not see it. **Supplier Notes** is visible to the supplier.

For how the form works in general, see [Forms](/manual/general.03-formularios). When you save, the screen returns to the list. Documents uploaded with **Upload** already carry their file; the form cannot attach one, so to add new documents use **Upload** rather than **New Supplier Document**.

## Download the file of a document

1. Open the document with **Edit**, as explained above.
2. Click **Download file**, at the top right.

The file opens in a new tab. The link is temporary: if you open it after a while, reopen the document and click **Download file** again. If the document has no file, the button does not appear.

## Delete a document

1. On the document's row, open the three-dot menu.
2. Choose **Delete**.
3. Confirm in the **Delete Supplier Document** dialog by clicking **Delete**.

The notice "Deleted successfully" confirms it. The document disappears from the list and its file is deleted with it. This cannot be undone. A document with an invoice cannot be deleted from here: it is deleted from the invoice, in [Purchase invoices](/manual/business-partner-portal.purchase-invoice-header).

## What the supplier sees

This screen belongs to the receiving company. The supplier does not use it: they upload their documents from the supplier portal and see only their own there, with their status, and the rejected ones with their **Rejection Notes**. They do not see the internal **Notes**.
