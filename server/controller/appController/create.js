import checkDbForEntity from "../../Helper/databaseSelector.js";
import findDuplicateParty from "../../Helper/findDuplicateParty.js";
import { normalizePartyValues } from "../../Helper/normalizeParty.js";
import validateInvoiceReference from "../../Helper/validateInvoiceReference.js";

const create = async (req, res, next) => {
    try {
        let { values } = req.body;
        let {entity} = req.query
        let tenantId = req.tenantId;

        if(!entity || !values){
            throw new Error("invalid payload")
        }
        if (entity === "invoices") {
            await validateInvoiceReference(values.quotationNo, tenantId);
        }

        // Finding the DataBase for the Entity
        let dataBase = checkDbForEntity(entity);

        values["tenantId"] = tenantId;
        if (entity === "customers" && !values.type) values.type = "CUSTOMER";
        if (entity === "customers" && !values.openingBalanceType) {
            values.openingBalanceType =
                values.type === "VENDOR" ? "pay" : "receive";
        }
        if (entity === "invoices" && !values.type) values.type = "INVOICE";
        if (entity === "proformainvoices" && !values.type) {
            values.type = "PROFORMA INVOICE";
        }
        if (entity === "vendors") values.type = values.type || "VENDOR";
        if (entity === "products" && !values.code) delete values.code;
        if (entity === "products" && Array.isArray(values.components)) {
            values.components = values.components
                .map((row) => ({
                    label: row.label || "",
                    qty: row.qty,
                    product: row.product?._id || row.product,
                }))
                .filter((row) => row.product && row.qty);
        }
        if (entity === "customers" || entity === "vendors") {
            normalizePartyValues(values);
            if (typeof values.name === "string") {
                values.name = values.name.trim();
            }
            const duplicateParty = await findDuplicateParty(dataBase, {
                name: values.name,
                tenantId,
            });
            if (duplicateParty) {
                return res.status(409).json({
                    success: 0,
                    message: "A party with this name already exists.",
                });
            }
        }
        let newData = new dataBase(values);
        let savedata = await newData.save({req});

        if (!savedata) {
            throw new Error(`Failed to Create new ${req.entity} data`);
        }

        res.status(200).json({
            success: 1,
            result: savedata,
            message: `New ${entity} data is saved`,
        });

    } catch (error) {
        next(error);
    }
};

export default create;
