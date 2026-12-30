import checkDbForEntity from "../../Helper/databaseSelector.js";
import findDuplicateParty from "../../Helper/findDuplicateParty.js";
import { normalizePartyValues } from "../../Helper/normalizeParty.js";
import validateInvoiceReference from "../../Helper/validateInvoiceReference.js";

const update = async (req, res, next) => {
    try {
        let tenantId = req.tenantId;
        const { values } = req.body;
        const { entity, id } = req.query;
        let filter = { _id: id, tenantId: tenantId };
        const database = checkDbForEntity(entity);
        console.log(values)
        if (
            entity === "invoices" &&
            Object.prototype.hasOwnProperty.call(values, "quotationNo")
        ) {
            await validateInvoiceReference(values.quotationNo, tenantId);
        }

        //Fist find the Document You want to update .
        let existingObj = await database.findOne(filter);
        if (!existingObj) {
            throw new Error(`No ${entity} data against this ${id}`);
        }

        if (entity === "customers" || entity === "vendors") {
            normalizePartyValues(values);
            if (Object.prototype.hasOwnProperty.call(values, "name")) {
                if (typeof values.name === "string") {
                    values.name = values.name.trim();
                }
                const duplicateParty = await findDuplicateParty(database, {
                    name: values.name,
                    tenantId,
                    excludeId: existingObj._id,
                });
                if (duplicateParty) {
                    return res.status(409).json({
                        success: 0,
                        message: "A party with this name already exists.",
                    });
                }
            }
        }
        if (entity === "products" && Array.isArray(values.components)) {
            values.components = values.components
                .map((row) => ({
                    label: row.label || "",
                    qty: row.qty,
                    product: row.product?._id || row.product,
                }))
                .filter((row) => row.product && row.qty);
        }

        // Now let compare the data in both coming existing
        console.log(values,database)
        let updatedData = await database.updateOne(
            filter,
            { $set: values },
            { req }
        );
        console.log(updatedData)
        if (updatedData.modifiedCount === 0) {
            throw new Error(`Nothing to Update ${entity}`);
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

export default update;
