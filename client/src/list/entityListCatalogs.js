/** Master list column definitions (mirrors server listColumns.js). */

const col = (key, label, defaultVisible = true, locked = false, group) => ({
    key,
    value: key,
    label,
    locked,
    defaultVisible,
    visible: defaultVisible,
    status: defaultVisible,
    ...(group ? { group } : {}),
});

const INVOICE_LIST_CATALOG = [
    col("invoiceDate", "Date", true, true),
    col("no", "Invoice No", true, true),
    col("quotationNo", "Quote / Proforma No"),
    col("customer", "Party Name", true, true),
    col("transaction", "Transaction"),
    col("grossTotal", "Gross Total", false),
    col("taxAmount", "Tax Amount", false),
    col("grandTotal", "Grand Total"),
    col("balance", "Balance"),
    col("status", "Status", false, false, "tracking"),
    col("dueDate", "Due Date", false),
    col("bank", "Bank", false),
    col("paymentReceived", "Received", false),
    col("type", "Type", false),
    col("vehicleNo", "Vehicle No", false),
    col("createdAt", "Created On", false, false, "tracking"),
    col("updatedAt", "Last Updated", false, false, "tracking"),
];

export const ENTITY_LIST_CATALOGS = {
    invoices: INVOICE_LIST_CATALOG,
    salereturns: INVOICE_LIST_CATALOG,
};

const catalogEntityKey = (entity) =>
    entity === "salereturns" ? "invoices" : entity;

export const reconcileListColumnOptions = (entity, apiColumns = []) => {
    const catalog = ENTITY_LIST_CATALOGS[catalogEntityKey(entity)];
    const apiList = Array.isArray(apiColumns) ? apiColumns : [];

    if (!catalog) {
        return apiList.map((col) => ({
            ...col,
            key: col.key || col.value,
            value: col.value || col.key,
            label: col.label || col.key || col.value || "Column",
            visible: Boolean(col.visible ?? col.status ?? col.defaultVisible),
            status: Boolean(col.visible ?? col.status ?? col.defaultVisible),
        }));
    }

    const apiByKey = new Map();
    apiList.forEach((col) => {
        const key = col.key || col.value;
        if (key) apiByKey.set(key, col);
    });

    return catalog.map((def) => {
        const fromApi = apiByKey.get(def.key);
        const visible = def.locked
            ? true
            : fromApi != null
              ? Boolean(fromApi.visible ?? fromApi.status)
              : def.defaultVisible;

        return {
            ...def,
            key: def.key,
            value: def.key,
            label: def.label,
            visible,
            status: visible,
            group: fromApi?.group ?? def.group ?? null,
        };
    });
};