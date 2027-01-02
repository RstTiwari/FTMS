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

/** Product/item autocomplete dropdown width (fixed everywhere). */
export const PRODUCT_SELECT_DROPDOWN_WIDTH = 500;

/** Stacking above document modals (CustomDialog uses 2000). */
export const NESTED_FIELD_MODAL_Z_INDEX = 2500;
export const NESTED_FIELD_DROPDOWN_Z_INDEX = 2600;

export const VYAPAR_FIELD_DROPDOWN_CLASS = "vyapar-field-dropdown";

/** Shared Ant Design Select / AutoComplete popup props. */
export const vyaparFieldDropdownProps = {
    getPopupContainer: () => document.body,
    popupClassName: VYAPAR_FIELD_DROPDOWN_CLASS,
    dropdownStyle: {
        position: "fixed",
        zIndex: NESTED_FIELD_DROPDOWN_Z_INDEX,
    },
};

/** Minimum pixel widths for line-item table columns (table scrolls horizontally if needed). */
export const ITEM_TABLE_COLUMN_WIDTHS = {
    index: 40,
    code: 130,
    item: 260,
    image: 108,
    hsn: 100,
    qty: 72,
    unit: 88,
    rate: 96,
    discount: 88,
    disAmt: 88,
    tax: 88,
    taxAmt: 88,
    amount: 96,
    gear: 40,
};

export const isDocumentForm = (entity) =>
    DOCUMENT_FORM_ENTITIES.includes(entity);

/** Full-width add/edit modal — line-item documents. */
export const WIDE_DOCUMENT_MODAL_ENTITIES = [
    "quotations",
    "invoices",
    "cashinvoices",
    "proformainvoices",
    "purchaseorders",
    "purchases",
];

export const isWideDocumentModal = (entity) =>
    WIDE_DOCUMENT_MODAL_ENTITIES.includes(entity);

/** Smaller modal for payment in / payment out. */
export const COMPACT_DOCUMENT_MODAL_ENTITIES = [
    "paymentsreceived",
    "paymentsmade",
];

export const isCompactDocumentModal = (entity) =>
    COMPACT_DOCUMENT_MODAL_ENTITIES.includes(entity);

export const getFormLayoutSettings = (tenantId, tenant) => ({
    ...DEFAULT_FORM_SETTINGS,
    ...(TENANT_FORM_SETTINGS[tenantId] || {}),
    ...(tenant?.formSettings || {}),
});
