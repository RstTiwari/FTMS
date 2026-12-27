import checkDbForEntity from "../../Helper/databaseSelector.js";
import { listVendorOptions } from "../../Helper/hydrateVendor.js";

const fetchCustomModalData = async (req, res, next) => {
    const { entity, fieldName, char } = req.query;
    let tenantId = req.tenantId;

    if (!entity || !fieldName || !tenantId) {
        throw new Error("invalid Payload");
    }
    const dataBase = checkDbForEntity(entity);
    let select = {}
    let limit = 0
    if(entity === "products"){
        limit = 10
    }
    try {
        let query = { tenantId: tenantId };
        if (entity === "customers") {
            query.$or = [
                { type: "CUSTOMER" },
                { type: "BOTH" },
                { type: { $exists: false } },
                { type: null },
            ];
        }
        if (entity === "vendors") {
            query.type = { $in: ["VENDOR", "BOTH"] };
        }
        if(char){
            query = {
                ...query,
                [fieldName]: { $regex: char, $options: "i" },
                tenantId: tenantId,
            };
        }
        let data =
            entity === "vendors"
                ? await listVendorOptions(tenantId, fieldName, char)
                : await dataBase
                      .find(query)
                      .sort({ _id: -1 })
                      .limit(limit);
        console.log(data,"data")
        const modifiedData = data
        .filter((item) => item[fieldName] !== undefined && item[fieldName] !== null) // Filter objects with the specific field
        .map((item) => {
            return {
                label: item[fieldName],
                value: item._id,
                item,
            };
        });

        return res.status(200).json({
            success: 1,
            result: modifiedData,
            message: `${req.body.entity} Data Fetched Succefully`,
        });
    } catch (error) {
        next(error);
    }
};

export default fetchCustomModalData;
