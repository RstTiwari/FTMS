import customerDb from "../models/appModels/customer.js";
import vendorDb from "../models/appModels/vendor.js";

const asId = (value) => {
    if (!value) return null;
    if (typeof value === "object") {
        if (value._id && value.name) return String(value._id);
        if (value._id) return String(value._id);
        const text = value.toString?.();
        if (text && /^[a-f0-9]{24}$/i.test(text)) return text;
    }
    return String(value);
};

const hasName = (value) =>
    value && typeof value === "object" && Boolean(value.name);

export const hydrateVendorField = async (rows = []) => {
    const list = Array.isArray(rows) ? rows : [rows];
    const missingIds = [
        ...new Set(
            list
                .filter((row) => row?.vendor && !hasName(row.vendor))
                .map((row) => asId(row.vendor))
                .filter(Boolean)
        ),
    ];

    if (!missingIds.length) return rows;

    const [customers, vendors] = await Promise.all([
        customerDb.find({ _id: { $in: missingIds } }).lean(),
        vendorDb.find({ _id: { $in: missingIds } }).lean(),
    ]);

    const byId = new Map();
    vendors.forEach((item) => byId.set(String(item._id), item));
    customers.forEach((item) => byId.set(String(item._id), item));

    list.forEach((row) => {
        if (!row?.vendor || hasName(row.vendor)) return;
        const found = byId.get(asId(row.vendor));
        if (found) row.vendor = found;
    });

    return rows;
};

export const listVendorOptions = async (tenantId, fieldName = "name", char) => {
    const query = { tenantId };
    if (char) query[fieldName] = { $regex: char, $options: "i" };

    const [partyVendors, legacyVendors] = await Promise.all([
        customerDb
            .find({ ...query, type: { $in: ["VENDOR", "BOTH"] } })
            .sort({ _id: -1 })
            .lean(),
        vendorDb.find(query).sort({ _id: -1 }).lean(),
    ]);

    const seen = new Set(partyVendors.map((item) => String(item._id)));
    return [
        ...partyVendors,
        ...legacyVendors.filter((item) => !seen.has(String(item._id))),
    ];
};
