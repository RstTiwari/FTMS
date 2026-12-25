export const DATE_FIELD_BY_ENTITY = {
    invoices: "invoiceDate",
    salereturns: "invoiceDate",
    purchaseorders: "purchaseDate",
    cashinvoices: "invoiceDate",
    proformainvoices: "invoiceDate",
    quotations: "quoteDate",
    challans: "challanDate",
    purchases: "purchaseDate",
    paymentsreceived: "paymentDate",
    paymentsmade: "paymentDate",
    expenses: "expenseDate",
    workorders: "startDate",
    leads: "createdAt",
    customers: "createdAt",
    vendors: "createdAt",
    products: "createdAt",
    user: "created",
};

export const applyDateRange = (query, entity, fromDate, toDate) => {
    if (!fromDate && !toDate) return query;
    const field = DATE_FIELD_BY_ENTITY[entity] || "createdAt";
    const range = {};
    if (fromDate) {
        const start = new Date(fromDate);
        start.setHours(0, 0, 0, 0);
        range.$gte = start;
    }
    if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        range.$lte = end;
    }
    query[field] = range;
    return query;
};

export const previousMonthRange = (fromDate) => {
    const anchor = fromDate ? new Date(fromDate) : new Date();
    const start = new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1);
    const end = new Date(anchor.getFullYear(), anchor.getMonth(), 0);
    const pad = (value) => String(value).padStart(2, "0");
    const toStamp = (date) =>
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return { fromDate: toStamp(start), toDate: toStamp(end) };
};

export const withMonthChange = (summary, previousTotal = 0) => {
    const current = Number(summary?.total) || 0;
    const previous = Number(previousTotal) || 0;
    let changePercent = 0;
    if (previous === 0) {
        changePercent = current > 0 ? 100 : 0;
    } else {
        changePercent = Math.round(((current - previous) / previous) * 100);
    }
    return {
        ...summary,
        previousTotal: previous,
        changePercent,
    };
};

export const summarizeList = (entity, rows = []) => {
    const sum = (key) =>
        rows.reduce((total, row) => total + (Number(row?.[key]) || 0), 0);

    if (
        [
            "invoices",
            "cashinvoices",
            "proformainvoices",
            "quotations",
            "purchases",
            "purchaseorders",
            "salereturns",
        ].includes(entity)
    ) {
        const total = sum("grandTotal");
        const received = sum(
            entity === "purchases" || entity === "purchaseorders"
                ? "paymentMaded"
                : "paymentReceived"
        );
        return {
            total,
            received,
            balance: total - received,
            count: rows.length,
        };
    }

    if (entity === "challans") {
        const total = sum("grossTotal");
        return { total, received: 0, balance: total, count: rows.length };
    }

    if (["paymentsreceived", "paymentsmade", "expenses"].includes(entity)) {
        const total = sum("amount");
        return { total, received: total, balance: 0, count: rows.length };
    }

    return { total: 0, received: 0, balance: 0, count: rows.length };
};
