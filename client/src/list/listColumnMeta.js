/** Primary document date field per list entity (table filter + sort). */
export const ENTITY_DOCUMENT_DATE_FIELD = {
    quotations: "quoteDate",
    invoices: "invoiceDate",
    cashinvoices: "invoiceDate",
    proformainvoices: "invoiceDate",
    challans: "challanDate",
    purchases: "purchaseDate",
    paymentsreceived: "paymentDate",
    paymentsmade: "paymentDate",
    expenses: "expenseDate",
    workorders: "startDate",
    leads: "recivedDate",
};

export const getDocumentDateField = (entity) =>
    ENTITY_DOCUMENT_DATE_FIELD[entity] || null;

export const isTableFilterColumn = (entity, columnKey) => {
    if (columnKey === "no") return true;
    if (getDocumentDateField(entity) === columnKey) return true;
    if (["customers", "vendors"].includes(entity) && columnKey === "name") {
        return true;
    }
    if (columnKey === "customer" || columnKey === "vendor") return true;
    return false;
};

export const isTableSortColumn = (entity, columnKey) => {
    if (columnKey === "no") return true;
    return getDocumentDateField(entity) === columnKey;
};

export const isNumericTableFilterColumn = (entity, columnKey) =>
    columnKey === "no";