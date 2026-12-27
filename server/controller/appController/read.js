import checkDbForEntity from "../../Helper/databaseSelector.js";
import { hydrateVendorField } from "../../Helper/hydrateVendor.js";
import {
    applyDateRange,
    previousMonthRange,
    summarizeList,
    withMonthChange,
} from "../../Helper/listQuery.js";
import { attachBalances } from "./getPartyDetails.js";

const read = async (req, res, next) => {
    try {
        let { entity, pageNo, pageSize, fromDate, toDate, status, bank, search } =
            req.body;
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

        const dataBase = checkDbForEntity(entity);
        const populate = [
            {
                path: "customer",
                select: "name phone email contactPerson gstNo panNo billingAddress shippingAddress",
                options: { strictPopulate: false },
            },
        ];

        const sort =
            entity === "invoices"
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
