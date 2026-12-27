export const APP_SIDEBAR = [
    {
        key: "dashboard",
        label: "Home",
        icon: "HomeOutlined",
        path: "dashboard",
    },
    {
        key: "parties",
        label: "Parties",
        icon: "TeamOutlined",
        children: [
            {
                key: "customers",
                label: "Party Details",
                path: "customers",
            },
        ],
    },
    {
        key: "products",
        label: "Items",
        icon: "InboxOutlined",
        path: "products",
    },
    {
        key: "sale",
        label: "Sale",
        icon: "ShoppingOutlined",
        children: [
            { key: "quotations", label: "Estimate/Quotation", path: "quotations" },
            { key: "invoices", label: "Sale Invoices", path: "invoices" },
            { key: "cashinvoices", label: "Cash Invoice", path: "cashinvoices" },
            { key: "paymentsreceived", label: "Payment-In", path: "paymentsreceived" },
            { key: "workorders", label: "Sale Order", path: "workorders" },
            { key: "challans", label: "Delivery Challan", path: "challans" },
            { key: "salereturns", label: "Sale Return/ Credit Note", path: "salereturns" },
            { key: "pos", label: "POS", path: "hub/pos", hub: true },
        ],
    },
    {
        key: "purchase",
        label: "Purchase & Expense",
        icon: "ShoppingCartOutlined",
        children: [
            { key: "purchases", label: "Purchase Bills", path: "purchases" },
            { key: "paymentsmade", label: "Payment-Out", path: "paymentsmade" },
            { key: "expenses", label: "Expenses", path: "expenses" },
            { key: "purchaseorders", label: "Purchase Order", path: "purchaseorders" },
            { key: "purchasereturns", label: "Purchase Return/ Dr. Note", path: "hub/purchasereturns", hub: true },
        ],
    },
    {
        key: "cashbank",
        label: "Cash & Bank",
        icon: "BankOutlined",
        children: [
            { key: "bankaccounts", label: "Bank Accounts", path: "hub/bankaccounts", hub: true },
            { key: "cashinhand", label: "Cash In Hand", path: "hub/cashinhand", hub: true },
            { key: "cheques", label: "Cheques", path: "hub/cheques", hub: true },
        ],
    },
    {
        key: "reports",
        label: "Reports",
        icon: "BarChartOutlined",
        path: "hub/reports",
        hub: true,
    },
    {
        key: "utilities",
        label: "Utilities",
        icon: "ToolOutlined",
        children: [
            { key: "import-items", label: "Import Items", path: "hub/import-items", hub: true },
            { key: "setup-business", label: "Set Up My Business", path: "settings/organization", settings: true },
            { key: "accountant-access", label: "Accountant Access", path: "user" },
            { key: "barcode", label: "Barcode Generator", path: "hub/barcode", hub: true },
            { key: "bulk-items", label: "Update Items in Bulk", path: "hub/bulk-items", hub: true },
            { key: "import-tally", label: "Import From Tally", path: "hub/import-tally", hub: true },
            { key: "import-parties", label: "Import Parties", path: "hub/import-parties", hub: true },
            { key: "salesmen", label: "Track Your Salesmen", path: "user" },
            { key: "export-tally", label: "Exports To Tally", path: "hub/export-tally", hub: true },
            { key: "export-items", label: "Export Items", path: "hub/export-items", hub: true },
            { key: "verify-data", label: "Verify My Data", path: "hub/verify-data", hub: true },
            { key: "close-fy", label: "Close Financial Year", path: "hub/close-fy", hub: true },
        ],
    },
    {
        key: "settings",
        label: "Settings",
        icon: "SettingOutlined",
        children: [
            { key: "organization", label: "Organization Profile", path: "settings/organization", settings: true },
            { key: "user", label: "Dashboard Users", path: "user" },
        ],
    },
];

export const flattenSidebar = (items = APP_SIDEBAR) => {
    const flat = [];
    items.forEach((item) => {
        if (item.children?.length) {
            item.children.forEach((child) => flat.push({ ...child, parent: item.key }));
        } else {
            flat.push(item);
        }
    });
    return flat;
};

const catalogByKey = () => {
    const map = new Map();
    APP_SIDEBAR.forEach((item) => {
        map.set(item.key, item);
        (item.children || []).forEach((child) => map.set(child.key, child));
    });
    return map;
};

const isLegacySidebar = (sidebar = []) => {
    const keys = new Set();
    (sidebar || []).forEach((item) => {
        if (item?.key) keys.add(item.key);
        (item?.children || []).forEach((child) => {
            if (child?.key) keys.add(child.key);
        });
    });
    return sidebar.length > 0 && !keys.has("parties") && !keys.has("sale");
};

export const attachSidebarRoutes = (sidebar = []) => {
    const source = !sidebar?.length || isLegacySidebar(sidebar) ? APP_SIDEBAR : sidebar;
    const catalog = catalogByKey();
    return (source || [])
        .map((item) => {
            const base = catalog.get(item.key) || {};
            const children = (item.children || [])
                .map((child) => {
                    const childBase = catalog.get(child.key) || {};
                    return {
                        ...childBase,
                        ...child,
                        path: child.path || childBase.path || child.key,
                    };
                })
                .filter((child) => child.key && child.key !== "proformainvoices");
            return {
                ...base,
                ...item,
                icon: item.icon || base.icon,
                path: item.path || base.path,
                children: children.length ? children : undefined,
            };
        })
        .filter((item) => item.key);
};
