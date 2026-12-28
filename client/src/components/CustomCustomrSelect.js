import React, { useCallback, useEffect, useState } from "react";
import { Modal, Select, Divider, Button, Row, Space, AutoComplete } from "antd";
import { useAuth } from "state/AuthProvider";
import { debounce } from "lodash";
import CoustomButton from "./Comman/CoustomButton";
import CustomForm from "./CreateCustomForm";
import NotificationHandler from "EventHandler/NotificationHandler";
import AddressDetails from "./Comman/AddressDetails";
import PageLoader from "pages/PageLoader";
import CustomDialog from "./CustomDialog";
import { LoadingOutlined } from "@ant-design/icons";
import { Autocomplete } from "@mui/material";

const emptyAddress = () => ({
    name: "",
    street1: "",
    street2: "",
    city: "",
    state: "",
    pincode: "",
    country: "",
});

const normalizeAddress = (address) => ({
    ...emptyAddress(),
    ...(address || {}),
    pincode: address?.pincode ?? "",
});

const formatPartyAddress = (party) => {
    const billing = party?.billingAddress || {};
    const billingParts = [
        billing.street1,
        billing.street2,
        billing.city,
        billing.state,
        billing.pincode,
    ].filter(Boolean);
    if (billingParts.length) return billingParts.join(", ");
    if (party?.address) return party.address;
    const shipping = party?.shippingAddress || {};
    const shippingParts = [
        shipping.street1,
        shipping.street2,
        shipping.city,
        shipping.state,
        shipping.pincode,
    ].filter(Boolean);
    return shippingParts.join(", ") || undefined;
};

const filterPartyOptions = (list, text) => {
    const query = String(text || "").trim().toLowerCase();
    if (!query) return list;
    return list.filter((item) =>
        String(item?.label || "")
            .toLowerCase()
            .includes(query)
    );
};

const CustomCustomerSelect = ({
    entity,
    fieldName,
    width,
    disabled,
    updateInForm,
    preFillValue,
    preFillAddress,
    onlyShippingAddress,
    forDeliveryAddress,
    subEntity,
    addressFor,
    form,
}) => {
    const [open, setOpen] = useState(false);
    const [selectedValue, setSelectedValue] = useState("");
    const [searchText, setSearchText] = useState("");
    const { appApiCall } = useAuth();
    const [value, setValue] = useState("");
    const [options, setOptions] = useState([]);
    const [allOptions, setAllOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [id, setId] = useState("");
    const [address, setAddress] = useState(null);
    const [initialRender, setInitialRender] = useState(false);
    const [dataFetched, setDataFetched] = useState(false);

    const [dropdownVisible, setDropdownVisible] = useState(false);
    const [selectedParty, setSelectedParty] = useState(null);
    const [prefillName, setPrefillName] = useState("");

    useEffect(() => {
        if (open) {
            setDropdownVisible(false);
        }
    }, [open]);

    const handelClick = useCallback(async () => {
        if (!dataFetched || !allOptions.length) {
            setIsLoading(true);
            let response = await appApiCall(
                "post",
                "fetchCustomModalData",
                {},
                { entity, fieldName }
            );
            setIsLoading(false);
            if (response.success) {
                const result = response?.result || [];
                setAllOptions(result);
                setOptions(filterPartyOptions(result, searchText));
                setDataFetched(true);
            } else {
                setOptions([]);
                NotificationHandler.error(response.message);
            }
        } else {
            setOptions(filterPartyOptions(allOptions, searchText));
        }
    }, [allOptions, appApiCall, dataFetched, entity, fieldName, searchText]);

    const debouncedFetch = useCallback(
        debounce(async (char) => {
            try {
                let response = await appApiCall(
                    "post",
                    "fetchCustomModalData",
                    {},
                    { entity, fieldName, char }
                );
                if (response.success) {
                    const fetched = response?.result || [];
                    setAllOptions((current) => {
                        const merged = [...current];
                        fetched.forEach((item) => {
                            if (!merged.some((option) => option.value === item.value)) {
                                merged.push(item);
                            }
                        });
                        setOptions(filterPartyOptions(merged, char));
                        return merged;
                    });
                }
            } catch (error) {
                console.error("Error fetching parties", error);
            }
        }, 500),
        [appApiCall, entity, fieldName]
    );

    const resolveOption = (value, option) => {
        if (option?.item) return option;
        if (option?.data?.item) return option.data;
        return (
            [...options, ...allOptions].find(
                (item) =>
                    item.value === value ||
                    String(item.label || "").toLowerCase() ===
                        String(value || "").toLowerCase()
            ) || null
        );
    };

    const handleChange = (value, option) => {
        const selected = resolveOption(value, option);
        if (!selected?.item) return;
        const address = formatPartyAddress(selected.item);
        const partyId = selected.value || selected.item._id || value;
        setSelectedValue(selected.label || selected.item?.name || "");
        setSelectedParty(selected.item);
        setSearchText("");
        setOptions(allOptions);
        form.setFieldsValue({
            customer: partyId,
            temCustomerName: null, // only for quotation
            address: address,
            billingAddress: normalizeAddress(selected.item.billingAddress),
            shippingAddress: normalizeAddress(
                selected.item.shippingAddress || selected.item.billingAddress
            ),
        });
        return updateInForm?.(partyId, selected);
    };

    const handleSearch = (v) => {
        const matched = allOptions.find(
            (item) =>
                item.value === v ||
                String(item.label || "") === String(v || "")
        );
        setSelectedValue(v);
        if (matched) {
            return;
        }
        setSearchText(v);
        setOptions(filterPartyOptions(allOptions, v));
        setSelectedParty(null);
        form.setFieldsValue({
            customer: null,
            temCustomerName: v,
            address: null,
            billingAddress: {},
            shippingAddress: {},
        });
        updateInForm?.(null);
    };
    const openModal = () => {
        setPrefillName(selectedParty ? "" : selectedValue || searchText || "");
        setDropdownVisible(false);
        setOpen(true);
    };

    const typedName = String(selectedValue || searchText || "").trim();
    const hasExactParty = allOptions.some(
        (option) =>
            String(option?.label || "").toLowerCase() === typedName.toLowerCase()
    );

    const handleModalClose = (result) => {
        setSelectedValue(result?.name);
        setSelectedParty(result || null);

        const key = [
            "invoices",
            "quotations",
            "challans",
            "customers",
        ].includes(entity)
            ? "customer"
            : "vendor";
        const address = formatPartyAddress(result);
        if (result?._id) {
            const nextOption = {
                label: result.name,
                value: result._id,
                item: result,
            };
            setAllOptions((current) => {
                const withoutCurrent = current.filter(
                    (option) => option.value !== result._id
                );
                return [nextOption, ...withoutCurrent];
            });
            setOptions((current) => {
                const withoutCurrent = current.filter(
                    (option) => option.value !== result._id
                );
                return [nextOption, ...withoutCurrent];
            });
        }

        form.setFieldsValue({
            [key]: result._id,
            temCustomerName: null,
            address: address,
            billingAddress: normalizeAddress(result.billingAddress),
            shippingAddress: normalizeAddress(
                result.shippingAddress || result.billingAddress
            ),
        });

        if (result?._id) {
            updateInForm?.(result._id);
        }
        setOpen(false);
    };

    useEffect(() => {
        if (preFillValue) {
            setSelectedValue(preFillValue);
            setAddress({ shippingAddress: preFillAddress, billingAddress: "" });
            const current = form?.getFieldValue?.(
                ["invoices", "quotations", "challans", "customers"].includes(entity)
                    ? "customer"
                    : "vendor"
            );
            if (current && typeof current === "object") {
                setSelectedParty(current);
            }
        }
    }, [preFillValue]);

    useEffect(() => {
        if (!searchText) {
            setOptions(allOptions);
            return;
        }
        setOptions(filterPartyOptions(allOptions, searchText));
        debouncedFetch(searchText);
    }, [searchText]);

    return (
        <>
            <AutoComplete
                options={options}
                value={selectedValue || ""}
                disabled={disabled}
                onClick={handelClick}
                onSelect={handleChange}
                onSearch={handleSearch}
                showSearch
                placeholder="Party"
                style={{ width: "100%" }}
                getPopupContainer={(trigger) => document.body}
                dropdownStyle={{ position: "fixed", zIndex: 1000001 }}
                filterOption={(input, option) =>
                    String(option?.label ?? "")
                        .toLowerCase()
                        .includes(String(input || "").toLowerCase())
                }
                optionRender={(option) => (
                    <div className="vyapar-party-option">
                        <span>{option.data?.label || option.label}</span>
                        <span>{option.data?.item?.advanceAmount || 0}</span>
                    </div>
                )}
                dropdownRender={(menu) => (
                    <>
                        {!selectedParty && (
                            <button
                                type="button"
                                className="vyapar-party-add"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={openModal}
                            >
                                {typedName && !hasExactParty
                                    ? `+ Add Party "${typedName}"`
                                    : "+ Add Party"}
                            </button>
                        )}
                        {!isLoading ? (
                            <div
                                style={{
                                    maxHeight: "220px",
                                    overflow: "auto",
                                }}
                            >
                                {menu}
                            </div>
                        ) : (
                            <div
                                style={{ textAlign: "center", padding: "20px" }}
                            >
                                <LoadingOutlined />
                            </div>
                        )}
                    </>
                )}
                onDropdownVisibleChange={(open) => {
                    setDropdownVisible(open);
                }}
            />
            {!selectedParty && (
                <button
                    type="button"
                    className="vyapar-party-add vyapar-party-add--inline"
                    onClick={openModal}
                >
                    {typedName && !hasExactParty
                        ? `+ Add Party "${typedName}"`
                        : "+ Add Party"}
                </button>
            )}
            {selectedParty && (
                <div className="vyapar-party-static">
                    <strong>{selectedParty.name}</strong>
                    {selectedParty.phone ? <span>{selectedParty.phone}</span> : null}
                </div>
            )}
            <div className="vyapar-party-balance">
                Party Balance: <b>{selectedParty?.advanceAmount || 0}</b>
            </div>

            <CustomDialog
                entity={entity}
                show={open}
                setShow={setOpen}
                width={"55%"}
                height="50vh"
                children={
                    <CustomForm
                        entityOfModal={entity}
                        height={"50%"}
                        closeModal={() => setOpen(false)}
                        isModal={true}
                        passToModal={handleModalClose}
                        form={form}
                        prefillName={prefillName}
                    />
                }
            />
        </>
    );
};

export default CustomCustomerSelect;
