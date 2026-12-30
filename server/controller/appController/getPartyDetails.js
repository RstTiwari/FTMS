
import checkDbForEntity from "../../Helper/databaseSelector.js";

import {
    applySale,
    emptyPartyTotals,
    finalizePartyTotals,
    partyId,
} from "../../Helper/partyBalance.js";

// =============================================
// COMMON HELPERS
// =============================================

const money = (value) => Number(value || 0);

const docNo = (row) =>
    `${row?.prefix || ""}${row?.prefix ? "-" : ""}${row?.no ?? ""}${row?.suffix || ""}`;

const escapeRegex = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const uniqueIds = (values = []) => {
    const map = new Map();

    values.forEach((value) => {
        if (value === undefined || value === null) return;

        map.set(String(value), value);
    });

    return [...map.values()];
};

const addSale = (totals, row) => {
    applySale(
        totals,
        money(row.grandTotal),
        row.type === "SALE RETURN"
    );
};

// =============================================
// LEGACY VENDOR RESOLUTION
// =============================================

// Old vendor records are used ONLY to resolve
// historical transaction references.
//
// Current party source remains customers.

const resolveLegacyVendors = async (parties = []) => {
    const vendorDb = checkDbForEntity("vendors");

    if (!parties.length) return new Map();

    const conditions = parties
        .filter((party) => party.name?.trim())
        .map((party) => {
            const identity = [];

            if (party.phone) {
                identity.push({
                    phone: party.phone,
                });
            }

            if (party.email?.trim()) {
                identity.push({
                    email: {
                        $regex: `^${escapeRegex(
                            party.email.trim()
                        )}$`,
                        $options: "i",
                    },
                });
            }

            return {
                name: {
                    $regex: `^${escapeRegex(
                        party.name.trim()
                    )}$`,
                    $options: "i",
                },

                ...(identity.length
                    ? { $or: identity }
                    : {}),
            };
        });

    if (!conditions.length) return new Map();

    const legacyVendors = await vendorDb.find({
        $or: conditions,
    }).select(
        "_id name phone email tenantId"
    ).lean();

    const result = new Map();

    for (const party of parties) {
        const partyName = party.name?.trim().toLowerCase();

        if (!partyName) continue;

        const matches = legacyVendors.filter((vendor) => {
            if (
                vendor.name?.trim().toLowerCase() !== partyName
            ) {
                return false;
            }

            const hasPhone =
                party.phone &&
                vendor.phone &&
                String(party.phone) === String(vendor.phone);

            const hasEmail =
                party.email &&
                vendor.email &&
                party.email.trim().toLowerCase() ===
                    vendor.email.trim().toLowerCase();

            const hasIdentity =
                Boolean(party.phone || party.email?.trim());

            return hasIdentity
                ? Boolean(hasPhone || hasEmail)
                : true;
        });

        // Never attach an ambiguous legacy identity.
        if (matches.length === 1) {
            result.set(String(party._id), matches[0]);
        }
    }

    return result;
};

// =============================================
// REFERENCE MAPPING
// =============================================

const createPartyReferenceMap = (
    parties,
    legacyMap
) => {
    const referenceMap = new Map();

    for (const party of parties) {
        referenceMap.set(
            String(party._id),
            String(party._id)
        );

        const legacy = legacyMap.get(
            String(party._id)
        );

        if (legacy?._id) {
            referenceMap.set(
                String(legacy._id),
                String(party._id)
            );
        }
    }

    return referenceMap;
};

const getMappedParty = (row, referenceMap, fields) => {
    for (const field of fields) {
        const reference = partyId(row[field]);

        if (!reference) continue;

        const mapped = referenceMap.get(String(reference));

        if (mapped) return mapped;
    }

    return null;
};

// =============================================
// COMMON TRANSACTION LOADER
// =============================================

const loadPartyTransactions = async (
    tenantId,
    parties = []
) => {
    const invoiceDb = checkDbForEntity("invoices");
    const cashDb = checkDbForEntity("cashinvoices");

    const paymentInDb = checkDbForEntity("paymentsreceived");

    const purchaseDb = checkDbForEntity("purchases");
    const paymentOutDb = checkDbForEntity("paymentsmade");

    // Resolve old vendor IDs for migrated parties.
    const legacyMap = await resolveLegacyVendors(parties);

    const currentIds = uniqueIds(
        parties.map((party) => party._id)
    );

    const legacyIds = uniqueIds(
        [...legacyMap.values()].map((vendor) => vendor._id)
    );

    const allPartyIds = uniqueIds([
        ...currentIds,
        ...legacyIds,
    ]);

    const allTenantIds = uniqueIds([
        tenantId,
        ...[...legacyMap.values()].map(
            (vendor) => vendor.tenantId
        ),
    ]);

    const referenceMap = createPartyReferenceMap(
        parties,
        legacyMap
    );

    // =========================================
    // CURRENT CUSTOMER TRANSACTIONS
    // =========================================

    const currentFilter = {
        tenantId,
        customer: {
            $in: currentIds,
        },
    };

    // =========================================
    // PURCHASE / PAYMENT-OUT TRANSACTIONS
    // =========================================

    const historicalPartyFilter = {
        tenantId: {
            $in: allTenantIds,
        },

        $or: [
            {
                customer: {
                    $in: allPartyIds,
                },
            },
            {
                vendor: {
                    $in: allPartyIds,
                },
            },
        ],
    };

    // =========================================
    // FETCH
    // =========================================

    const [
        invoices,
        cashInvoices,
        paymentsIn,
        purchases,
        paymentsOut,
    ] = await Promise.all([
        invoiceDb.find(currentFilter)
            .select(
                "customer grandTotal type prefix no suffix invoiceDate paymentReceived status"
            )
            .lean(),

        cashDb.find(currentFilter)
            .select(
                "customer grandTotal type prefix no suffix invoiceDate paymentReceived status"
            )
            .lean(),

        paymentInDb.find(currentFilter)
            .select("customer amount prefix no suffix paymentDate")
            .lean(),

        purchaseDb.find(historicalPartyFilter)
            .select(
                "customer vendor grandTotal prefix no suffix purchaseDate paymentMaded status"
            )
            .lean(),

        paymentOutDb.find(historicalPartyFilter)
            .select("customer vendor amount prefix no suffix paymentDate")
            .lean(),
    ]);

    return {
        invoices,
        cashInvoices,
        paymentsIn,
        purchases,
        paymentsOut,
        legacyMap,
        referenceMap,
    };
};

// =============================================
// COMMON PARTY TOTAL CALCULATOR
// =============================================

const calculatePartyTotals = (
    party,
    transactions,
    referenceMap
) => {
    const totals = emptyPartyTotals();

    const {
        invoices,
        cashInvoices,
        paymentsIn,
        purchases,
        paymentsOut,
    } = transactions;

    // Sales invoices
    invoices.forEach((row) => {
        if (
            getMappedParty(
                row,
                referenceMap,
                ["customer"]
            ) === String(party._id)
        ) {
            addSale(totals, row);
        }
    });

    // Cash invoices
    cashInvoices.forEach((row) => {
        if (
            getMappedParty(
                row,
                referenceMap,
                ["customer"]
            ) === String(party._id)
        ) {
            addSale(totals, row);
        }
    });

    // Payments received
    paymentsIn.forEach((row) => {
        if (
            getMappedParty(
                row,
                referenceMap,
                ["customer"]
            ) === String(party._id)
        ) {
            totals.totalReceived += money(row.amount);
        }
    });

    // Purchases
    purchases.forEach((row) => {
        if (
            getMappedParty(
                row,
                referenceMap,
                ["vendor", "customer"]
            ) === String(party._id)
        ) {
            totals.totalPurchase += money(row.grandTotal);
        }
    });

    // Payments made
    paymentsOut.forEach((row) => {
        if (
            getMappedParty(
                row,
                referenceMap,
                ["vendor", "customer"]
            ) === String(party._id)
        ) {
            totals.totalPaid += money(row.amount);
        }
    });

    return finalizePartyTotals(totals, party);
};

// =============================================
// ATTACH PARTY BALANCES
// =============================================

export const attachBalances = async (
    tenantId,
    parties = []
) => {
    if (!parties.length) return [];

    const transactions = await loadPartyTransactions(
        tenantId,
        parties
    );

    return parties.map((party) => {
        const totals = calculatePartyTotals(
            party,
            transactions,
            transactions.referenceMap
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

// =============================================
// PARTY DIRECTORY
// =============================================

export const getPartyDirectory = async (
    req,
    res,
    next
) => {
    try {
        const tenantId = req.tenantId;

        if (!tenantId) {
            return res.status(400).json({
                success: 0,
                message: "Tenant ID is required.",
            });
        }

        const search = String(
            req.query.search || ""
        ).trim().toLowerCase();

        const partyDb = checkDbForEntity("customers");

        let parties = await partyDb.find({
            tenantId,
        })
            .select(
                "name phone email gstNo type billingAddress shippingAddress advanceAmount openingBalanceType"
            )
            .sort({
                name: 1,
            })
            .lean();

        if (search) {
            parties = parties.filter((party) =>
                `${party.name || ""} ${party.phone || ""} ${
                    party.email || ""
                }`.toLowerCase().includes(search)
            );
        }

        const result = await attachBalances(
            tenantId,
            parties
        );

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

// =============================================
// PARTY DETAILS
// =============================================

export const getPartyDetails = async (
    req,
    res,
    next
) => {
    try {
        const tenantId = req.tenantId;
        const { id } = req.query;

        if (!tenantId || !id) {
            return res.status(400).json({
                success: 0,
                message: "Party ID is required.",
            });
        }

        const partyDb = checkDbForEntity("customers");

        const party = await partyDb.findOne({
            _id: id,
            tenantId,
        }).lean();

        if (!party) {
            return res.status(404).json({
                success: 0,
                message: "Party not found.",
            });
        }

        const quoteDb = checkDbForEntity("quotations");

        // Load financial transactions once.
        const [transactions, quotations] = await Promise.all([
            loadPartyTransactions(tenantId, [party]),

            quoteDb.find({
                tenantId,
                customer: party._id,
            })
                .select(
                    "prefix no suffix quoteDate grandTotal status"
                )
                .lean(),
        ]);

        const {
            invoices,
            cashInvoices,
            paymentsIn,
            purchases,
            paymentsOut,
            referenceMap,
            legacyMap,
        } = transactions;

        // =====================================
        // PARTY TOTALS
        // =====================================

        const totals = calculatePartyTotals(
            party,
            transactions,
            referenceMap
        );

        // =====================================
        // TRANSACTION LIST
        // =====================================

        const partyTransactions = [];

        const addRows = (
            rows,
            referenceFields,
            mapper
        ) => {
            rows.forEach((row) => {
                const mappedParty = getMappedParty(
                    row,
                    referenceMap,
                    referenceFields
                );

                if (mappedParty !== String(party._id)) {
                    return;
                }

                partyTransactions.push(mapper(row));
            });
        };

        // Sales invoices
        addRows(
            invoices,
            ["customer"],
            (row) => ({
                id: row._id,
                entity:
                    row.type === "SALE RETURN"
                        ? "salereturns"
                        : "invoices",
                type:
                    row.type === "SALE RETURN"
                        ? "Sale Return"
                        : "Sale",
                number: docNo(row),
                date: row.invoiceDate,
                total: money(row.grandTotal),
                balance:
                    money(row.grandTotal) -
                    money(row.paymentReceived),
                status: row.status,
            })
        );

        // Cash invoices
        addRows(
            cashInvoices,
            ["customer"],
            (row) => ({
                id: row._id,
                entity: "cashinvoices",
                type:
                    row.type === "SALE RETURN"
                        ? "Cash Sale Return"
                        : "Cash Sale",
                number: docNo(row),
                date: row.invoiceDate,
                total: money(row.grandTotal),
                balance:
                    money(row.grandTotal) -
                    money(row.paymentReceived),
                status: row.status,
            })
        );

        // Payments received
        addRows(
            paymentsIn,
            ["customer"],
            (row) => ({
                id: row._id,
                entity: "paymentsreceived",
                type: "Payment-In",
                number: docNo(row),
                date: row.paymentDate,
                total: money(row.amount),
                balance: 0,
                status: "",
            })
        );

        // Purchases
        addRows(
            purchases,
            ["vendor", "customer"],
            (row) => ({
                id: row._id,
                entity: "purchases",
                type: "Purchase",
                number: docNo(row),
                date: row.purchaseDate,
                total: money(row.grandTotal),
                balance:
                    money(row.grandTotal) -
                    money(row.paymentMaded),
                status: row.status,
            })
        );

        // Payments made
        addRows(
            paymentsOut,
            ["vendor", "customer"],
            (row) => ({
                id: row._id,
                entity: "paymentsmade",
                type: "Payment-Out",
                number: docNo(row),
                date: row.paymentDate,
                total: money(row.amount),
                balance: 0,
                status: "",
            })
        );

        // Quotations
        quotations.forEach((row) => {
            partyTransactions.push({
                id: row._id,
                entity: "quotations",
                type: "Quotation",
                number: docNo(row),
                date: row.quoteDate,
                total: money(row.grandTotal),
                balance: money(row.grandTotal),
                status: row.status,
            });
        });

        // Newest first
        partyTransactions.sort(
            (a, b) =>
                new Date(b.date || 0) -
                new Date(a.date || 0)
        );

        // =====================================
        // RESPONSE
        // =====================================

        return res.json({
            success: 1,

            result: {
                party,

                overview: {
                    ...totals,

                    quotationCount: quotations.length,

                    invoiceCount: invoices.filter(
                        (row) => row.type !== "SALE RETURN"
                    ).length,

                    cashInvoiceCount: cashInvoices.filter(
                        (row) => row.type !== "SALE RETURN"
                    ).length,

                    purchaseCount: purchases.filter(
                        (row) =>
                            getMappedParty(
                                row,
                                referenceMap,
                                ["vendor", "customer"]
                            ) === String(party._id)
                    ).length,

                    paymentReceivedCount: paymentsIn.length,

                    paymentMadeCount: paymentsOut.filter(
                        (row) =>
                            getMappedParty(
                                row,
                                referenceMap,
                                ["vendor", "customer"]
                            ) === String(party._id)
                    ).length,
                },

                migration: {
                    legacyVendorFound: legacyMap.has(
                        String(party._id)
                    ),

                    legacyVendorId:
                        legacyMap.get(String(party._id))?._id || null,
                },

                transactions: partyTransactions,
            },

            message: "Party details fetched",
        });

    } catch (error) {
        next(error);
    }
};
