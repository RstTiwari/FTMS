import checkDbForEntity from "../../Helper/databaseSelector.js";
import { hydrateVendorField } from "../../Helper/hydrateVendor.js";
import {
    applyDateRange,
    previousMonthRange,
    summarizeList,
    withMonthChange,
} from "../../Helper/listQuery.js";
import { getListColumnCatalog } from "../../constants/listColumns.js";
import legacyVendorDb from "../../models/appModels/vendor.js";
import { attachBalances } from "./getPartyDetails.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const applyColumnFilters = async (
    filter,
    entity,
    tenantId,
    columnFilters
) => {
    if (!columnFilters || typeof columnFilters !== "object") return false;

    const activeFilters = Object.entries(columnFilters).filter(
        ([, input]) =>
            input &&
            typeof input === "object" &&
            String(input.value ?? "").trim()
    );
    if (activeFilters.length !== 1) return false;

    const [[columnKey, input]] = activeFilters;
    const catalogEntity =
        entity === "salereturns"
            ? "invoices"
            : entity === "purchaseorders"
              ? "purchases"
              : entity;
    const allowedColumns = new Set(
        getListColumnCatalog(catalogEntity).map((column) => column.key)
    );
    const Model = checkDbForEntity(entity);
    if (!allowedColumns.has(columnKey)) return false;

    const value = String(input.value).trim();
    const operator = input.operator === "equals" ? "equals" : "contains";
    const escapedValue = escapeRegex(value);
    const pattern = new RegExp(
        operator === "equals" ? `^${escapedValue}$` : escapedValue,
        "i"
    );

    if (columnKey === "no") {
        const numericValue = Number(value);
        if (!Number.isSafeInteger(numericValue)) return false;
        if (operator === "equals") {
            filter.no = numericValue;
        } else {
            filter.$expr = {
                $regexMatch: {
                    input: { $toString: "$no" },
                    regex: escapedValue,
                },
            };
        }
        return true;
    }

    if (columnKey === "name") {
        if (!["customers", "vendors"].includes(entity)) return false;
        filter.name = pattern;
        return true;
    }

    if (!["customer", "vendor"].includes(columnKey)) return false;
    const relationPath = Model.schema.path(columnKey);
    if (relationPath?.instance !== "ObjectId") return false;

    const refModel = relationPath.options?.ref;
    const customerDb = checkDbForEntity("customers");
    const Party = refModel === "vendor" ? legacyVendorDb : customerDb;
    const partyIds = await Party.distinct("_id", {
        tenantId,
        name: pattern,
    });
    const relationMatches = [{ [columnKey]: { $in: partyIds } }];

    if (columnKey === "vendor") {
        const otherPartyModel =
            Party === legacyVendorDb ? customerDb : legacyVendorDb;
        const otherPartyIds = await otherPartyModel.distinct("_id", {
            tenantId,
            name: pattern,
        });
        relationMatches.push({ [columnKey]: { $in: otherPartyIds } });
    }
    if (entity === "quotations") {
        relationMatches.push({ temCustomerName: pattern });
    }

    filter.$or = relationMatches;
    return true;
};

const read = async (req, res, next) => {
    try {
        let { entity, pageNo, pageSize, fromDate, toDate, status, bank, search } =
            req.body;
        const { columnFilters } = req.body;
        let { id } = req.query;
        let tenantId = req.tenantId;

        if (!entity || !pageNo || !pageSize || !tenantId) {
            throw new Error(`Invalid Payload for ${entity} List`);
        }
        let filter = { tenantId: tenantId };
        let keyToFilter =
            entity === "purchases" || entity === "paymentsmade"
                ? "vendor"
                : "customer";

        if (id) {
            filter[keyToFilter] = id;
        }
        if (status) filter.status = status;
        if (bank) filter.bank = bank;
        if (entity === "vendors") filter.type = { $in: ["VENDOR", "BOTH"] };
        if (entity === "salereturns") filter.type = "SALE RETURN";
        applyDateRange(filter, entity === "salereturns" ? "invoices" : entity, fromDate, toDate);

        const hasColumnFilter = await applyColumnFilters(
            filter,
            entity,
            tenantId,
            columnFilters
        );
        const dataBase = checkDbForEntity(entity);
        const populate = [
            {
                path: "customer",
                select: "name phone email contactPerson gstNo panNo billingAddress shippingAddress",
                options: { strictPopulate: false },
            },
        ];

        const sort = hasColumnFilter
            ? { createdAt: -1, _id: -1 }
            : entity === "invoices"
                ? { invoiceDate: -1, _id: -1 }
                : { _id: -1 };
        let matched = await dataBase
            .find(filter)
            .sort(sort)
            .populate(populate)
            .lean();

        await hydrateVendorField(matched);

        if (search?.trim()) {
            const needle = search.trim().toLowerCase();
            matched = matched.filter((row) =>
                JSON.stringify(row).toLowerCase().includes(needle)
            );
        }

        const total = matched.length;
        const currentSummary = summarizeList(entity, matched);
        const lastMonth = previousMonthRange(fromDate);
        const previousFilter = { tenantId };
        if (id) previousFilter[keyToFilter] = id;
        if (status) previousFilter.status = status;
        if (bank) previousFilter.bank = bank;
        applyDateRange(
            previousFilter,
            entity,
            lastMonth.fromDate,
            lastMonth.toDate
        );
        const previousRows = await dataBase.find(previousFilter).lean();
        const previousSummary = summarizeList(entity, previousRows);
        const summary = withMonthChange(currentSummary, previousSummary.total);
        const skip = (Number(pageNo) - 1) * Number(pageSize);
        let data = matched.slice(skip, skip + Number(pageSize));
        if (entity === "customers") {
            data = await attachBalances(tenantId, data);
        }

        res.status(200).json({
            success: 1,
            result: data,
            total,
            summary,
            message: ` ${entity} fetched SuccessFully`,
        });
    } catch (error) {
        next(error);
    }
};

export default read;
