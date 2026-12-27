export const TRANSACTION_SWITCHER = [
    {
        entity: "quotations",
        label: "Estimate/Quotation",
        group: "sale",
        addLabel: "Add Quotation",
    },
    {
        entity: "invoices",
        label: "Sale Invoices",
        group: "sale",
        addLabel: "Add Sale",
    },
    {
        entity: "cashinvoices",
        label: "Cash Invoice",
        group: "sale",
        addLabel: "Add Cash Invoice",
    },
    {
        entity: "proformainvoices",
        label: "Proforma Invoice",
        group: "sale",
        addLabel: "Add Proforma Invoice",
    },
    {
        entity: "paymentsreceived",
        label: "Payment-In",
        group: "sale",
        addLabel: "Add Payment-In",
    },
    {
        entity: "workorders",
        label: "Work Order",
        group: "production",
        addLabel: "Add Work Order",
    },
    {
        entity: "challans",
        label: "Delivery Challan",
        group: "sale",
        addLabel: "Add Delivery Challan",
    },
    {
        entity: "purchases",
        label: "Purchase Bills",
        group: "purchase",
        addLabel: "Add Purchase",
    },
    {
        entity: "paymentsmade",
        label: "Payment-Out",
        group: "purchase",
        addLabel: "Add Payment-Out",
    },
    {
        entity: "expenses",
        label: "Expenses",
        group: "purchase",
        addLabel: "Add Expense",
    },
];

export const MASTER_TITLES = {
    customers: "Party Details",
    vendors: "Vendors",
    products: "Items",
    user: "Users",
    salereturns: "Sale Return/ Credit Note",
    purchaseorders: "Purchase Order",
    workorders: "Work Order",
};

export const LIST_DATE_FILTER_ENTITIES = [
    "invoices",
    "quotations",
    "cashinvoices",
    "proformainvoices",
    "paymentsreceived",
    "workorders",
    "challans",
    "salereturns",
    "purchases",
    "paymentsmade",
    "expenses",
    "purchaseorders",
];

export const LIST_SUMMARY_ENTITIES = [
    "invoices",
    "quotations",
    "cashinvoices",
    "proformainvoices",
    "paymentsreceived",
    "challans",
    "salereturns",
    "purchases",
    "paymentsmade",
    "expenses",
    "purchaseorders",
];

export const getTransactionItem = (entity) =>
    TRANSACTION_SWITCHER.find((item) => item.entity === entity);

export const getListTitle = (entity) =>
    getTransactionItem(entity)?.label || MASTER_TITLES[entity] || entity;

export const getAddLabel = (entity) =>
    getTransactionItem(entity)?.addLabel || `Add ${getListTitle(entity)}`;

export const usesListDateFilter = (entity) =>
    LIST_DATE_FILTER_ENTITIES.includes(entity);

export const usesListSummary = (entity) =>
    LIST_SUMMARY_ENTITIES.includes(entity);
