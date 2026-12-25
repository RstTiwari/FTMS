import joi from "joi";
import { applyEntityStatusUpdate } from "../../Helper/entityStatusUpdate.js";

const ENTITIES_WITH_STATUS = ["quotations", "invoices", "cashinvoices", "proformainvoices"];

const updateStatus = async (req, res, next) => {
    try {
        const { entity } = req.query;
        const tenantId = req.tenantId;

        const schema = joi.object({
            id: joi.string().required(),
            status: joi.string().required(),
        });

        const { error, value } = schema.validate(req.body);
        if (error) {
            throw new Error(error.message);
        }

        if (!ENTITIES_WITH_STATUS.includes(entity)) {
            throw new Error(`Status update is not supported for ${entity}`);
        }

        const result = await applyEntityStatusUpdate({
            entity,
            tenantId,
            id: value.id,
            status: value.status,
        });

        res.status(200).json({
            success: 1,
            result,
            message: result.unchanged
                ? "Status is already up to date"
                : "Status updated successfully",
        });
    } catch (err) {
        next(err);
    }
};

export default updateStatus;