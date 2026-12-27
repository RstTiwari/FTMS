import checkDbForEntity from "./databaseSelector.js";

const validateInvoiceReference = async (value, tenantId) => {
    if (value === undefined || value === null || String(value).trim() === "") {
        return;
    }

    const reference = String(value).trim();
    if (!/^\d+$/.test(reference)) {
        throw new Error("Quote / Proforma number must contain digits only");
    }

    const no = Number(reference);
    const [quotation, proformaInvoice] = await Promise.all([
        checkDbForEntity("quotations")
            .findOne({ tenantId, no })
            .select("_id")
            .lean(),
        checkDbForEntity("proformainvoices")
            .findOne({ tenantId, no })
            .select("_id")
            .lean(),
    ]);

    if (!quotation && !proformaInvoice) {
        throw new Error(
            `No quotation or proforma invoice exists with number ${reference}`
        );
    }
};

export default validateInvoiceReference;
