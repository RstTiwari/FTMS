import { useState, useCallback, useEffect } from "react";
import NotificationHandler from "EventHandler/NotificationHandler";
import { useAuth } from "state/AuthProvider";
import { setLocalData, getLocalData } from "Helper/FetchingLocalData";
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
            const response = await appApiCall(
                "post",
                "read",
                {
                    entity,
                    pageNo,
                    pageSize,
                    select,
                    ...(filters || {}),
                },
                { id: id }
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
    }, [appApiCall, entity, pageNo, pageSize, id, filterKey]);
    // Use useEffect to fetch data initially and whenever dependencies change
    useEffect(() => {
        fetchData();
    }, [fetchData]); // Ensure useEffect runs whenever fetchData changes
    return { data, total, summary, isLoading, fetchData };
};

export default useDataFetching;
