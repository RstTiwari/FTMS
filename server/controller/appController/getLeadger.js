
import checkDbForEntity from "../../Helper/databaseSelector.js";
import { resolvePeriodRange } from "../../Helper/periodRange.js";
import { buildBothPartyLedger } from "../../Helper/partyLedger.js";
import { openingSigned } from "../../Helper/partyBalance.js";

const money = (value) => Number(value || 0);

const escapeRegex = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Preserve ObjectId and string versions of the same ID.
const uniqueValues = (values) => {
    const map = new Map();

    for (const value of values) {
        if (value === undefined || value === null) continue;

        const key = `${value?._bsontype || typeof value}:${String(value)}`;

        map.set(key, value);
    }

    return [...map.values()];
};

// Build a party filter supporting different reference fields.
const buildPartyFilter = (tenantIds, partyIds, fields) => ({
    tenantId: { $in: tenantIds },

    $or: fields.map((field) => ({
        [field]: { $in: partyIds },
    })),
});

const getLeadger = async (req, res, next) => {
    try {
        const {
            id,
            type,
            startOfPeriod,
            endOfPeriod,
            period,
        } = req.query;

        const tenantId = req.tenantId;

        if (!tenantId || !id || !type) {
            return res.status(400).json({
                success: 0,
                message: "Missing required query parameters.",
            });
        }

        const tenantIdVariants = uniqueValues([tenantId, String(tenantId)]);

        // =====================================
        // PERIOD
        // =====================================

        const { start, end } = resolvePeriodRange(
            period,
            startOfPeriod,
            endOfPeriod
        );

        // =====================================
        // DATABASES
        // =====================================

        const partyDb = checkDbForEntity("customers");
        const vendorDb = checkDbForEntity("vendors");

        const invoiceDb = checkDbForEntity("invoices");
        const purchaseDb = checkDbForEntity("purchases");

        const receivedDb = checkDbForEntity("paymentsreceived");
        const madeDb = checkDbForEntity("paymentsmade");

        const tenantDb = checkDbForEntity("tenant");

        // =====================================
        // CURRENT PARTY
        // =====================================

        const partyData = await partyDb.findOne({
            _id: id,
            tenantId: { $in: tenantIdVariants },
        }).lean();

        if (!partyData) {
            return res.status(404).json({
                success: 0,
                message: "Party not found.",
            });
        }

        const partyKind =
            partyData.type ||
            (type === "vendors" ? "VENDOR" : "CUSTOMER");
        const isBoth = partyKind === "BOTH";
        const isCustomerLedger =
            !isBoth &&
            type !== "vendors" &&
            partyKind !== "VENDOR";

        const organization = await tenantDb.findOne({
            _id: tenantId,
        }).lean();

        if (isBoth) {
            const result = await buildBothPartyLedger({
                tenantId,
                party: partyData,
                organization,
                start,
                end,
                period,
            });

            return res.json({
                success: 1,
                message: "Fetched Ledger Successfully",
                result,
            });
        }

        const activeOnly = { removed: { $ne: true } };

        // =====================================
        // LEGACY VENDOR LOOKUP
        // =====================================

        let legacyVendor = null;

        const partyName = partyData.name?.trim();

        if (partyName) {
            const identityConditions = [];

            if (partyData.phone) {
                identityConditions.push({
                    phone: partyData.phone,
                });
            }

            if (partyData.email?.trim()) {
                identityConditions.push({
                    email: {
                        $regex: `^${escapeRegex(
                            partyData.email.trim()
                        )}$`,
                        $options: "i",
                    },
                });
            }

            const legacyQuery = {
                name: {
                    $regex: `^${escapeRegex(partyName)}$`,
                    $options: "i",
                },

                ...(identityConditions.length
                    ? { $or: identityConditions }
                    : {}),
            };

            const legacyMatches = await vendorDb.find(
                legacyQuery
            ).limit(2).lean();

            if (legacyMatches.length > 1) {
                return res.status(409).json({
                    success: 0,
                    message:
                        "Multiple legacy vendor records found. Verify the vendor mapping.",
                });
            }

            legacyVendor = legacyMatches[0] || null;
        }

        // =====================================
        // PARTY IDS
        // =====================================

        const partyIds = uniqueValues([
            partyData._id,
            !isCustomerLedger ? legacyVendor?._id : null,
        ]);

        const tenantIds = uniqueValues([
            ...tenantIdVariants,
            partyData.tenantId,
            partyData.tenantId && String(partyData.tenantId),
            !isCustomerLedger && legacyVendor?.tenantId,
            !isCustomerLedger &&
                legacyVendor?.tenantId &&
                String(legacyVendor.tenantId),
        ]);

        // =====================================
        // DATE FILTER
        // =====================================

        const beforeEnd = (field) => ({
            [field]: { $lte: end },
        });

        // =====================================
        // TRANSACTION FILTERS
        // =====================================

        const customerFilter = buildPartyFilter(
            tenantIds,
            partyIds,
            ["customer"]
        );

        const purchaseFilter = buildPartyFilter(
            tenantIds,
            partyIds,
            ["customer", "vendor", "vendorId", "party", "partyId"]
        );

        const paymentMadeFilter = buildPartyFilter(
            tenantIds,
            partyIds,
            [
                "customer",
                "vendor",
                "vendorId",
                "party",
                "partyId",
                "customerId",
            ]
        );

        const emptyPromise = Promise.resolve([]);

        const [
            invoices,
            purchases,
            paymentsReceived,
            paymentsMade,
        ] = await Promise.all([
            isCustomerLedger
                ? invoiceDb
                      .find({
                          ...customerFilter,
                          ...activeOnly,
                          ...beforeEnd("invoiceDate"),
                      })
                      .lean()
                : emptyPromise,

            isCustomerLedger
                ? emptyPromise
                : purchaseDb
                      .find({
                          ...purchaseFilter,
                          ...activeOnly,
                          ...beforeEnd("purchaseDate"),
                      })
                      .lean(),

            isCustomerLedger
                ? receivedDb
                      .find({
                          ...customerFilter,
                          ...activeOnly,
                          ...beforeEnd("paymentDate"),
                      })
                      .lean()
                : emptyPromise,

            isCustomerLedger
                ? emptyPromise
                : madeDb
                      .find({
                          ...paymentMadeFilter,
                          ...activeOnly,
                          ...beforeEnd("paymentDate"),
                      })
                      .lean(),
        ]);

        // =====================================
        // NORMALIZE TRANSACTIONS
        // =====================================

        const transactions = [];

        const addTransaction = ({
            items,
            dateKey,
            voucherType,
            particulars,
            getDebit,
            getCredit,
        }) => {
            for (const item of items) {
                const date = new Date(item[dateKey]);

                if (Number.isNaN(date.getTime())) {
                    continue;
                }

                const amount = Math.abs(
                    money(item.grandTotal ?? item.amount)
                );

                transactions.push({
                    _id: item._id,

                    date,

                    voucherType,

                    voucherNo:
                        `${item.prefix || ""}${item.no ?? ""}${item.suffix || ""}`,

                    particulars,

                    debit: getDebit(item, amount),

                    credit: getCredit(item, amount),
                });
            }
        };

        // =====================================
        // SALES INVOICES
        // =====================================

        if (isCustomerLedger) {
            addTransaction({
                items: invoices,
                dateKey: "invoiceDate",
                voucherType: "Sales",
                particulars: "To SALES",

                getDebit: (item, amount) =>
                    item.type === "SALE RETURN" ? 0 : amount,

                getCredit: (item, amount) =>
                    item.type === "SALE RETURN" ? amount : 0,
            });

            addTransaction({
                items: paymentsReceived,
                dateKey: "paymentDate",
                voucherType: "Receipt",
                particulars: "By BANK",

                getDebit: () => 0,
                getCredit: (item, amount) => amount,
            });
        } else {
            addTransaction({
                items: purchases,
                dateKey: "purchaseDate",
                voucherType: "Purchase",
                particulars: "By PURCHASE",

                getDebit: () => 0,
                getCredit: (item, amount) => amount,
            });

            addTransaction({
                items: paymentsMade,
                dateKey: "paymentDate",
                voucherType: "Payment",
                particulars: "To BANK",

                getDebit: (item, amount) => amount,
                getCredit: () => 0,
            });
        }

        // =====================================
        // SORT TRANSACTIONS
        // =====================================

        transactions.sort((a, b) => {
            return a.date - b.date;
        });

        // =====================================
        // HISTORICAL OPENING BALANCE
        // =====================================

        const historicalTransactions = transactions.filter(
            (item) => item.date < start
        );

        const historicalDebit = historicalTransactions.reduce(
            (sum, item) => sum + item.debit,
            0
        );

        const historicalCredit = historicalTransactions.reduce(
            (sum, item) => sum + item.credit,
            0
        );

        const openingBalance =
            openingSigned(partyData) +
            historicalDebit -
            historicalCredit;


        const currentTransactions = transactions.filter(
            (item) =>
                item.date >= start &&
                item.date <= end
        );



        let runningBalance = openingBalance;

        const ledgerData = [
            {
                _id: "opening-balance",
                date: start,
                voucherType: "",
                voucherNo: "-",
                particulars: "Opening Balance",

                debit: Math.max(openingBalance, 0),

                credit: Math.max(-openingBalance, 0),

                balance: openingBalance,
            },
        ];

        for (const item of currentTransactions) {
            runningBalance += item.debit - item.credit;

            ledgerData.push({
                ...item,
                balance: runningBalance,
            });
        }


        const totalDebit = currentTransactions.reduce(
            (sum, item) => sum + item.debit,
            0
        );

        const totalCredit = currentTransactions.reduce(
            (sum, item) => sum + item.credit,
            0
        );


        return res.json({
            success: 1,

            message: "Fetched Ledger Successfully",

            result: {
                type,

                partyData,
                organization,

                startOfPeriod: start,
                endOfPeriod: end,

                period: period || null,

                migration: {
                    legacyVendorFound: Boolean(legacyVendor),
                    currentPartyId: partyData._id,
                    legacyVendorId: legacyVendor?._id || null,
                },

                transactionCounts: {
                    invoices: invoices.length,
                    purchases: purchases.length,
                    paymentsReceived: paymentsReceived.length,
                    paymentsMade: paymentsMade.length,
                    historical: historicalTransactions.length,
                    current: currentTransactions.length,
                },

                openingBalance,

                totalDebit,
                totalCredit,

                closingBalance: runningBalance,

                data: ledgerData,
            },
        });

    } catch (error) {
        next(error);
    }
};

export default getLeadger;
