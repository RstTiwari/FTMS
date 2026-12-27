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
            { key: "proformainvoices", label: "Proforma Invoice", path: "proformainvoices" },
            { key: "paymentsreceived", label: "Payment-In", path: "paymentsreceived" },
            { key: "challans", label: "Delivery Challan", path: "challans" },
            { key: "salereturns", label: "Sale Return/ Credit Note", path: "salereturns" },
            { key: "pos", label: "POS", path: "hub/pos", hub: true },
        ],
    },
    {
        key: "production",
        label: "Production",
        icon: "BuildOutlined",
        children: [
            { key: "workorders", label: "Work Order", path: "workorders" },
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

const REMOVED_SALES_ORDER_KEYS = new Set([
    "saleorder",
    "saleorders",
    "salesorder",
    "salesorders",
]);

const isRemovedSalesOrderItem = (item) => {
    const key = String(item?.key || "").toLowerCase().replace(/[^a-z]/g, "");
    const label = String(item?.label || "").toLowerCase().replace(/[^a-z]/g, "");
    return REMOVED_SALES_ORDER_KEYS.has(key) || REMOVED_SALES_ORDER_KEYS.has(label);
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
    const sourceByKey = new Map((source || []).map((item) => [item.key, item]));
    const knownGroupKeys = new Set(APP_SIDEBAR.map((item) => item.key));

    const merged = APP_SIDEBAR.map((base) => {
        const item = sourceByKey.get(base.key) || {};
        const remoteChildren = new Map(
            (item.children || []).map((child) => [child.key, child])
        );
        const knownChildKeys = new Set((base.children || []).map((child) => child.key));
        const children = [
            ...(base.children || []).map((child) => {
                const remoteChild = remoteChildren.get(child.key) || {};
                return {
                    ...child,
                    ...remoteChild,
                    path: remoteChild.path || child.path || child.key,
                };
            }),
            ...(item.children || []).filter(
                (child) =>
                    !knownChildKeys.has(child.key) &&
                    !isRemovedSalesOrderItem(child)
            ),
        ];

        return {
            ...base,
            ...item,
            icon: item.icon || base.icon,
            path: item.path || base.path,
            children: children.length ? children : undefined,
        };
    });

    return [
        ...merged,
        ...(source || []).filter(
            (item) =>
                !knownGroupKeys.has(item.key) &&
                !isRemovedSalesOrderItem(item)
        ),
    ];
};
