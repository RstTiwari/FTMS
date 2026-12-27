import { createContext } from "react";

export const DOCUMENT_FORM_ENTITIES = [
    "quotations",
    "invoices",
    "cashinvoices",
    "proformainvoices",
    "purchases",
    "challans",
    "workorders",
    "salereturns",
    "purchaseorders",
    "paymentsreceived",
    "paymentsmade",
    "expenses",
];

const DEFAULT_FORM_SETTINGS = {
    partyLabel: "Party",
    quotationSub: "",
    showPartyBalance: true,
    unitOptions: ["NONE", "PCS", "NOS", "KG", "MTR", "BOX", "SET"],
};

const TENANT_FORM_SETTINGS = {
    "67f6345437354c900745041d": {
        quotationSub: "SYNI",
    },
};

export const DocumentFormContext = createContext(false);

export const isDocumentForm = (entity) =>
    DOCUMENT_FORM_ENTITIES.includes(entity);

export const getFormLayoutSettings = (tenantId, tenant) => ({
    ...DEFAULT_FORM_SETTINGS,
    ...(TENANT_FORM_SETTINGS[tenantId] || {}),
    ...(tenant?.formSettings || {}),
});
