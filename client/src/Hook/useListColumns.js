import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import { getDefaultVisibleKeys, getVisibleColumnKeys } from "Helper/listColumns";
import { reconcileListColumnOptions } from "list/entityListCatalogs";

const useListColumns = (entity) => {
    const { tenantId } = useParams();
    const { appApiCall } = useAuth();
    const [columns, setColumns] = useState(() =>
        reconcileListColumnOptions(entity, [])
    );
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setColumns(reconcileListColumnOptions(entity, []));
    }, [entity]);

    const fetchColumns = useCallback(async () => {
        if (!entity || !tenantId) return;
        setLoading(true);
        try {
            const response = await appApiCall(
                "post",
                "getOrCreateListColumnPreferences",
                {},
                { entity, tenantId }
            );
            if (response.success) {
                setColumns(
                    reconcileListColumnOptions(entity, response.result || [])
                );
            } else {
                NotificationHandler.error(
                    response.message || "Failed to load columns"
                );
                setColumns(reconcileListColumnOptions(entity, []));
            }
        } catch (error) {
            NotificationHandler.error(error.message || "Failed to load columns");
        } finally {
            setLoading(false);
        }
    }, [appApiCall, entity, tenantId]);

    const saveVisibleKeys = async (visibleKeys) => {
        const response = await appApiCall(
            "post",
            "updateListColumnPreferences",
            { visibleKeys },
            { entity, tenantId }
        );
        if (response.success) {
            setColumns(
                reconcileListColumnOptions(entity, response.result || [])
            );
            return true;
        }
        NotificationHandler.error(
            response.message || "Failed to update columns"
        );
        return false;
    };

    const resetColumns = () => saveVisibleKeys(getDefaultVisibleKeys(columns));

    useEffect(() => {
        fetchColumns();
    }, [fetchColumns]);

    return {
        columnOptions: columns,
        visibleKeys: getVisibleColumnKeys(columns),
        loading,
        saveVisibleKeys,
        resetColumns,
        refetch: fetchColumns,
    };
};

export default useListColumns;
