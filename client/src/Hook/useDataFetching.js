import { useState, useCallback, useEffect } from "react";
import NotificationHandler from "EventHandler/NotificationHandler";
import { useAuth } from "state/AuthProvider";
const useDataFetching = (entity, select, pageNo, pageSize, id, filters = {}) => {
    const [data, setData] = useState([]);
    const [total, setTotal] = useState(null);
    const [summary, setSummary] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const { appApiCall } = useAuth();
    const filterKey = JSON.stringify(filters || {});
    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const requestFilters = JSON.parse(filterKey);
            const columnFilters = requestFilters.columnFilters || {};
            const sortField = requestFilters.sortField || undefined;
            const sortOrder = requestFilters.sortOrder || undefined;
            const hasColumnFilters = Object.values(columnFilters).some(
                (columnFilter) =>
                    columnFilter?.value !== undefined &&
                    String(columnFilter.value).trim() !== ""
            );
            const sortParams =
                sortField && sortOrder ? { sortField, sortOrder } : {};
            const payload = hasColumnFilters
                ? { entity, columnFilters, ...sortParams }
                : {
                      entity,
                      pageNo,
                      pageSize,
                      select,
                      ...requestFilters,
                  };
            const response = await appApiCall(
                "post",
                hasColumnFilters ? "columnSearch" : "read",
                payload,
                hasColumnFilters ? {} : { id }
            );

            if (response.success) {
                setData(response.result);
                setTotal(response.total);
                setSummary(response.summary || null);
            } else {
                NotificationHandler.error(response.message);
            }
            // const localData = getLocalData(entity);
            // if (localData) {
            //     setData(localData);
            //     setIsLoading(false);
            // } else {
            //     const { success, result, message } = await getTableData(entity);
            //     if (!success) {
            //         setIsLoading(false);
            //         return NotificationHandler.error(message);
            //     } else {
            //         setIsLoading(false);
            //         setData(result);
            //         setLocalData(entity, result);
            //     }
            // }
        } catch (error) {
            NotificationHandler.error(error.message);
        }
        setIsLoading(false);
    }, [appApiCall, entity, pageNo, pageSize, id, select, filterKey]);
    // Use useEffect to fetch data initially and whenever dependencies change
    useEffect(() => {
        fetchData();
    }, [fetchData]); // Ensure useEffect runs whenever fetchData changes
    return { data, total, summary, isLoading, fetchData };
};

export default useDataFetching;
