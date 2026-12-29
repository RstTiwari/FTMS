import React, { useCallback, useEffect, useRef, useState } from "react";
import { AutoComplete } from "antd";
import { useAuth } from "../../state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import { useParams } from "react-router-dom";

const BankSelect = ({
    width = "15vw",
    updateInForm,
    preFillValue,
    selectPrimaryByDefault = false,
    selectCashByDefault = false,
}) => {
    const { tenantId } = useParams(); // ✅ GET FROM URL

    const [options, setOptions] = useState([]);
    const [value, setValue] = useState(preFillValue || "");
    const valueRef = useRef(preFillValue || "");
    const [isLoading, setIsLoading] = useState(false);

    const { adminApiCall } = useAuth();
    const bankSelectionRef = useRef({});
    bankSelectionRef.current = {
        preFillValue,
        selectPrimaryByDefault,
        selectCashByDefault,
        updateInForm,
    };

    // 🔥 FETCH BANK DATA
    const fetchBanks = useCallback(async () => {
        if (!tenantId) return;

        setIsLoading(true);

        try {
            const response = await adminApiCall(
                "get",
                "read",
                {},
                {
                    entity: "tenant",
                    tenantId: tenantId,
                }
            );

            if (!response.success) {
                return NotificationHandler.error("Failed to fetch banks");
            }

            const tenant = response.result;

            const bankOptions =
                tenant?.bankDetails?.map((bank) => ({
                    label: bank.displayName || bank.bankName,
                    value: bank.displayName || bank.bankName,
                })) || [];
            bankOptions.push({ label: "CASH", value: "CASH" })

            setOptions(bankOptions);

            const {
                preFillValue: currentPreFillValue,
                selectPrimaryByDefault: shouldSelectPrimary,
                selectCashByDefault: shouldSelectCash,
                updateInForm: updateCurrentForm,
            } = bankSelectionRef.current;
            if (
                (shouldSelectCash || shouldSelectPrimary) &&
                !currentPreFillValue &&
                !valueRef.current
            ) {
                const defaultBank = shouldSelectPrimary
                    ? tenant?.bankDetails?.find((bank) => bank.isPrimary) ||
                      tenant?.bankDetails?.[0]
                    : undefined;
                const defaultValue = shouldSelectCash
                    ? "CASH"
                    : defaultBank?.displayName || defaultBank?.bankName;
                if (defaultValue) {
                    valueRef.current = defaultValue;
                    setValue(defaultValue);
                    updateCurrentForm?.(defaultValue);
                }
            }
        } catch (error) {
            NotificationHandler.error(error.message);
        } finally {
            setIsLoading(false);
        }
    }, [adminApiCall, tenantId]);

    useEffect(() => {
        fetchBanks();
    }, [fetchBanks]);

    useEffect(() => {
        if (preFillValue) {
            valueRef.current = preFillValue;
            setValue(preFillValue);
        }
    }, [preFillValue]);

    const handleChange = (val) => {
        valueRef.current = val;
        setValue(val);
        updateInForm(val);
    };

    return (
        <AutoComplete
            value={value}
            options={options}
            style={{ width }}
            onChange={handleChange}
            placeholder="Select Bank"
            allowClear
            loading={isLoading}
            filterOption={(inputValue, option) =>
                option.value
                    .toUpperCase()
                    .includes(inputValue.toUpperCase())
            }
        />
    );
};

export default BankSelect;