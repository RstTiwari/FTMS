import { TRANSACTION_SWITCHER } from "./transactionNav";

const FULL_ACCESS_ROLES = ["superadmin", "admin"];

const sidebarEntityKeys = (sidebar = []) => {
    const keys = new Set();
    sidebar.forEach((item) => {
        if (item?.key && item.status !== false) keys.add(item.key);
        (item?.children || []).forEach((child) => {
            if (child?.key && child.status !== false) keys.add(child.key);
        });
    });
    return keys;
};

const isLegacySidebar = (sidebar = []) => {
    const keys = sidebarEntityKeys(sidebar);
    return sidebar.length > 0 && !keys.has("parties") && !keys.has("sale");
};

export const usesAssignedPermissions = (profile) => {
    const role = profile?.user?.role;
    const permissions = profile?.user?.permissions || [];
    if (role === "custom") return true;
    if (role === "user" && permissions.length > 0) return true;
    return false;
};

export const tenantEnabledSet = (profile) => {
    const sidebar = profile?.tenant?.sidebar || [];
    if (!sidebar.length || isLegacySidebar(sidebar)) return null;
    return sidebarEntityKeys(sidebar);
};

export const allowedEntitySet = (profile) => {
    if (!usesAssignedPermissions(profile)) return null;
    const fromPermissions = (profile?.user?.permissions || [])
        .map((item) => item?.entity)
        .filter(Boolean);
    if (fromPermissions.length) return new Set(fromPermissions);
    return sidebarEntityKeys(profile?.tenant?.sidebar);
};

const ENTITY_ALIAS = {
    salereturns: "invoices",
    proformainvoices: "cashinvoices",
    pos: "invoices",
    purchaseorders: "purchases",
    purchasereturns: "purchases",
    vendors: "customers",
    "import-items": "products",
    barcode: "products",
    "bulk-items": "products",
    "export-items": "products",
    "import-parties": "customers",
    "setup-business": "organization",
    "accountant-access": "user",
    salesmen: "user",
};

const tenantAllows = (profile, entity) => {
    const enabled = tenantEnabledSet(profile);
    if (!enabled) return true;
    if (enabled.has(entity) || enabled.has(ENTITY_ALIAS[entity])) return true;
    return entity === "workorders" || entity === "proformainvoices";
};

export const canAccessEntity = (profile, entity) => {
    if (!entity || entity === "dashboard") return true;
    if (!tenantAllows(profile, entity)) return false;
    if (FULL_ACCESS_ROLES.includes(profile?.user?.role)) return true;
    const allowed = allowedEntitySet(profile);
    if (!allowed) return true;
    if (allowed.has(entity) || allowed.has(ENTITY_ALIAS[entity])) return true;
    if (["bankaccounts", "cashinhand", "cheques", "cashbank"].includes(entity)) {
        return (
            allowed.has("paymentsreceived") ||
            allowed.has("paymentsmade") ||
            allowed.has("expenses")
        );
    }
    if (entity === "reports") {
        return ["invoices", "purchases", "paymentsreceived", "paymentsmade", "expenses", "customers"].some(
            (key) => allowed.has(key)
        );
    }
    return false;
};

export const canWriteEntity = (profile, entity) => {
    if (!canAccessEntity(profile, entity)) return false;
    if (!usesAssignedPermissions(profile)) return true;
    const permissions = profile?.user?.permissions || [];
    if (!permissions.length) return true;
    const matches = permissions.filter(
        (item) => item?.entity === entity || item?.entity === ENTITY_ALIAS[entity]
    );
    if (!matches.length) return false;
    return matches.some(
        (item) => item.value === "write" || item.value === "delete"
    );
};

export const visibleTransactions = (profile) =>
    TRANSACTION_SWITCHER.filter((item) => canAccessEntity(profile, item.entity));
