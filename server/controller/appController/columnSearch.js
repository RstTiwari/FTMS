import checkDbForEntity from "../../Helper/databaseSelector.js";
import { hydrateVendorField } from "../../Helper/hydrateVendor.js";
import { summarizeList } from "../../Helper/listQuery.js";
import { resolveListSort } from "../../constants/listColumns.js";
import { applyColumnFilters } from "./read.js";

const columnSearch = async (req, res, next) => {
    try {
        const { entity, columnFilters, sortField, sortOrder } = req.body || {};
        const activeFilters =
            columnFilters && typeof columnFilters === "object"
                ? Object.entries(columnFilters).filter(
                      ([, filter]) =>
                          filter &&
                          typeof filter === "object" &&
                          String(filter.value ?? "").trim()
                  )
                : [];

        if (activeFilters.length !== 1) {
            return res.status(400).json({
                success: 0,
                message: "Apply exactly one column filter at a time.",
            });
        }

        if (!entity) {
            return res.status(400).json({
                success: 0,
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

        const tenantId = req.tenantId;
        const filter = { tenantId };
        if (entity === "vendors") {
            filter.type = { $in: ["VENDOR", "BOTH"] };
        }
        if (entity === "salereturns") {
            filter.type = "SALE RETURN";
        }

        const hasFilter = await applyColumnFilters(
            filter,
            entity,
            tenantId,
            columnFilters
        );
        if (!hasFilter) {
            return res.status(400).json({
                success: 0,
                message: "The selected column filter is invalid.",
            });
        }

        const sort = resolveListSort(entity, sortField, sortOrder, true);
        const data = await Model.find(filter)
            .sort(sort)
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
            .lean();

        await hydrateVendorField(data);

        return res.status(200).json({
            success: 1,
            result: data,
            total: data.length,
            summary: summarizeList(entity, data),
            message: `${entity} column search completed.`,
        });
    } catch (error) {
        next(error);
    }
};

export default columnSearch;
