import {
  BillerCustomer,
  BillerDevice,
  BillerInvoice,
  BillerInvoiceLine,
  BillerService,
  BillerTransit,
} from '@api/graphql';
import { PdfContentNode, PdfDocumentDefinition } from '@aurora/modules/pdf';

import { billerBuildCustomerBlock } from './biller-build-customer-block.function';
import {
  BillerActivityTableData,
  billerComposeInvoiceDetail,
  BillerDeviceSectionData,
} from './biller-build-device-detail.function';
import { billerBuildInvoiceBlock } from './biller-build-invoice-block.function';
import {
  BILLER_INVOICE_DOCUMENT_LOGO_ASSET_NAME,
  BILLER_INVOICE_DOCUMENT_LOGO_ASSET_PATH,
  billerBuildPageFooter,
  billerBuildPageHeader,
} from './biller-build-page-header-footer.function';
import { billerBuildSummaryRows } from './biller-build-summary-rows.function';
import { billerBuildTotalsBlock } from './biller-build-totals-block.function';

export interface BillerInvoiceDocumentInput {
  invoice: BillerInvoice;
  customer: BillerCustomer;
  lines: BillerInvoiceLine[];
  devices: BillerDevice[];
  transits: BillerTransit[];
  services: BillerService[];
}

const SECTION_TITLE_STYLE = { style: 'sectionTitle', margin: [0, 10, 0, 4] };
const TABLE_HEADER_STYLE = { bold: true, fillColor: '#1AAE9F', color: '#FFFFFF' };
const BAND_FILL = '#E9EBEC';
const DISCOUNT_FILL = '#CFE8E4';

function renderActivityTable(title: string, table: BillerActivityTableData): PdfContentNode[] {
  const body = [
    [
      { text: 'Fecha', style: TABLE_HEADER_STYLE },
      { text: 'Hora', style: TABLE_HEADER_STYLE },
      { text: 'Concepto', style: TABLE_HEADER_STYLE },
      { text: 'Importe', style: TABLE_HEADER_STYLE },
      { text: 'Descuento', style: TABLE_HEADER_STYLE, fillColor: DISCOUNT_FILL },
    ],
    ...table.rows.map((row) => [
      row.date,
      row.time,
      row.concept,
      row.amount,
      { text: row.discount, fillColor: DISCOUNT_FILL },
    ]),
    [
      { text: 'TOTAL', colSpan: 3, bold: true },
      {},
      {},
      { text: table.totalAmount, bold: true },
      { text: table.totalDiscount, bold: true, fillColor: DISCOUNT_FILL },
    ],
  ];

  return [
    { text: title, margin: [0, 8, 0, 4] },
    { table: { headerRows: 1, widths: ['auto', 'auto', '*', 'auto', 'auto'], body } },
  ];
}

function renderDeviceSection(section: BillerDeviceSectionData): PdfContentNode[] {
  const content: PdfContentNode[] = [
    { text: `DETALLE DISPOSITIVO ${section.deviceId}`, ...SECTION_TITLE_STYLE },
  ];
  if (section.transitTable)
    content.push(...renderActivityTable('Peajes autopistas', section.transitTable));
  if (section.parkingServiceTable) {
    content.push(...renderActivityTable('Parkings / Zona regulada', section.parkingServiceTable));
  }
  if (section.otherServiceTable)
    content.push(...renderActivityTable('Otros servicios', section.otherServiceTable));
  return content;
}

/**
 * Composes the full invoice document (PRD 4b) into the PDF port's engine-neutral definition. Every
 * fact printed comes from `billerBuildXxx`/`billerComposeInvoiceDetail` — this function's only job
 * is arranging that already-validated data into content nodes, so it is deliberately the LEAST
 * tested unit of the change (design D10): its correctness is proven by the data-level specs plus
 * the adapter's own end-to-end `%PDF` render.
 */
export function billerComposeInvoiceDocument(
  input: BillerInvoiceDocumentInput,
): PdfDocumentDefinition {
  const customerBlock = billerBuildCustomerBlock(input.customer);
  const invoiceBlock = billerBuildInvoiceBlock(input.invoice);
  const summaryRows = billerBuildSummaryRows(input.lines);
  const totals = billerBuildTotalsBlock(input.invoice, input.lines);
  const detail = billerComposeInvoiceDetail(input.devices, input.transits, input.services);

  const pageOne: PdfContentNode[] = [
    { text: 'Datos del cliente', ...SECTION_TITLE_STYLE, fillColor: '#1AAE9F', color: '#FFFFFF' },
    {
      columns: [
        {
          table: {
            widths: ['auto', '*'],
            body: [
              ['Titular', customerBlock.holder],
              ['CIF/NIF', customerBlock.taxId],
              ['Dirección', `${customerBlock.addressLine1}\n${customerBlock.addressLine2}`],
              ['Domiciliación bancaria', customerBlock.maskedAccount],
            ].map((row) => row.map((cell) => ({ text: cell, fillColor: BAND_FILL }))),
          },
        },
        {
          stack: [
            { text: customerBlock.customerId, alignment: 'right' },
            { text: customerBlock.mailingLines.join('\n'), alignment: 'center' },
          ],
        },
      ],
    },
    {
      text: 'Información de la factura',
      ...SECTION_TITLE_STYLE,
      fillColor: '#1AAE9F',
      color: '#FFFFFF',
    },
    {
      columns: [
        {
          table: {
            widths: ['auto', '*'],
            body: [
              ['Número Factura', invoiceBlock.number],
              ['Fecha emisión', invoiceBlock.issuedAt],
              ['Periodo Facturación', `${invoiceBlock.periodStart} - ${invoiceBlock.periodEnd}`],
              ['Fecha Vencimiento', invoiceBlock.dueDate],
            ].map((row) => row.map((cell) => ({ text: cell, fillColor: BAND_FILL }))),
          },
        },
        {
          text: `TOTAL FACTURA: ${invoiceBlock.total}`,
          bold: true,
          color: '#1AAE9F',
          alignment: 'right',
        },
      ],
    },
    { text: 'RESUMEN FACTURA', ...SECTION_TITLE_STYLE },
    {
      table: {
        headerRows: 1,
        widths: ['*', 'auto', 'auto'],
        body: [
          [
            { text: '', style: TABLE_HEADER_STYLE },
            { text: 'Nº dispositivos', style: TABLE_HEADER_STYLE },
            { text: 'Importe', style: TABLE_HEADER_STYLE },
          ],
          ...summaryRows.map((row) => [
            { text: row.concept, fillColor: BAND_FILL },
            { text: row.deviceCountLabel, fillColor: BAND_FILL },
            { text: row.amount, fillColor: BAND_FILL },
          ]),
        ],
      },
    },
    { text: `Total ( antes de impuestos ): ${totals.baseAmount}` },
    { text: `${totals.taxLabel}: ${totals.taxAmount}` },
    { text: `TOTAL FACTURA: ${totals.total}`, bold: true, fillColor: BAND_FILL },
    { text: `TOTAL A PAGAR: ${totals.total}`, bold: true, fillColor: BAND_FILL },
  ];

  const hasDetail = detail.deviceSections.length > 0 || detail.customerLevelSection !== null;
  const detailContent: PdfContentNode[] = hasDetail
    ? [
        ...(detail.hasDeviceList
          ? [{ text: `Dispositivos: ${detail.deviceIds.join(' ')}`, bold: true, color: '#1AAE9F' }]
          : []),
        ...detail.deviceSections.flatMap(renderDeviceSection),
        ...(detail.customerLevelSection
          ? [
              {
                text: detail.hasDeviceList ? 'Otros consumos' : 'DETALLE SERVICIOS',
                ...SECTION_TITLE_STYLE,
              },
              ...(detail.customerLevelSection.parkingServiceTable
                ? renderActivityTable(
                    'Parkings / Zona regulada',
                    detail.customerLevelSection.parkingServiceTable,
                  )
                : []),
              ...(detail.customerLevelSection.otherServiceTable
                ? renderActivityTable(
                    'Otros servicios',
                    detail.customerLevelSection.otherServiceTable,
                  )
                : []),
            ]
          : []),
      ]
    : [];

  const content = hasDetail
    ? [...pageOne, { text: '', pageBreak: 'before' as const }, ...detailContent]
    : pageOne;

  return {
    content,
    images: { [BILLER_INVOICE_DOCUMENT_LOGO_ASSET_NAME]: BILLER_INVOICE_DOCUMENT_LOGO_ASSET_PATH },
    header: billerBuildPageHeader,
    footer: billerBuildPageFooter,
  };
}
