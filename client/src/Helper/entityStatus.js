const QUOTATION_STATUS_OPTIONS = [
    { value: "DRAFT", label: "Draft" },
    { value: "SEND_TO_CLIENT", label: "Send to Client" },
    { value: "FINALIZED", label: "Finalize" },
];

const INVOICE_STATUS_OPTIONS = [
    { value: "DRAFT", label: "Draft" },
    { value: "SENT_TO_CLIENT", label: "Sent to Client" },
    { value: "PARTIALLY_RECEIVED", label: "Partially Paid" },
    { value: "FULL_RECEIVED", label: "Fully Paid" },
    { value: "CANCELLED", label: "Cancelled" },
];

export const getStatusOptions = (entity) => {
    if (entity === "quotations") return QUOTATION_STATUS_OPTIONS;
    if (entity === "invoices" || entity === "cashinvoices" || entity === "proformainvoices") {
        return INVOICE_STATUS_OPTIONS;
    }
    return [];
};

export const getStatusLabel = (entity, value) => {
    const normalized = normalizeStatusValue(entity, value);
    const options = getStatusOptions(entity);
    return options.find((o) => o.value === normalized)?.label || normalized;
};

/** Button fill + text color (no border) */
export const getStatusButtonColors = (status) => {
    const colors = {
        DRAFT: { background: "#bae0ff", color: "#0958d9" },
        SEND_TO_CLIENT: { background: "#fff566", color: "#876800" },
        SENT_TO_CLIENT: { background: "#fff566", color: "#876800" },
        FINALIZED: { background: "#b7eb8f", color: "#135200" },
        PARTIALLY_RECEIVED: { background: "#fff566", color: "#876800" },
        FULL_RECEIVED: { background: "#b7eb8f", color: "#135200" },
        CANCELLED: { background: "#f0f0f0", color: "#595959" },
    };
    return colors[status] || { background: "#bae0ff", color: "#0958d9" };
};

/** Map legacy DB values to select value (display only) */
export const normalizeStatusValue = (entity, status) => {
    if (!status) return undefined;
    if (entity === "quotations") {
        if (status === "SEND") return "SEND_TO_CLIENT";
        return status;
    }
    if (entity === "invoices" || entity === "cashinvoices" || entity === "proformainvoices") {
        if (status === "SEND") return "SENT_TO_CLIENT";
        return status;
    }
    return status;
};

export const statusSelectEntities = ["quotations", "invoices", "cashinvoices", "proformainvoices"];