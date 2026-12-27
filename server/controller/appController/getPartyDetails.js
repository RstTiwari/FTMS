import checkDbForEntity from "../../Helper/databaseSelector.js";
import {
    applySale,
    emptyPartyTotals,
    finalizePartyTotals,
    partyId,
} from "../../Helper/partyBalance.js";

const docNo = (row) =>
    `${row?.prefix || ""}${row?.prefix ? "-" : ""}${row?.no ?? ""}${row?.suffix || ""}`;

const money = (value) => Number(value || 0);

const loadPartyMaps = async (tenantId) => {
    const invoiceDb = checkDbForEntity("invoices");
    const cashDb = checkDbForEntity("cashinvoices");
    const paymentInDb = checkDbForEntity("paymentsreceived");
    const purchaseDb = checkDbForEntity("purchases");
    const paymentOutDb = checkDbForEntity("paymentsmade");

    const [invoices, cashInvoices, paymentsIn, purchases, paymentsOut] =
        await Promise.all([
            invoiceDb.find({ tenantId }).select("customer grandTotal type").lean(),
            cashDb.find({ tenantId }).select("customer grandTotal").lean(),
            paymentInDb.find({ tenantId }).select("customer amount").lean(),
            purchaseDb.find({ tenantId }).select("vendor grandTotal").lean(),
            paymentOutDb.find({ tenantId }).select("vendor amount").lean(),
        ]);

    const maps = {};
    const ensure = (id) => {
        if (!id) return null;
        if (!maps[id]) maps[id] = emptyPartyTotals();
        return maps[id];
    };

    invoices.forEach((row) => {
        const totals = ensure(partyId(row.customer));
        if (totals) applySale(totals, money(row.grandTotal), row.type === "SALE RETURN");
    });
    cashInvoices.forEach((row) => {
        const totals = ensure(partyId(row.customer));
        if (totals) applySale(totals, money(row.grandTotal));
    });
    paymentsIn.forEach((row) => {
        const totals = ensure(partyId(row.customer));
        if (totals) totals.totalReceived += money(row.amount);
    });
    purchases.forEach((row) => {
        const totals = ensure(partyId(row.vendor));
        if (totals) totals.totalPurchase += money(row.grandTotal);
    });
    paymentsOut.forEach((row) => {
        const totals = ensure(partyId(row.vendor));
        if (totals) totals.totalPaid += money(row.amount);
    });

    return maps;
};

export const attachBalances = async (tenantId, parties = []) => {
    const maps = await loadPartyMaps(tenantId);
    return parties.map((party) => {
        const totals = finalizePartyTotals(
            { ...(maps[String(party._id)] || emptyPartyTotals()) },
            party
        );
        return {
            ...party,
            balance: totals.balance,
            toReceive: totals.toReceive,
            toPay: totals.toPay,
            receivable: totals.receivable,
            payable: totals.payable,
        };
    });
};

export const getPartyDirectory = async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const search = String(req.query.search || "").trim().toLowerCase();
        const partyDb = checkDbForEntity("customers");
        let parties = await partyDb
            .find({ tenantId })
            .select(
                "name phone email gstNo type billingAddress shippingAddress advanceAmount openingBalanceType"
            )
            .sort({ name: 1 })
            .lean();

        if (search) {
            parties = parties.filter((party) =>
                `${party.name || ""} ${party.phone || ""}`.toLowerCase().includes(search)
            );
        }

        const result = await attachBalances(tenantId, parties);
        return res.json({
            success: 1,
            result,
            total: result.length,
            message: "Party directory fetched",
        });
    } catch (error) {
        next(error);
    }
};

export const getPartyDetails = async (req, res, next) => {
    try {
        const tenantId = req.tenantId;
        const { id } = req.query;
        if (!tenantId || !id) {
            return res.status(400).json({
                success: 0,
                message: "Party id is required",
            });
        }

        const partyDb = checkDbForEntity("customers");
        const party = await partyDb.findOne({ _id: id, tenantId }).lean();
        if (!party) {
            return res.status(404).json({
                success: 0,
                message: "Party not found",
            });
        }

        const invoiceDb = checkDbForEntity("invoices");
        const cashDb = checkDbForEntity("cashinvoices");
        const paymentInDb = checkDbForEntity("paymentsreceived");
        const quoteDb = checkDbForEntity("quotations");
        const purchaseDb = checkDbForEntity("purchases");
        const paymentOutDb = checkDbForEntity("paymentsmade");

        const [
            invoices,
            cashInvoices,
            paymentsIn,
            quotations,
            purchases,
            paymentsOut,
        ] = await Promise.all([
            invoiceDb
                .find({ tenantId, customer: id })
                .select("prefix no suffix invoiceDate grandTotal paymentReceived type status")
                .lean(),
            cashDb
                .find({ tenantId, customer: id })
                .select("prefix no suffix invoiceDate grandTotal paymentReceived status")
                .lean(),
            paymentInDb
                .find({ tenantId, customer: id })
                .select("prefix no suffix paymentDate amount")
                .lean(),
            quoteDb
                .find({ tenantId, customer: id })
                .select("prefix no suffix quoteDate grandTotal status")
                .lean(),
            purchaseDb
                .find({ tenantId, vendor: id })
                .select("prefix no suffix purchaseDate grandTotal paymentMaded status")
                .lean(),
            paymentOutDb
                .find({ tenantId, vendor: id })
                .select("prefix no suffix paymentDate amount")
                .lean(),
        ]);

        const transactions = [
            ...invoices.map((row) => ({
                id: row._id,
                entity: row.type === "SALE RETURN" ? "salereturns" : "invoices",
                type: row.type === "SALE RETURN" ? "Sale Return" : "Sale",
                number: docNo(row),
                date: row.invoiceDate,
                total: money(row.grandTotal),
                balance: money(row.grandTotal) - money(row.paymentReceived),
                status: row.status,
            })),
            ...cashInvoices.map((row) => ({
                id: row._id,
                entity: "cashinvoices",
                type: "Cash Sale",
                number: docNo(row),
                date: row.invoiceDate,
                total: money(row.grandTotal),
                balance: money(row.grandTotal) - money(row.paymentReceived),
                status: row.status,
            })),
            ...paymentsIn.map((row) => ({
                id: row._id,
                entity: "paymentsreceived",
                type: "Payment-In",
                number: docNo(row),
                date: row.paymentDate,
                total: money(row.amount),
                balance: 0,
                status: "",
            })),
            ...quotations.map((row) => ({
                id: row._id,
                entity: "quotations",
                type: "Quotation",
                number: docNo(row),
                date: row.quoteDate,
                total: money(row.grandTotal),
                balance: money(row.grandTotal),
                status: row.status,
            })),
            ...purchases.map((row) => ({
                id: row._id,
                entity: "purchases",
                type: "Purchase",
                number: docNo(row),
                date: row.purchaseDate,
                total: money(row.grandTotal),
                balance: money(row.grandTotal) - money(row.paymentMaded),
                status: row.status,
            })),
            ...paymentsOut.map((row) => ({
                id: row._id,
                entity: "paymentsmade",
                type: "Payment-Out",
                number: docNo(row),
                date: row.paymentDate,
                total: money(row.amount),
                balance: 0,
                status: "",
            })),
        ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const totals = emptyPartyTotals();
        invoices.forEach((row) =>
            applySale(totals, money(row.grandTotal), row.type === "SALE RETURN")
        );
        cashInvoices.forEach((row) => applySale(totals, money(row.grandTotal)));
        paymentsIn.forEach((row) => {
            totals.totalReceived += money(row.amount);
        });
        purchases.forEach((row) => {
            totals.totalPurchase += money(row.grandTotal);
        });
        paymentsOut.forEach((row) => {
            totals.totalPaid += money(row.amount);
        });
        finalizePartyTotals(totals, party);

        return res.json({
            success: 1,
            result: {
                party,
                overview: {
                    ...totals,
                    quotationCount: quotations.length,
                    invoiceCount: invoices.filter((row) => row.type !== "SALE RETURN").length,
                    purchaseCount: purchases.length,
                },
                transactions,
            },
            message: "Party details fetched",
        });
    } catch (error) {
        next(error);
    }
};
