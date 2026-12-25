import checkDbForEntity from "./databaseSelector.js";
import {
    STATUS_BY_ENTITY,
    isAllowedStatus,
    normalizeQuotationStatus,
    normalizeInvoiceStatus,
} from "../constants/entityStatus.js";

const ENTITIES_WITH_STATUS = ["quotations", "invoices", "cashinvoices", "proformainvoices"];

export const prepareStatusValue = (entity, status) => {
    if (!ENTITIES_WITH_STATUS.includes(entity)) {
        throw new Error(`Status update is not supported for ${entity}`);
    }
    let normalized = status;
    if (entity === "quotations") {
        normalized = normalizeQuotationStatus(status);
    } else if (entity === "invoices" || entity === "cashinvoices" || entity === "proformainvoices") {
        normalized = normalizeInvoiceStatus(status);
    }
    if (!isAllowedStatus(entity, normalized)) {
        const allowed = STATUS_BY_ENTITY[entity].join(", ");
        throw new Error(`Invalid status. Allowed values: ${allowed}`);
    }
    return normalized;
};

export const applyEntityStatusUpdate = async ({
    entity,
    tenantId,
    id,
    status,
}) => {
    const normalized = prepareStatusValue(entity, status);
    const database = checkDbForEntity(entity);
    const filter = { _id: id, tenantId };

    const existing = await database.findOne(filter).select("status").lean();
    if (!existing) {
        throw new Error("Record not found");
    }

    const updated = await database.updateOne(filter, {
        $set: { status: normalized },
    });

    if (updated.modifiedCount === 0 && existing.status === normalized) {
        return { _id: id, status: normalized, unchanged: true };
    }

    if (updated.modifiedCount === 0) {
        throw new Error(`Failed to update ${entity} status`);
    }

    return { _id: id, status: normalized, unchanged: false };
};