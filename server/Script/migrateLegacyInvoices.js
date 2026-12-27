import dotenv from "dotenv";
import mongoose from "mongoose";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

dotenv.config({
    path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env"),
});

const SOURCE_DATABASE = process.env.MIGRATION_SOURCE_DB || "vipplaymyfac8ry";
const DEFAULT_DUE_DAYS = 45;
const SOURCE_CUTOFF = new Date("2026-01-01T00:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

const asNumber = (value, fallback = 0) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
};

const normalizeGst = (value) =>
    String(value || "")
        .replace(/\s+/g, "")
        .toUpperCase();

const parseDate = (value, fieldName) => {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value !== "string" || !value.trim()) {
        throw new Error(`Missing or invalid ${fieldName}`);
    }

    const text = value.trim();
    const legacyDate = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
    const date = legacyDate
        ? new Date(`${legacyDate[3]}-${legacyDate[2]}-${legacyDate[1]}T00:00:00.000Z`)
        : new Date(text);
    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid ${fieldName}: ${text}`);
    }
    return date;
};

const addressForNewSchema = (address = {}) => ({
    name: address.companyName || "",
    street1: address.address || "",
    street2: address.address2 || "",
    city: address.city || "",
    state: address.state || "",
    pincode: asNumber(address.zipcode, undefined),
});

const taxDetails = (product) => {
    const igstAmount = asNumber(product.iGstDiscountAmt);
    const sgstAmount = asNumber(product.sGstDiscountAmt);
    const cgstAmount = asNumber(product.cGstDiscountAmt);
    const igstPercent = asNumber(product.iGstDiscountPercent);
    const gstPercent =
        asNumber(product.sGstDiscountPercent) +
        asNumber(product.cGstDiscountPercent);
    const isIgst =
        igstAmount !== 0 ||
        (igstPercent !== 0 && sgstAmount === 0 && cgstAmount === 0);

    if (isIgst) {
        return {
            gstType: "IGST",
            gstPercent: igstPercent,
            taxAmount: igstAmount,
        };
    }
    if (gstPercent !== 0 || sgstAmount !== 0 || cgstAmount !== 0) {
        return {
            gstType: "GST",
            gstPercent,
            taxAmount: sgstAmount + cgstAmount,
        };
    }
    return { gstType: "EXEMPT", gstPercent: 0, taxAmount: 0 };
};

const mapItems = (products = []) =>
    products.map((product) => {
        const amount = asNumber(
            product.amount,
            asNumber(product.rate) * asNumber(product.qty)
        );
        const finalAmount = asNumber(product.taxableValue, amount);
        const discountAmount = Math.max(0, amount - finalAmount);

        return {
            code: product.code || "",
            description: product.itemDescription || product.description || "",
            image: product.image || "",
            hsnCode: product.hsnCode || "",
            rate: asNumber(product.rate),
            discountPercent:
                amount > 0 ? (discountAmount / amount) * 100 : 0,
            discountAmount,
            qty: asNumber(product.qty),
            ...taxDetails(product),
            finalAmount,
        };
    });

const mapTaxValues = (items) => {
    const taxValues = new Map();
    for (const item of items) {
        if (!item.taxAmount || !item.gstPercent) continue;

        const isIgst = item.gstType === "IGST";
        const rate = isIgst ? item.gstPercent : item.gstPercent / 2;
        const type = isIgst ? "IGST" : "CGST";
        const taxName = isIgst
            ? `IGST%${item.gstPercent}`
            : `CGST%${rate}+SGST%${rate}`;
        const key = `${type}:${rate}`;
        const existing = taxValues.get(key);
        if (existing) {
            existing.amount += Math.ceil(item.taxAmount);
        } else {
            taxValues.set(key, {
                taxName,
                rate,
                type,
                amount: Math.ceil(item.taxAmount),
            });
        }
    }
    return [...taxValues.values()].sort((a, b) => a.rate - b.rate);
};

export const transformLegacyInvoice = (
    legacy,
    { tenantId, customerId, dueDays = DEFAULT_DUE_DAYS, now = new Date() }
) => {
    const no = asNumber(legacy.invoiceNo, Number.NaN);
    if (!Number.isFinite(no)) throw new Error("Missing or invalid invoiceNo");

    const invoiceDate = parseDate(legacy.invoiceDate, "invoiceDate");
    const dueDate = legacy.dueDate
        ? parseDate(legacy.dueDate, "dueDate")
        : new Date(invoiceDate.getTime() + dueDays * DAY_MS);
    const items = mapItems(legacy.products);
    const grossTotal = asNumber(
        legacy.grossTotal,
        items.reduce((sum, item) => sum + item.finalAmount, 0)
    );
    const taxAmount = items.reduce((sum, item) => sum + item.taxAmount, 0);
    const totalWithTax = grossTotal + taxAmount;
    const grandTotal = asNumber(legacy.grandTotal, totalWithTax);
    const paymentReceived = asNumber(
        legacy.paymentReceived,
        (legacy.payments || []).reduce(
            (sum, payment) => sum + asNumber(payment.amount),
            0
        )
    );
    const legacyStatus = String(legacy.status || "").toUpperCase();
    const statusMap = {
        DRAFT: "DRAFT",
        SENT: "SENT_TO_CLIENT",
        SENT_TO_CLIENT: "SENT_TO_CLIENT",
        SEND: "SEND",
        FULLPAID: "FULL_RECEIVED",
        FULL_PAID: "FULL_RECEIVED",
        PARTIALPAID: "PARTIALLY_RECEIVED",
        PARTIALLYPAID: "PARTIALLY_RECEIVED",
        PARTIALLY_RECEIVED: "PARTIALLY_RECEIVED",
        CANCELLED: "CANCELLED",
        ON_HOLD: "ON_HOLD",
    };
    const status =
        statusMap[legacyStatus] ||
        (paymentReceived >= grandTotal && grandTotal > 0
            ? "FULL_RECEIVED"
            : paymentReceived > 0
            ? "PARTIALLY_RECEIVED"
            : "DRAFT");
    const billing = legacy.billing || {};
    const shipping = legacy.shipping || {};

    return {
        customer: customerId,
        type: "INVOICE",
        billingAddress: addressForNewSchema(billing),
        shippingAddress: addressForNewSchema(shipping),
        no,
        prefix: "",
        suffix: "",
        status,
        paymentReceived,
        invoiceDate,
        dueDate,
        vehicleNo: legacy.vehicleNo || "",
        deriverContactNo: legacy.deriverContactNo || "",
        items,
        grossTotal,
        taxAmount,
        totalWithTax,
        otherCharges: Array.isArray(legacy.otherCharges)
            ? legacy.otherCharges
            : [],
        grandTotal,
        taxValues: mapTaxValues(items),
        notes: Array.isArray(legacy.notes) ? legacy.notes : [],
        tenantId,
        createdAt: now,
        updatedAt: now,
    };
};

const customerKey = (billing = {}) => {
    const gstNo = normalizeGst(billing.gstNo);
    if (gstNo) return `gst:${gstNo}`;
    const name = String(billing.companyName || "").trim().toLowerCase();
    const address = String(billing.address || "").trim().toLowerCase();
    return name ? `name:${name}|address:${address}` : "";
};

const customerDocument = (legacy, tenantObjectId) => {
    const billing = legacy.billing || {};
    const shipping = legacy.shipping || {};
    const name = billing.companyName || shipping.companyName;
    if (!name) throw new Error("Missing billing companyName for customer creation");

    return {
        name,
        type: "CUSTOMER",
        gstNo: String(billing.gstNo || "").trim(),
        billingAddress: addressForNewSchema(billing),
        shippingAddress: addressForNewSchema(shipping),
        tenantId: tenantObjectId,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
};

const getSourceInvoiceCollection = async (sourceDb) => {
    const availableCollections = await sourceDb
        .listCollections({}, { nameOnly: true })
        .toArray();
    const collectionNames = new Set(
        availableCollections.map((collection) => collection.name)
    );
    const requestedName = process.env.MIGRATION_SOURCE_INVOICE_COLLECTION;
    const candidates = requestedName
        ? [requestedName]
        : ["invoices", "invoice"].filter((name) => collectionNames.has(name));

    if (!candidates.length) {
        throw new Error(
            `No invoice collection found. Set MIGRATION_SOURCE_INVOICE_COLLECTION. Available collections: ${[...collectionNames].join(", ")}`
        );
    }

    const populatedCandidates = [];
    for (const name of candidates) {
        if (!collectionNames.has(name)) {
            throw new Error(`Source collection "${name}" does not exist`);
        }
        const collection = sourceDb.collection(name);
        if (await collection.findOne({ invoiceNo: { $exists: true } }, { projection: { _id: 1 } })) {
            populatedCandidates.push(name);
        }
    }

    if (populatedCandidates.length !== 1) {
        throw new Error(
            populatedCandidates.length
                ? `Multiple populated invoice collections found (${populatedCandidates.join(", ")}); set MIGRATION_SOURCE_INVOICE_COLLECTION`
                : `No documents with invoiceNo found in ${candidates.join(", ")}. Available collections: ${[...collectionNames].join(", ")}`
        );
    }
    return sourceDb.collection(populatedCandidates[0]);
};

const run = async () => {
    const sourceUri = process.env.MDURL_OLD;
    const targetUri = process.env.MDURL;
    const targetTenantId = process.env.MIGRATION_TENANT_ID;
    if (!sourceUri || !targetUri || !targetTenantId) {
        throw new Error(
            "Set MDURL_OLD, MDURL, and MIGRATION_TENANT_ID before running"
        );
    }
    if (!mongoose.isValidObjectId(targetTenantId)) {
        throw new Error("MIGRATION_TENANT_ID must be a valid ObjectId");
    }

    const apply = process.argv.includes("--apply");
    const dueDays = asNumber(
        process.env.MIGRATION_DUE_DAYS,
        DEFAULT_DUE_DAYS
    );
    const tenantObjectId = new mongoose.Types.ObjectId(targetTenantId);
    let sourceConnection;
    let targetConnection;
    try {
        sourceConnection = await mongoose
            .createConnection(sourceUri)
            .asPromise();
        targetConnection = await mongoose
            .createConnection(targetUri)
            .asPromise();
        const sourceDb = sourceConnection.useDb(SOURCE_DATABASE).db;
        const targetDb = targetConnection.db;
        if (!targetDb) throw new Error("Could not select the target database");
        if (
            sourceConnection.host === targetConnection.host &&
            sourceDb.databaseName === targetDb.databaseName
        ) {
            throw new Error("Source and target point to the same database");
        }

        const sourceInvoices = await getSourceInvoiceCollection(sourceDb);
        const targetInvoices = targetDb.collection("invoices");
        const targetCustomers = targetDb.collection("customers");
        const existingInvoices = new Map();
        const ambiguousInvoiceNumbers = new Set();
        const targetInvoiceDocs = await targetInvoices
            .find(
                { tenantId: targetTenantId },
                { projection: { _id: 1, no: 1, prefix: 1, suffix: 1, createdAt: 1 } }
            )
            .toArray();
        for (const invoice of targetInvoiceDocs) {
            const key = String(invoice.no);
            if (existingInvoices.has(key)) {
                ambiguousInvoiceNumbers.add(key);
            } else {
                existingInvoices.set(key, invoice);
            }
        }
        const customersByKey = new Map();
        const existingCustomers = await targetCustomers
            .find({ tenantId: tenantObjectId })
            .project({ _id: 1, gstNo: 1, name: 1, billingAddress: 1 })
            .toArray();
        for (const customer of existingCustomers) {
            const key = customerKey({
                gstNo: customer.gstNo,
                companyName: customer.name,
                address: customer.billingAddress?.street1,
            });
            if (key && !customersByKey.has(key)) {
                customersByKey.set(key, customer._id);
            }
        }

        let scanned = 0;
        let skippedAfterCutoff = 0;
        let plannedCustomers = 0;
        let created = 0;
        let updated = 0;
        let failures = 0;
        console.log(`Mode: ${apply ? "APPLY" : "DRY RUN"}`);
        console.log(`Source database: ${SOURCE_DATABASE}`);
        console.log(`Source invoice collection: ${sourceInvoices.collectionName}`);
        console.log(`Target database: ${targetDb.databaseName}`);
        console.log("Source invoiceDate cutoff: before 2026-01-01");

        for await (const legacy of sourceInvoices.find({}).sort({ invoiceNo: 1 })) {
            scanned += 1;
            const invoiceNo = asNumber(legacy.invoiceNo, Number.NaN);
            if (!Number.isFinite(invoiceNo)) {
                failures += 1;
                console.error(`Skipped source document ${legacy._id}: invalid invoiceNo`);
                continue;
            }
            const invoiceKey = String(invoiceNo);
            let invoiceDate;
            try {
                invoiceDate = parseDate(legacy.invoiceDate, "invoiceDate");
            } catch (error) {
                failures += 1;
                console.error(`Failed invoice ${invoiceNo}: ${error.message}`);
                continue;
            }
            if (invoiceDate >= SOURCE_CUTOFF) {
                skippedAfterCutoff += 1;
                continue;
            }
            if (ambiguousInvoiceNumbers.has(invoiceKey)) {
                failures += 1;
                console.error(
                    `Invoice ${invoiceNo} matches multiple target invoices; resolve the duplicate numbers before migrating`
                );
                continue;
            }

            try {
                const invoice = transformLegacyInvoice(legacy, {
                    tenantId: targetTenantId,
                    customerId: new mongoose.Types.ObjectId(),
                    dueDays,
                });
                const key = customerKey(legacy.billing);
                let customerId = key ? customersByKey.get(key) : undefined;
                if (!customerId) {
                    const newCustomer = customerDocument(
                        legacy,
                        tenantObjectId
                    );
                    if (apply) {
                        const result = await targetCustomers.insertOne(newCustomer);
                        customerId = result.insertedId;
                    } else {
                        customerId = new mongoose.Types.ObjectId();
                    }
                    if (key) customersByKey.set(key, customerId);
                    plannedCustomers += 1;
                }

                invoice.customer = customerId;
                const existing = existingInvoices.get(invoiceKey);
                if (existing) {
                    invoice.prefix = existing.prefix ?? "";
                    invoice.suffix = existing.suffix ?? "";
                    invoice.createdAt = existing.createdAt || invoice.createdAt;
                    invoice.updatedAt = new Date();
                    if (apply) {
                        const fieldsToUpdate = { ...invoice };
                        delete fieldsToUpdate._id;
                        const result = await targetInvoices.updateOne(
                            { _id: existing._id, tenantId: targetTenantId },
                            { $set: fieldsToUpdate }
                        );
                        if (!result.matchedCount) {
                            throw new Error("Target invoice disappeared before update");
                        }
                    }
                    updated += 1;
                } else {
                    if (apply) {
                        const result = await targetInvoices.insertOne(invoice);
                        existingInvoices.set(invoiceKey, {
                            _id: result.insertedId,
                            no: invoice.no,
                            prefix: invoice.prefix,
                            suffix: invoice.suffix,
                            createdAt: invoice.createdAt,
                        });
                    } else {
                        existingInvoices.set(invoiceKey, {
                            _id: new mongoose.Types.ObjectId(),
                            no: invoice.no,
                            prefix: invoice.prefix,
                            suffix: invoice.suffix,
                            createdAt: invoice.createdAt,
                        });
                    }
                    created += 1;
                }
            } catch (error) {
                failures += 1;
                console.error(
                    `Failed invoice ${invoiceNo}: ${error.message}`
                );
            }
        }

        console.log(
            JSON.stringify(
                {
                    scanned,
                    createdOrPlanned: created,
                    updatedOrPlanned: updated,
                    customersCreatedOrPlanned: plannedCustomers,
                    skippedAfterCutoff,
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
        console.error(`Invoice migration failed: ${error.message}`);
        process.exitCode = 1;
    });
}
