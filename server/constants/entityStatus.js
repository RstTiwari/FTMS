export const QUOTATION_STATUSES = [
    "DRAFT",
    "SEND_TO_CLIENT",
    "FINALIZED",
];

export const INVOICE_STATUSES = [
    "DRAFT",
    "SENT_TO_CLIENT",
    "PARTIALLY_RECEIVED",
    "FULL_RECEIVED",
    "CANCELLED",
];

/** Legacy values still allowed when reading / normalizing, not offered in UI */
export const QUOTATION_LEGACY_STATUSES = ["SEND", "ON_HOLD", "ON HOLD"];
export const INVOICE_LEGACY_STATUSES = ["SEND", "ON_HOLD"];

export const STATUS_BY_ENTITY = {
    quotations: QUOTATION_STATUSES,
    invoices: INVOICE_STATUSES,
    cashinvoices: INVOICE_STATUSES,
    proformainvoices: INVOICE_STATUSES,
};

export const normalizeQuotationStatus = (status) => {
    if (status === "SEND") return "SEND_TO_CLIENT";
    if (status === "ON HOLD") return "ON_HOLD";
    return status;
};

export const normalizeInvoiceStatus = (status) => {
    if (status === "SEND") return "SENT_TO_CLIENT";
    return status;
};

export const isAllowedStatus = (entity, status) => {
    const list = STATUS_BY_ENTITY[entity];
    if (!list) return false;
    if (list.includes(status)) return true;
    if (entity === "quotations" && QUOTATION_LEGACY_STATUSES.includes(status)) {
        return true;
    }
    if (entity === "invoices" && INVOICE_LEGACY_STATUSES.includes(status)) {
        return true;
    }
    if (
        (entity === "cashinvoices" || entity === "proformainvoices") &&
        INVOICE_LEGACY_STATUSES.includes(status)
    ) {
        return true;
    }
    return false;
};