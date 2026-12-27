import dotenv from "dotenv";
import mongoose from "mongoose";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

dotenv.config({
    path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env"),
});

const asNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
};

const normalizeGst = (value) =>
    String(value || "")
        .replace(/\s+/g, "")
        .toUpperCase();

const partyKey = (party = {}) => {
    const gstNo = normalizeGst(party.gstNo);
    if (gstNo) return `gst:${gstNo}`;

    const name = String(party.name || "").trim().toLowerCase();
    const address = String(party.billingAddress?.street1 || "")
        .trim()
        .toLowerCase();
    return name ? `name:${name}|address:${address}` : "";
};

const addressForNewSchema = (address = {}, name = "") => ({
    name: address.name || name,
    street1: address.street1 || "",
    street2: address.street2 || "",
    city: address.city || "",
    state: address.state || "",
    pincode: asNumber(address.pincode),
    country: address.country || "",
    text: address.text || "",
});

export const transformLegacyVendor = (legacy, tenantId) => {
    const name = String(legacy.name || "").trim();
    if (!name) throw new Error("Missing vendor name");

    return {
        name,
        type: "VENDOR",
        contactPerson: legacy.contactPerson || "",
        phone: asNumber(legacy.phone),
        email: legacy.email || "",
        alternateEmail: legacy.alternateEmail || "",
        panNo: legacy.panNo || "",
        gstNo: String(legacy.gstNo || "").trim(),
        mfgNo: legacy.mfgNo || "",
        msmebNo: legacy.msmebNo || "",
        billingAddress: addressForNewSchema(legacy.billingAddress),
        shippingAddress: addressForNewSchema(legacy.shippingAddress, name),
        advanceAmount: asNumber(legacy.advanceAmount) ?? 0,
        openingBalanceType: "pay",
        tenantId,
        createdAt: legacy.createdAt ? new Date(legacy.createdAt) : new Date(),
        updatedAt: legacy.updatedAt ? new Date(legacy.updatedAt) : new Date(),
    };
};

const getSourceVendorCollection = async (sourceDb) => {
    const collections = await sourceDb
        .listCollections({}, { nameOnly: true })
        .toArray();
    const names = new Set(collections.map(({ name }) => name));
    const requestedName = process.env.MIGRATION_SOURCE_VENDOR_COLLECTION;
    const candidates = requestedName
        ? [requestedName]
        : ["vendors", "vendor"].filter((name) => names.has(name));

    if (!candidates.length) {
        throw new Error(
            `No vendor collection found. Set MIGRATION_SOURCE_VENDOR_COLLECTION. Available collections: ${[...names].join(", ")}`
        );
    }

    for (const name of candidates) {
        if (!names.has(name)) {
            throw new Error(`Source collection "${name}" does not exist`);
        }
    }

    const populated = [];
    for (const name of candidates) {
        if (
            await sourceDb
                .collection(name)
                .findOne({ name: { $exists: true } }, { projection: { _id: 1 } })
        ) {
            populated.push(name);
        }
    }

    if (populated.length > 1 || (!populated.length && candidates.length > 1)) {
        throw new Error(
            `Multiple vendor collections found (${candidates.join(", ")}); set MIGRATION_SOURCE_VENDOR_COLLECTION`
        );
    }
    return sourceDb.collection(populated[0] || candidates[0]);
};

const run = async () => {
    const targetUri = process.env.MDURL;
    const targetTenantId = process.env.MIGRATION_TENANT_ID;
    if (!targetUri || !targetTenantId) {
        throw new Error(
            "Set MDURL and MIGRATION_TENANT_ID before running"
        );
    }
    if (!mongoose.isValidObjectId(targetTenantId)) {
        throw new Error("MIGRATION_TENANT_ID must be a valid ObjectId");
    }

    const apply = process.argv.includes("--apply");
    const tenantObjectId = new mongoose.Types.ObjectId(targetTenantId);
    let sourceConnection;
    let targetConnection;

    try {
        sourceConnection = await mongoose
            .createConnection(targetUri)
            .asPromise();
        targetConnection = await mongoose
            .createConnection(targetUri)
            .asPromise();
        const sourceDb = sourceConnection.db;
        const targetDb = targetConnection.db;
        if (!targetDb) throw new Error("Could not select the target database");

        const sourceVendors = await getSourceVendorCollection(sourceDb);
        const targetCustomers = targetDb.collection("customers");
        if (
            sourceConnection.host === targetConnection.host &&
            sourceDb.databaseName === targetDb.databaseName &&
            sourceVendors.collectionName === targetCustomers.collectionName
        ) {
            throw new Error(
                "Source and target cannot be the same collection"
            );
        }
        const customersByKey = new Map();
        const ambiguousKeys = new Set();
        const existingCustomers = await targetCustomers
            .find({ tenantId: tenantObjectId })
            .project({
                _id: 1,
                name: 1,
                gstNo: 1,
                billingAddress: 1,
                type: 1,
            })
            .toArray();

        for (const customer of existingCustomers) {
            const key = partyKey(customer);
            if (!key) continue;
            if (customersByKey.has(key)) {
                ambiguousKeys.add(key);
            } else {
                customersByKey.set(key, {
                    id: customer._id,
                    type: customer.type || "CUSTOMER",
                });
            }
        }

        let scanned = 0;
        let createdOrPlanned = 0;
        let matchedOrPlanned = 0;
        let failures = 0;

        console.log(`Mode: ${apply ? "APPLY" : "DRY RUN"}`);
        console.log(`Source database: ${sourceDb.databaseName}`);
        console.log(`Source vendor collection: ${sourceVendors.collectionName}`);
        console.log(`Target database: ${targetDb.databaseName}`);

        for await (const legacyVendor of sourceVendors.find({})) {
            scanned += 1;
            try {
                const newVendor = transformLegacyVendor(
                    legacyVendor,
                    tenantObjectId
                );
                const key = partyKey(newVendor);
                if (!key) throw new Error("Vendor has no GST number or name");
                if (ambiguousKeys.has(key)) {
                    throw new Error(
                        "Multiple target customers match this vendor; resolve duplicates first"
                    );
                }

                const existing = customersByKey.get(key);
                if (existing) {
                    if (existing.type !== "VENDOR" && existing.type !== "BOTH") {
                        if (apply) {
                            const result = await targetCustomers.updateOne(
                                {
                                    _id: existing.id,
                                    tenantId: tenantObjectId,
                                },
                                { $set: { type: "BOTH" } }
                            );
                            if (!result.matchedCount) {
                                throw new Error(
                                    "Matching target party disappeared before update"
                                );
                            }
                        }
                        existing.type = "BOTH";
                    }
                    matchedOrPlanned += 1;
                    continue;
                }

                let customerId;
                if (apply) {
                    const result = await targetCustomers.insertOne(newVendor);
                    customerId = result.insertedId;
                } else {
                    customerId = new mongoose.Types.ObjectId();
                }
                customersByKey.set(key, {
                    id: customerId,
                    type: "VENDOR",
                });
                createdOrPlanned += 1;
            } catch (error) {
                failures += 1;
                console.error(
                    `Failed vendor ${legacyVendor._id}: ${error.message}`
                );
            }
        }

        console.log(
            JSON.stringify(
                {
                    scanned,
                    createdOrPlanned,
                    matchedOrPlanned,
                    failures,
                },
                null,
                2
            )
        );
        if (failures) process.exitCode = 1;
    } finally {
        await Promise.all(
            [sourceConnection, targetConnection]
                .filter(Boolean)
                .map((connection) => connection.close())
        );
    }
};

const isMain =
    process.argv[1] &&
    import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
    run().catch((error) => {
        console.error(`Vendor migration failed: ${error.message}`);
        process.exitCode = 1;
    });
}
