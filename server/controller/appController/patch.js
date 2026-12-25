import checkDbForEntity from "../../Helper/databaseSelector.js";
import { applyEntityStatusUpdate } from "../../Helper/entityStatusUpdate.js";

const patch = async (req, res, next) => {
    try {
        const { action, keyName, values, id } = req.body;
        let {entity} = req.query;
        let tenantId = req.tenantId;
        if (!action || !keyName || values === undefined || values === null || !id || !entity || !tenantId) {
            throw new Error("Invalid Payload");
        }

        if (
            action === "set" &&
            keyName === "status" &&
            (entity === "quotations" ||
                entity === "invoices" ||
                entity === "cashinvoices" ||
                entity === "proformainvoices")
        ) {
            const result = await applyEntityStatusUpdate({
                entity,
                tenantId,
                id,
                status: values,
            });
            return res.status(200).json({
                success: 1,
                result,
                message: result.unchanged
                    ? "Status is already up to date"
                    : "Status updated successfully",
            });
        }

        let filter = { _id: id, tenantId: tenantId };

        if (entity === "tenant") {
            filter = { _id:tenantId};
        }
        let updateObj = {};

        if (action == "set") {
            updateObj = { $set: { [keyName]: values } };
        } else if (action == "push") {
            updateObj = { $push: { [keyName]: values } };
        }
        let database = checkDbForEntity(entity);
        let updatedData = await database.updateOne(filter, updateObj);
        if (updatedData.modifiedCount === 0) {
            throw new Error(`Failed to Update ${entity}`);
        }
        res.status(200).json({
            success: 1,
            result: [],
            message: `Successfully updated the ${entity}`,
        });
    } catch (error) {
        next(error);
    }
};

export default patch;
