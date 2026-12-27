const PARTY_FIELD_BY_ENTITY = {
    quotation: "customer",
    quotations: "customer",
    invoices: "customer",
    cashinvoices: "customer",
    proformainvoices: "customer",
    challans: "customer",
    workorders: "customer",
    salereturns: "customer",
    paymentsreceived: "customer",
};

const generateFormPdfPreview = async ({
    entity,
    id,
    tenantId,
    values,
    appApiCall,
    pdfGenerate,
}) => {
    const previewData = { ...values };
    const partyField = PARTY_FIELD_BY_ENTITY[entity] || "vendor";
    const party = previewData[partyField];
    const partyId =
        party && typeof party === "object"
            ? party._id ?? party.value ?? party.id
            : party;
    const isQuotation = ["quotation", "quotations"].includes(
        String(entity || "").toLowerCase()
    );

    if (
        party &&
        typeof party === "object" &&
        (party.name || party.companyName)
    ) {
        previewData[partyField] = party;
    } else {
        if (!partyId) {
            if (!isQuotation) {
                throw new Error(`Select a ${partyField} before previewing.`);
            }
            previewData[partyField] = null;
        } else {
            const response = await appApiCall(
                "get",
                "get",
                {},
                { id: partyId, entity: `${partyField}s` }
            );
            if (!response?.success || !response.result) {
                throw new Error(
                    response?.message || `Could not load the ${partyField}.`
                );
            }
            previewData[partyField] = response.result;
        }
    }

    const url = await pdfGenerate(
        entity,
        id,
        previewData.no ?? null,
        "display",
        tenantId,
        true,
        previewData
    );
    if (!url) throw new Error("No PDF was returned.");
    return url;
};

export default generateFormPdfPreview;
