import dayjs from "dayjs";

const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

const escapeHtml = (value) =>
    String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const DATE_KEYS = new Set([
    "invoiceDate",
    "quoteDate",
    "expiryDate",
    "dueDate",
    "challanDate",
    "purchaseDate",
    "deliveryDate",
    "paymentDate",
    "expenseDate",
    "startDate",
    "createdAt",
    "recivedDate",
]);

const AMOUNT_KEYS = new Set([
    "grossTotal",
    "taxAmount",
    "grandTotal",
    "amount",
    "rate",
    "purchaseRate",
    "paymentReceived",
    "advanceAmount",
    "balance",
]);

export const REPORT_TITLES = {
    invoices: "Sale Report",
    cashinvoices: "Cash Invoice Report",
    proformainvoices: "Proforma Invoice Report",
    quotations: "Estimate Report",
    challans: "Delivery Challan Report",
    purchases: "Purchase Report",
    paymentsreceived: "Payment-In Report",
    paymentsmade: "Payment-Out Report",
    expenses: "Expense Report",
    workorders: "Work Order Report",
};

export const getReportTitle = (entity) =>
    REPORT_TITLES[entity] || `${entity} Report`;

export const getReportColumns = (columnOptions = [], visibleKeys = []) => {
    const visible = new Set(
        visibleKeys.length
            ? visibleKeys
            : columnOptions
                  .filter((col) => col.visible || col.locked)
                  .map((col) => col.key)
    );
    return columnOptions.filter(
        (col) => visible.has(col.key) && col.key !== "image"
    );
};

const formatDate = (value) => {
    if (!value) return "";
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed.format("DD/MM/YYYY") : String(value);
};

const docNo = (row) =>
    `${row.prefix || ""}${row.no ?? ""}${row.suffix || ""}`.trim();

export const getReportCellValue = (entity, row, key) => {
    if (key === "no") return docNo(row);
    if (key === "customer") {
        return row.customer?.name || row.temCustomerName || "";
    }
    if (key === "vendor") return row.vendor?.name || "";
    if (key === "deliveredTo") return row.delivery?.to || "";
    if (key === "transaction") return row.type || "Sale";
    if (key === "paymentType") {
        return entity === "paymentsreceived"
            ? row.paymentType || ""
            : row.bank || "Cash";
    }
    if (key === "balance") {
        const total = Number(row.grandTotal || 0);
        const received = Number(
            entity === "purchases" ? row.paymentMaded || 0 : row.paymentReceived || 0
        );
        return money(total - received);
    }
    if (key === "status") {
        if (entity === "user") return row.removed ? "Inactive" : "Active";
        return row.status || "";
    }
    if (key === "billingCity") return row.billingAddress?.city || "";
    if (DATE_KEYS.has(key)) return formatDate(row[key]);
    if (AMOUNT_KEYS.has(key)) return money(row[key]);

    const value = row[key];
    if (value && typeof value === "object") {
        return value.name || value.label || "";
    }
    return value ?? "";
};

export const buildReportTable = (entity, rows = [], columns = []) =>
    rows.map((row) =>
        columns.map((col) => getReportCellValue(entity, row, col.key))
    );

const totalAmount = (rows = []) =>
    rows.reduce(
        (sum, row) => sum + Number(row.grandTotal || row.amount || 0),
        0
    );

export const downloadExcelReport = ({
    entity,
    rows,
    columns,
    fromDate,
    toDate,
    companyName,
    phone,
}) => {
    const reportColumns = columns || [];
    const tableRows = buildReportTable(entity, rows, reportColumns);
    const title = getReportTitle(entity);
    const header = reportColumns
        .map((col) => `<th>${escapeHtml(col.label)}</th>`)
        .join("");
    const body = tableRows
        .map(
            (cells) =>
                `<tr>${cells
                    .map((cell) => `<td>${escapeHtml(cell)}</td>`)
                    .join("")}</tr>`
        )
        .join("");

    const html = `
        <html>
            <head><meta charset="UTF-8" /></head>
            <body>
                <h2>${escapeHtml(companyName || "")}</h2>
                ${phone ? `<div>Phone no: ${escapeHtml(phone)}</div>` : ""}
                <h3>${escapeHtml(title)}</h3>
                <div>Duration: From ${escapeHtml(fromDate)} to ${escapeHtml(toDate)}</div>
                <table border="1" cellspacing="0" cellpadding="4">
                    <tr>${header}</tr>
                    ${body}
                </table>
                <h3>Total: ₹ ${money(totalAmount(rows))}</h3>
                <div>Generated on ${dayjs().format("DD MMM, YYYY [at] h:mm a")}</div>
            </body>
        </html>`;

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/\s+/g, "-")}.xls`;
    link.click();
    URL.revokeObjectURL(url);
};

export { money as formatReportMoney, totalAmount as reportTotalAmount };
