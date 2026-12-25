import { filterSidebarForTenantAndUser, mergeTenantSidebar } from "./resolveSidebar.js";

export const customizeSidebar = (sidebar, permissions, user = {}) => {
    const merged = mergeTenantSidebar(sidebar);
    return filterSidebarForTenantAndUser(merged, {
        ...user,
        permissions: permissions || user.permissions || [],
    });
};
