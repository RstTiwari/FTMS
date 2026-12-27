import checkDbForEntity from "../../Helper/databaseSelector.js";

const duplicate = async (req, res, next) => {
    try {
        const { entity, id } = req.query;
        const tenantId = req.tenantId;
        const Model = checkDbForEntity(entity);
        if (!Model || !id) {
            throw new Error("Invalid duplicate payload");
        }

        const existing = await Model.findOne({ _id: id, tenantId }).lean();
        if (!existing) {
            throw new Error("Record not found");
        }

        const last = await Model.findOne({ tenantId }).sort({ no: -1 }).lean();
        const nextNo = (last?.no || existing.no || 0) + 1;
        const copy = { ...existing };
        delete copy._id;
        delete copy.createdAt;
        delete copy.updatedAt;
        delete copy.__v;
        copy.no = nextNo;
        copy.tenantId = tenantId;
        if (copy.status) copy.status = "DRAFT";
        if (copy.paymentReceived !== undefined) copy.paymentReceived = 0;

        const saved = await new Model(copy).save({ req });
        res.status(200).json({
            success: 1,
            result: saved,
            message: "Duplicate created",
        });
    } catch (error) {
        next(error);
    }
};

export default duplicate;
