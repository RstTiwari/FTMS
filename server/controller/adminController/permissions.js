import tenantDataDb from "../../models/coreModels/tenantData.js";
import {
    mergeTenantSidebar,
    tenantPermissionOptions,
} from "../../Helper/resolveSidebar.js";

export const permissionsData = async (req, res, next) => {
    try {
        const tenantDoc = await tenantDataDb.findOne({ tenantId: req.tenantId });
        const sidebar = mergeTenantSidebar(tenantDoc?.sidebar || []);
        res.status(200).json({
            success: 1,
            result: tenantPermissionOptions(sidebar),
        });
    } catch (error) {
        next(error);
    }
};
