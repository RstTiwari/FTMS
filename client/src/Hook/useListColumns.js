import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import { getDefaultVisibleKeys, getVisibleColumnKeys } from "Helper/listColumns";

const useListColumns = (entity) => {
    const { tenantId } = useParams();
    const { appApiCall } = useAuth();
    const [columns, setColumns] = useState([]);
    const [loading, setLoading] = useState(true);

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
                setColumns(response.result || []);
            } else {
                NotificationHandler.error(
                    response.message || "Failed to load columns"
                );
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
            setColumns(response.result || []);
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
