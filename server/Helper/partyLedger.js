import checkDbForEntity from "./databaseSelector.js";
import { openingSigned } from "./partyBalance.js";

const money = (value) => Number(value || 0);

const voucherNo = (row) =>
    `${row?.prefix || ""}${row?.no ?? ""}${row?.suffix || ""}`;

const inRange = (date, start, end) => {
    const value = new Date(date || 0);
    return value >= start && value <= end;
};

const beforeStart = (date, start) => new Date(date || 0) < start;

export const buildBothPartyLedger = async ({
    tenantId,
    party,
    organization,
    start,
    end,
    period,
}) => {
    const id = party._id;
    const [invoices, cashInvoices, paymentsIn, purchases, paymentsOut] =
        await Promise.all([
            checkDbForEntity("invoices")
                .find({ tenantId, customer: id })
                .select("invoiceDate grandTotal prefix no suffix type")
                .lean(),
            checkDbForEntity("cashinvoices")
                .find({ tenantId, customer: id })
                .select("invoiceDate grandTotal prefix no suffix type")
                .lean(),
            checkDbForEntity("paymentsreceived")
                .find({ tenantId, customer: id })
                .select("paymentDate amount prefix no suffix")
                .lean(),
            checkDbForEntity("purchases")
                .find({ tenantId, vendor: id })
                .select("purchaseDate grandTotal prefix no suffix")
                .lean(),
            checkDbForEntity("paymentsmade")
                .find({ tenantId, vendor: id })
                .select("paymentDate amount prefix no suffix")
                .lean(),
        ]);

    const entries = [
        ...invoices.map((row) => {
            const amount = Math.abs(money(row.grandTotal));
            const isReturn = row.type === "SALE RETURN";
            return {
                _id: row._id,
                date: new Date(row.invoiceDate),
                voucherType: isReturn ? "Sale Return" : "Sales",
                voucherNo: voucherNo(row),
                particulars: isReturn ? "By SALE RETURN" : "To SALES",
                debit: isReturn ? 0 : amount,
                credit: isReturn ? amount : 0,
            };
        }),
        ...cashInvoices.map((row) => {
            const amount = Math.abs(money(row.grandTotal));
            const isReturn = row.type === "SALE RETURN";
            return {
                _id: row._id,
                date: new Date(row.invoiceDate),
                voucherType: isReturn ? "Sale Return" : "Cash Sale",
                voucherNo: voucherNo(row),
                particulars: isReturn ? "By SALE RETURN" : "To SALES",
                debit: isReturn ? 0 : amount,
                credit: isReturn ? amount : 0,
            };
        }),
        ...paymentsIn.map((row) => ({
            _id: row._id,
            date: new Date(row.paymentDate),
            voucherType: "Receipt",
            voucherNo: voucherNo(row),
            particulars: "By BANK",
            debit: 0,
            credit: money(row.amount),
        })),
        ...purchases.map((row) => ({
            _id: row._id,
            date: new Date(row.purchaseDate),
            voucherType: "Purchase",
            voucherNo: voucherNo(row),
            particulars: "By PURCHASE",
            debit: 0,
            credit: money(row.grandTotal),
        })),
        ...paymentsOut.map((row) => ({
            _id: row._id,
            date: new Date(row.paymentDate),
            voucherType: "Payment",
            voucherNo: voucherNo(row),
            particulars: "To BANK",
            debit: money(row.amount),
            credit: 0,
        })),
    ];

    const openingNet =
        openingSigned(party) +
        entries
            .filter((item) => beforeStart(item.date, start))
            .reduce((sum, item) => sum + item.debit - item.credit, 0);

    const current = entries
        .filter((item) => inRange(item.date, start, end))
        .sort((a, b) => a.date - b.date);

    let runningBalance = openingNet;
    const data = [
        {
            _id: "opening-balance",
            date: start,
            voucherType: "",
            voucherNo: "-",
            particulars: "Opening Balance",
            debit: openingNet > 0 ? openingNet : 0,
            credit: openingNet < 0 ? Math.abs(openingNet) : 0,
            balance: runningBalance,
        },
    ];

    current.forEach((item) => {
        runningBalance += item.debit - item.credit;
        data.push({ ...item, balance: runningBalance });
    });

    return {
        type: "customers",
        partyData: party,
        organization,
        startOfPeriod: start,
        endOfPeriod: end,
        period: period || null,
        openingBalance: openingNet,
        totalDebit: current.reduce((sum, item) => sum + item.debit, 0),
        totalCredit: current.reduce((sum, item) => sum + item.credit, 0),
        closingBalance: runningBalance,
        data,
    };
};
