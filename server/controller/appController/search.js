import checkDbForEntity from "../../Helper/databaseSelector.js";
import vendorDb from "../../models/appModels/vendor.js";
import { getFinancialYearRange } from "../../Helper/timehelper.js";

const escapeRegex = (text) =>
    text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Per-entity fields on the document + related customer/vendor lookup */
const ENTITY_SEARCH_CONFIG = {
    invoices: {
        numberFields: ["no"],
        stringFields: ["status", "type", "bank"],
        customerRef: true,
    },
    cashinvoices: {
        numberFields: ["no"],
        stringFields: ["status", "type", "bank"],
        customerRef: true,
    },
    proformainvoices: {
        numberFields: ["no"],
        stringFields: ["status", "type", "bank"],
        customerRef: true,
    },
    quotations: {
        numberFields: ["no"],
        stringFields: ["status", "type"],
        customerRef: true,
        extraStringFields: ["temCustomerName"],
    },
    challans: {
        numberFields: ["no"],
        stringFields: ["type", "status"],
        customerRef: true,
    },
    purchases: {
        numberFields: ["no"],
        stringFields: ["status", "type"],
        vendorRef: true,
    },
    paymentsreceived: {
        numberFields: ["no"],
        stringFields: ["paymentMode", "ref", "bank"],
        customerRef: true,
    },
    paymentsmade: {
        numberFields: ["no"],
        stringFields: ["paymentMode", "ref", "bank"],
        vendorRef: true,
    },
    expenses: {
        numberFields: ["no"],
        stringFields: ["status", "type", "bank"],
        vendorRef: true,
    },
    workorders: {
        numberFields: ["no"],
        stringFields: ["type", "status"],
        customerRef: true,
    },
    products: {
        stringFields: ["name", "category", "brand", "code", "description"],
    },
    leads: {
        stringFields: ["name", "company", "email", "phone", "source", "status"],
    },
    customers: {
        stringFields: [
            "name",
            "contactPerson",
            "email",
            "gstNo",
            "panNo",
        ],
        numberFields: ["phone"],
    },
    vendors: {
        stringFields: [
            "name",
            "contactPerson",
            "email",
            "gstNo",
            "panNo",
        ],
        numberFields: ["phone"],
    },
};

const buildSearchOrConditions = async (entity, tenantId, searchText) => {
    const config = ENTITY_SEARCH_CONFIG[entity];
    if (!config || !searchText?.trim()) {
        return [];
    }

    const trimmed = searchText.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const or = [];

    for (const field of config.stringFields || []) {
        or.push({ [field]: regex });
    }

    for (const field of config.extraStringFields || []) {
        or.push({ [field]: regex });
    }

    const digitsOnly = trimmed.replace(/\D/g, "");
    if (digitsOnly.length > 0) {
        for (const field of config.numberFields || []) {
            or.push({
                $expr: {
                    $regexMatch: {
                        input: { $toString: `$${field}` },
                        regex: digitsOnly,
                    },
                },
            });
        }
    }

    if (config.customerRef) {
        const Customer = checkDbForEntity("customers");
        const customerIds = await Customer.distinct("_id", {
            tenantId,
            $or: [
                { name: regex },
                { contactPerson: regex },
                { email: regex },
                { gstNo: regex },
            ],
        });
        if (customerIds.length) {
            or.push({ customer: { $in: customerIds } });
        }
    }

    if (config.vendorRef) {
        const Vendor = checkDbForEntity("customers");
        const LegacyVendor = vendorDb;
        const vendorQuery = {
            tenantId,
            $or: [
                { name: regex },
                { contactPerson: regex },
                { email: regex },
                { gstNo: regex },
            ],
        };
        const [partyVendorIds, legacyVendorIds] = await Promise.all([
            Vendor.distinct("_id", {
                ...vendorQuery,
                type: { $in: ["VENDOR", "BOTH"] },
            }),
            LegacyVendor.distinct("_id", vendorQuery),
        ]);
        const vendorIds = [...partyVendorIds, ...legacyVendorIds];
        if (vendorIds.length) {
            or.push({ vendor: { $in: vendorIds } });
        }
    }

    return or;
};

const search = async (req, res) => {
    try {
        const { entity, search, date, status, bank } = req.query;
        const tenantId = req.tenantId;

        if (!entity) {
            return res.status(400).json({
                message: "Entity is required.",
            });
        }

        const Model = checkDbForEntity(entity);
        if (!Model) {
            return res.status(400).json({
                success: 0,
                message: `Unknown entity: ${entity}`,
            });
        }

        const query = { tenantId };

        if (date) {
            const range = getFinancialYearRange(date);
            if (range) {
                query.createdAt = {
                    $gte: range.startDate,
                    $lte: range.endDate,
                };
            }
        }

        if (status) {
            query.status = status;
        }

        if (bank) {
            query.bank = bank;
        }

        const searchText = search?.trim() || "";
        if (searchText) {
            const orConditions = await buildSearchOrConditions(
                entity,
                tenantId,
                searchText
            );
            if (orConditions.length === 0) {
                return res.json({ success: 1, data: [] });
            }
            query.$or = orConditions;
        }

        const data = await Model.find(query)
            .populate([
                {
                    path: "customer",
                    select: "name phone email contactPerson gstNo panNo billingAddress shippingAddress",
                    options: { strictPopulate: false },
                },
                {
                    path: "vendor",
                    select: "name phone email contactPerson gstNo panNo billingAddress shippingAddress",
                    options: { strictPopulate: false },
                },
            ])
            .sort({ _id: -1 })
            .lean();

        return res.json({
            success: 1,
            data,
        });
    } catch (error) {
        console.error("Search API error:", error);
        return res.status(500).json({
            success: 0,
            message: "Internal Server Error",
        });
    }
};

export default search;