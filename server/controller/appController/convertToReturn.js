import checkDbForEntity from "../../Helper/databaseSelector.js";

const negate = (value) => {
    const number = Number(value) || 0;
    return number === 0 ? 0 : -Math.abs(number);
};

const convertToReturn = async (req, res, next) => {
    try {
        const { entity, id } = req.query;
        const tenantId = req.tenantId;
        if (!["invoices", "cashinvoices", "proformainvoices"].includes(entity)) {
            throw new Error("Return is available for invoices only");
        }

        const Model = checkDbForEntity(entity);
        const existing = await Model.findOne({ _id: id, tenantId }).lean();
        if (!existing) {
            throw new Error("Invoice not found");
        }

        const last = await Model.findOne({ tenantId }).sort({ no: -1 }).lean();
        const copy = { ...existing };
        delete copy._id;
        delete copy.createdAt;
        delete copy.updatedAt;
        delete copy.__v;
        copy.no = (last?.no || existing.no || 0) + 1;
        copy.type = "SALE RETURN";
        copy.status = "DRAFT";
        copy.paymentReceived = 0;
        copy.grossTotal = negate(copy.grossTotal);
        copy.taxAmount = negate(copy.taxAmount);
        copy.grandTotal = negate(copy.grandTotal);
        copy.items = (copy.items || []).map((item) => ({
            ...item,
            _id: undefined,
            qty: negate(item.qty),
            finalAmount: negate(item.finalAmount),
            taxAmount: negate(item.taxAmount),
        }));

        const saved = await new Model(copy).save({ req });
        res.status(200).json({
            success: 1,
            result: saved,
            message: "Sale return created",
        });
    } catch (error) {
        next(error);
    }
};

export default convertToReturn;
