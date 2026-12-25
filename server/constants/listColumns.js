const col = (key, label, defaultVisible = true, locked = false) => ({
    key,
    label,
    defaultVisible,
    locked,
});

export const LIST_COLUMNS = {
    customers: [
        col("name", "Company Name", true, true),
        col("contactPerson", "Contact Person"),
        col("phone", "Phone"),
        col("email", "Email"),
        col("gstNo", "GST No", false),
        col("panNo", "PAN No", false),
        col("alternateEmail", "Alternate Email", false),
        col("advanceAmount", "Advance Amount", false),
        col("billingCity", "Billing City", false),
        col("createdAt", "Created On", false),
    ],
    vendors: [
        col("name", "Vendor Name", true, true),
        col("contactPerson", "Contact Person", false),
        col("phone", "Phone"),
        col("email", "Email"),
        col("gstNo", "GST No"),
        col("panNo", "PAN No"),
        col("advanceAmount", "Advance Amount", false),
        col("createdAt", "Created On", false),
    ],
    products: [
        col("name", "Product Name", true, true),
        col("code", "Product Code"),
        col("image", "Image"),
        col("rate", "Rate"),
        col("purchaseRate", "Purchase Rate", false),
        col("hsnCode", "HSN", false),
        col("itemType", "Type", false),
        col("description", "Description", false),
        col("createdAt", "Created On", false),
    ],
    quotations: [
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
    ],
    invoices: [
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
    ],
    cashinvoices: [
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
    ],
    challans: [
        col("no", "#No", true, true),
        col("deliveredTo", "Delivered To", true, true),
        col("challanDate", "Date"),
        col("status", "Status"),
        col("challanType", "Type", false),
        col("vehicleNo", "Vehicle No", false),
        col("grossTotal", "Gross Total", false),
        col("createdAt", "Created On", false),
    ],
    purchases: [
        col("no", "#No", true, true),
        col("vendor", "Vendor", true, true),
        col("purchaseDate", "Date"),
        col("deliveryDate", "Delivery Date", false),
        col("status", "Status"),
        col("grossTotal", "Gross Total"),
        col("taxAmount", "Tax Amount", false),
        col("grandTotal", "Grand Total"),
        col("createdAt", "Created On", false),
    ],
    paymentsreceived: [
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
    ],
    paymentsmade: [
        col("no", "#No", true, true),
        col("vendor", "Vendor", true, true),
        col("paymentDate", "Date"),
        col("amount", "Amount"),
        col("bank", "Bank"),
        col("paymentMode", "Payment Mode"),
        col("ref", "Reference", false),
        col("note", "Note"),
        col("createdAt", "Created On", false),
    ],
    expenses: [
        col("expenseDate", "Date"),
        col("no", "#No", true, true),
        col("categoryName", "Category", true, true),
        col("amount", "Amount"),
        col("bank", "Bank"),
        col("note", "Note"),
        col("customer", "Customer", false),
        col("createdAt", "Created On", false),
    ],
    workorders: [
        col("no", "#No", true, true),
        col("type", "Work Order Type", true, true),
        col("startDate", "Start Date"),
        col("dueDate", "Due Date"),
        col("status", "Status"),
        col("incharge", "Incharge", false),
        col("quotationNo", "Quotation No", false),
        col("createdAt", "Created On", false),
    ],
    user: [
        col("name", "Name", true, true),
        col("email", "Email"),
        col("role", "Role"),
        col("status", "Status"),
        col("created", "Created On", false),
    ],
    leads: [
        col("source", "Source", true, true),
        col("customer", "Customer", true, true),
        col("recivedDate", "Received Date"),
        col("status", "Status"),
    ],
};

export const getListColumnCatalog = (entity) => LIST_COLUMNS[entity] || [];

export const mergeListColumnPreferences = (entity, saved = []) => {
    const catalog = getListColumnCatalog(entity);
    const savedMap = new Map(
        (saved || []).map((item) => [item.value || item.key, item])
    );

    return catalog.map((column) => {
        const existing = savedMap.get(column.key);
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
            visible,
            status: visible,
        };
    });
};
