const col = (key, label, defaultVisible = true, locked = false, group) => ({
    key,
    label,
    defaultVisible,
    locked,
    ...(group ? { group } : {}),
});

const TRACKING = "tracking";

/** Standard amount columns stay in the main Columns list, not only under tracking. */
const AMOUNT_LIST_KEYS = new Set([
    "grandTotal",
    "grossTotal",
    "taxAmount",
    "balance",
    "amount",
    "paymentReceived",
    "advanceAmount",
]);

/** Bump when list column keys/labels/order change — triggers tenant preference resync. */
export const LIST_CATALOG_VERSION = 4;

export const normalizeListColumnEntity = (entity) => {
    if (entity === "salereturns") return "invoices";
    if (entity === "purchaseorders") return "purchases";
    return entity;
};

/** Primary document date per entity — used for table column search/sort on the server. */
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

const withTracking = (columns, extraTrackingKeys = []) => {
    const keys = new Set(columns.map((item) => item.key));
    const next = columns.map((item) => {
        if (item.group || AMOUNT_LIST_KEYS.has(item.key)) {
            return item;
        }
        if (
            !["createdAt", "updatedAt", "status", ...extraTrackingKeys].includes(
                item.key
            )
        ) {
            return item;
        }
        return { ...item, group: TRACKING };
    });
    if (!keys.has("updatedAt")) {
        next.push(
            col("updatedAt", "Last Updated", false, false, TRACKING)
        );
    }
    return next;
};

export const LIST_COLUMNS = {
    customers: withTracking([
        col("name", "Party Name", true, true),
        col("balance", "Amount", true),
        col("type", "Type"),
        col("contactPerson", "Contact Person"),
        col("phone", "Phone"),
        col("email", "Email"),
        col("gstNo", "GST No", false),
        col("panNo", "PAN No", false),
        col("alternateEmail", "Alternate Email", false),
        col("advanceAmount", "Advance Amount", false),
        col("billingCity", "Billing City", false),
        col("createdAt", "Created On", false),
    ]),
    vendors: withTracking([
        col("name", "Vendor Name", true, true),
        col("contactPerson", "Contact Person", false),
        col("phone", "Phone"),
        col("email", "Email"),
        col("gstNo", "GST No"),
        col("panNo", "PAN No"),
        col("advanceAmount", "Advance Amount", false),
        col("createdAt", "Created On", false),
    ]),
    products: withTracking([
        col("name", "Product Name", true, true),
        col("code", "Product Code"),
        col("image", "Image"),
        col("rate", "Rate"),
        col("purchaseRate", "Purchase Rate", false),
        col("hsnCode", "HSN", false),
        col("itemType", "Type", false),
        col("description", "Description", false),
        col("createdAt", "Created On", false),
    ]),
    quotations: withTracking([
        col("no", "#No", true, true),
        col("customer", "Customer", true, true),
        col("quoteDate", "Quote Date"),
        col("expiryDate", "Due Date"),
        col("status", "Status"),
        col("grossTotal", "Gross Total"),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("type", "Type", false),
        col("salesPerson", "Sales Person", false),
        col("createdAt", "Created On", false),
    ]),
    invoices: withTracking([
        col("invoiceDate", "Date", true, true),
        col("no", "Invoice No", true, true),
        col("quotationNo", "Quote / Proforma No"),
        col("customer", "Party Name", true, true),
        col("transaction", "Transaction"),
        col("grossTotal", "Gross Total", false),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("balance", "Balance"),
        col("status", "Status", false),
        col("dueDate", "Due Date", false),
        col("bank", "Bank", false),
        col("paymentReceived", "Received", false),
        col("type", "Type", false),
        col("vehicleNo", "Vehicle No", false),
        col("createdAt", "Created On", false),
    ], ["balance", "paymentReceived"]),
    cashinvoices: withTracking([
        col("no", "#No", true, true),
        col("customer", "Customer", true, true),
        col("invoiceDate", "Invoice Date"),
        col("dueDate", "Due Date"),
        col("status", "Status"),
        col("bank", "Bank"),
        col("grossTotal", "Gross Total"),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("paymentReceived", "Payment Received", false),
        col("type", "Type", false),
        col("vehicleNo", "Vehicle No", false),
        col("createdAt", "Created On", false),
    ], ["paymentReceived"]),
    proformainvoices: withTracking([
        col("no", "#No", true, true),
        col("customer", "Customer", true, true),
        col("invoiceDate", "Invoice Date"),
        col("dueDate", "Due Date"),
        col("status", "Status"),
        col("grossTotal", "Gross Total"),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("paymentReceived", "Payment Received", false),
        col("type", "Type", false),
        col("vehicleNo", "Vehicle No", false),
        col("createdAt", "Created On", false),
    ], ["paymentReceived"]),
    challans: withTracking([
        col("no", "#No", true, true),
        col("deliveredTo", "Delivered To", true, true),
        col("challanDate", "Date"),
        col("status", "Status"),
        col("challanType", "Type", false),
        col("vehicleNo", "Vehicle No", false),
        col("grossTotal", "Gross Total", false),
        col("createdAt", "Created On", false),
    ]),
    purchases: withTracking([
        col("no", "#No", true, true),
        col("vendor", "Vendor", true, true),
        col("purchaseDate", "Date"),
        col("deliveryDate", "Delivery Date", false),
        col("status", "Status"),
        col("grossTotal", "Gross Total"),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("createdAt", "Created On", false),
    ]),
    paymentsreceived: withTracking([
        col("no", "#No", true, true),
        col("customer", "Customer", true, true),
        col("paymentDate", "Date"),
        col("amount", "Amount"),
        col("bank", "Bank"),
        col("paymentMode", "Payment Mode"),
        col("paymentType", "Payment Type", false),
        col("ref", "Reference", false),
        col("quoteNo", "Invoice No", false),
        col("note", "Note"),
        col("createdAt", "Created On", false),
    ]),
    paymentsmade: withTracking([
        col("no", "#No", true, true),
        col("vendor", "Vendor", true, true),
        col("paymentDate", "Date"),
        col("amount", "Amount"),
        col("bank", "Bank"),
        col("paymentMode", "Payment Mode"),
        col("ref", "Reference", false),
        col("note", "Note"),
        col("createdAt", "Created On", false),
    ]),
    expenses: withTracking([
        col("expenseDate", "Date"),
        col("no", "#No", true, true),
        col("categoryName", "Category", true, true),
        col("amount", "Amount"),
        col("bank", "Bank"),
        col("note", "Note"),
        col("customer", "Customer", false),
        col("createdAt", "Created On", false),
    ]),
    workorders: withTracking([
        col("no", "#No", true, true),
        col("type", "Work Order Type", true, true),
        col("startDate", "Start Date"),
        col("dueDate", "Due Date"),
        col("status", "Status"),
        col("incharge", "Incharge", false),
        col("quotationNo", "Quotation No", false),
        col("createdAt", "Created On", false),
    ]),
    user: [
        col("name", "Name", true, true),
        col("email", "Email"),
        col("role", "Role"),
        col("status", "Status"),
        col("created", "Created On", false),
    ],
    leads: withTracking([
        col("source", "Source", true, true),
        col("customer", "Customer", true, true),
        col("recivedDate", "Received Date"),
        col("status", "Status"),
    ]),
};

export const getListColumnCatalog = (entity) =>
    LIST_COLUMNS[normalizeListColumnEntity(entity)] || [];

export const resolveListSort = (
    entity,
    sortField,
    sortOrder,
    hasColumnFilter = false
) => {
    const catalogEntity =
        entity === "salereturns"
            ? "invoices"
            : entity === "purchaseorders"
              ? "purchases"
              : entity;
    const dateField = ENTITY_DOCUMENT_DATE_FIELD[catalogEntity];
    const allowed = new Set(["no", dateField].filter(Boolean));
    if (
        sortField &&
        allowed.has(sortField) &&
        (sortOrder === "ascend" || sortOrder === "descend")
    ) {
        const dir = sortOrder === "ascend" ? 1 : -1;
        return { [sortField]: dir, _id: dir };
    }
    if (hasColumnFilter) return { createdAt: -1, _id: -1 };
    if (entity === "invoices" || entity === "salereturns") {
        return { invoiceDate: -1, _id: -1 };
    }
    return { _id: -1 };
};

export const mergeListColumnPreferences = (entity, saved = []) => {
    const catalog = getListColumnCatalog(entity);
    const savedMap = new Map(
        (saved || []).map((item) => [item.value || item.key || item.column, item])
    );
    const legacyAmount = savedMap.get("amount");

    return catalog.map((column) => {
        const existing =
            savedMap.get(column.key) ||
            (column.key === "grandTotal" && legacyAmount ? legacyAmount : null);
        const visible = column.locked
            ? true
            : existing
              ? Boolean(existing.status ?? existing.visible)
              : column.defaultVisible;

        return {
            key: column.key,
            value: column.key,
            label: column.label,
            locked: column.locked,
            defaultVisible: column.defaultVisible,
            group: column.group || null,
            visible,
            status: visible,
        };
    });
};
