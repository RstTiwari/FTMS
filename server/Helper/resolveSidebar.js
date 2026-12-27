import tenantSpecificData from "../data/tenantData.js";
import tenantDataDb from "../models/coreModels/tenantData.js";

const FULL_ACCESS_ROLES = ["superadmin", "admin"];

const LEGACY_KEY_MAP = {
    vendors: "customers",
    paymentsrecived: "paymentsreceived",
    paymentmade: "paymentsmade",
};

const ACCESS_ALIAS = {
    vendors: "customers",
    salereturns: "invoices",
    proformainvoices: "cashinvoices",
    pos: "invoices",
    purchaseorders: "purchases",
    purchasereturns: "purchases",
    "import-items": "products",
    barcode: "products",
    "bulk-items": "products",
    "export-items": "products",
    "import-parties": "customers",
    "setup-business": "organization",
    "accountant-access": "user",
    salesmen: "user",
};

const collectStoredState = (sidebar = []) => {
    const keys = new Set();
    const status = new Map();

    sidebar.forEach((item) => {
        if (item?.key) {
            keys.add(item.key);
            if (typeof item.status === "boolean") status.set(item.key, item.status);
        }
        (item?.children || []).forEach((child) => {
            const key = LEGACY_KEY_MAP[child?.key] || child?.key;
            if (!key) return;
            keys.add(key);
            if (typeof child.status === "boolean") status.set(key, child.status);
        });
    });

    return { keys, status };
};

const isLegacySidebar = (sidebar = []) => {
    const { keys } = collectStoredState(sidebar);
    return !keys.has("parties") && !keys.has("sale");
};

export const mergeTenantSidebar = (stored = []) => {
    const { status } = collectStoredState(stored);
    const legacy = !stored.length || isLegacySidebar(stored);

    return tenantSpecificData.sidebar.map((item) => {
        const children = (item.children || []).map((child) => ({
            key: child.key,
            label: child.label,
            status: status.has(child.key)
                ? status.get(child.key)
                : legacy
                  ? child.status !== false
                  : child.status !== false,
        }));

        return {
            key: item.key,
            label: item.label,
            icon: item.icon,
            status: status.has(item.key) ? status.get(item.key) : item.status !== false,
            children,
        };
    });
};

const usesAssignedPermissions = (user = {}) => {
    const permissions = user.permissions || [];
    if (user.role === "custom") return true;
    if (user.role === "user" && permissions.length > 0) return true;
    return false;
};

const allowedEntitySet = (user = {}) =>
    new Set((user.permissions || []).map((item) => item?.entity).filter(Boolean));

export const canUserSeeSidebarKey = (user = {}, key) => {
    if (!key || key === "dashboard") return true;
    if (FULL_ACCESS_ROLES.includes(user.role)) return true;
    if (!usesAssignedPermissions(user)) return true;

    const allowed = allowedEntitySet(user);
    const resolved = ACCESS_ALIAS[key] || key;
    if (allowed.has(key) || allowed.has(resolved)) return true;

    if (["bankaccounts", "cashinhand", "cheques", "cashbank"].includes(key)) {
        return (
            allowed.has("paymentsreceived") ||
            allowed.has("paymentsmade") ||
            allowed.has("expenses")
        );
    }

    if (key === "reports") {
        return ["invoices", "purchases", "paymentsreceived", "paymentsmade", "expenses", "customers"].some(
            (entity) => allowed.has(entity)
        );
    }

    if (
        [
            "import-tally",
            "export-tally",
            "verify-data",
            "close-fy",
            "utilities",
            "settings",
            "organization",
        ].includes(key)
    ) {
        return false;
    }

    return false;
};

export const filterSidebarForTenantAndUser = (sidebar = [], user = {}) =>
    sidebar
        .filter((item) => item.status !== false)
        .map((item) => {
            if (!item.children?.length) {
                return canUserSeeSidebarKey(user, item.key) ? item : null;
            }
            const children = item.children.filter(
                (child) => child.status !== false && canUserSeeSidebarKey(user, child.key)
            );
            return children.length ? { ...item, children } : null;
        })
        .filter(Boolean);

export const resolveUserSidebar = async (user = {}) => {
    const tenantId = user.tenantId;
    let stored = [];

    if (tenantId) {
        const tenantDoc = await tenantDataDb.findOne({ tenantId });
        stored = tenantDoc?.sidebar || [];
        const merged = mergeTenantSidebar(stored);
        if (tenantDoc) {
            await tenantDataDb.updateOne(
                { tenantId },
                { $set: { sidebar: merged } }
            );
        } else {
            await tenantDataDb.create({
                tenantId,
                sidebar: merged,
                columns: tenantSpecificData.columns,
            });
        }
        stored = merged;
    } else {
        stored = mergeTenantSidebar([]);
    }

    return filterSidebarForTenantAndUser(stored, user);
};

export const tenantPermissionOptions = (sidebar = []) => {
    const options = [];
    sidebar.forEach((item) => {
        if (item.status === false) return;
        if (item.children?.length) {
            item.children.forEach((child) => {
                if (child.status === false) return;
                options.push({ label: child.label, value: child.key });
            });
            return;
        }
        if (item.key !== "dashboard") {
            options.push({ label: item.label, value: item.key });
        }
    });
    return options;
};
