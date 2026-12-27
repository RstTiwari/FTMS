import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Button,
    Card,
    Col,
    Form,
    Input,
    message,
    Modal,
    Row,
    Select,
    Spin,
} from "antd";
import { useAuth } from "../../state/AuthProvider";
import CoustomerData from "Data/CoustomerData";
import "./AddressComponent.css";

const ADDRESS_TYPES = ["billing", "shipping"];
const ADDRESS_FIELDS = [
    "name",
    "street1",
    "street2",
    "city",
    "state",
    "pincode",
    "country",
    "text",
];
const ADDRESS_MATCH_FIELDS = [
    "street1",
    "street2",
    "city",
    "state",
    "pincode",
    "country",
    "text",
];

const normalizeAddress = (address = {}) => ({
    name: "",
    street1: "",
    street2: "",
    city: "",
    state: "",
    country: "India",
    ...address,
    pincode: address?.pincode ?? "",
});

const hasAddress = (address) =>
    Boolean(
        address &&
            ADDRESS_FIELDS.some((field) =>
                String(address[field] || "").trim()
            )
    );

const getPartyAddresses = (data, type) => {
    const addresses = data?.[`${type}Addresses`];
    if (Array.isArray(addresses) && addresses.length) {
        return addresses.filter(Boolean);
    }

    const address = data?.[`${type}Address`];
    return hasAddress(address) ? [address] : [];
};

const getAddressId = (address, index, type) =>
    String(address?._id || `${type}-${index}`);

const addressesMatch = (left, right) =>
    ADDRESS_MATCH_FIELDS.every(
        (field) => {
            const leftValue =
                field === "country" ? left?.[field] || "India" : left?.[field];
            const rightValue =
                field === "country" ? right?.[field] || "India" : right?.[field];
            return (
                String(leftValue ?? "").trim().toLowerCase() ===
                String(rightValue ?? "").trim().toLowerCase()
            );
        }
    );

const findAddressIndex = (addresses, address) => {
    if (!address) return -1;
    if (address._id) {
        const byId = addresses.findIndex(
            (item) => String(item?._id) === String(address._id)
        );
        if (byId >= 0) return byId;
    }
    return addresses.findIndex((item) => addressesMatch(item, address));
};

const addressLabel = (address, index) => {
    const street = address?.street1 || address?.text || `Address ${index + 1}`;
    const city = [address?.city, address?.state, address?.pincode]
        .filter(Boolean)
        .join(", ");
    return city ? `${street} - ${city}` : street;
};

const AddressComponent = ({ id, entity, form, showShipping }) => {
    const { appApiCall } = useAuth();
    const [localForm] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState();
    const [open, setOpen] = useState(false);
    const [editType, setEditType] = useState(null);
    const [selectedAddressIds, setSelectedAddressIds] = useState({});
    const [editingAddressId, setEditingAddressId] = useState(null);
    const previousCustomerId = useRef(null);

    const fetchData = useCallback(
        async (forceReset = false) => {
            if (!id) return null;
            setLoading(true);
            try {
                const response = await appApiCall(
                    "get",
                    "get",
                    {},
                    { id, entity }
                );
                if (!response?.success || !response.result) {
                    throw new Error(response?.message || "Address data not found.");
                }

                const customerData = response.result;
                const nextFormValues = {};
                const nextSelectedIds = {};

                ADDRESS_TYPES.forEach((type) => {
                    const addresses = getPartyAddresses(customerData, type);
                    const fieldName = `${type}Address`;
                    const currentAddress = form?.getFieldValue(fieldName);
                    const matchingIndex = forceReset
                        ? -1
                        : findAddressIndex(addresses, currentAddress);
                    const hasCurrentAddress = !forceReset && hasAddress(currentAddress);
                    let addressIndex = matchingIndex;
                    if (addressIndex < 0 && !hasCurrentAddress && addresses.length) {
                        addressIndex = 0;
                    }
                    const selectedAddress =
                        addressIndex >= 0
                            ? addresses[addressIndex]
                            : currentAddress || addresses[0];

                    nextSelectedIds[type] =
                        addressIndex >= 0
                            ? getAddressId(addresses[addressIndex], addressIndex, type)
                            : null;
                    nextFormValues[fieldName] = normalizeAddress(selectedAddress);
                });

                setData(customerData);
                setSelectedAddressIds(nextSelectedIds);
                form?.setFieldsValue(nextFormValues);
                return customerData;
            } catch (error) {
                message.error(error.message || "Failed to fetch address data.");
                return null;
            } finally {
                setLoading(false);
            }
        },
        [appApiCall, entity, form, id]
    );

    useEffect(() => {
        if (!id) {
            previousCustomerId.current = null;
            setData(undefined);
            return;
        }

        const currentId = String(id);
        const customerChanged =
            previousCustomerId.current !== null &&
            previousCustomerId.current !== currentId;
        previousCustomerId.current = currentId;

        setOpen(false);
        setEditType(null);
        setEditingAddressId(null);
        localForm.resetFields();

        if (customerChanged) {
            form?.setFieldsValue({
                billingAddress: {},
                shippingAddress: {},
            });
        }
        fetchData(customerChanged);
    }, [fetchData, form, id, localForm]);

    const selectAddress = (type, addressId) => {
        const addresses = getPartyAddresses(data, type);
        const index = addresses.findIndex(
            (address, addressIndex) =>
                getAddressId(address, addressIndex, type) === addressId
        );
        if (index < 0) return;

        setSelectedAddressIds((current) => ({ ...current, [type]: addressId }));
        form?.setFieldsValue({
            [`${type}Address`]: normalizeAddress(addresses[index]),
        });
    };

    const handleEditClick = (type) => {
        const addresses = getPartyAddresses(data, type);
        const currentAddress = form?.getFieldValue(`${type}Address`);
        const addressIndex = addresses.findIndex(
            (address, index) =>
                getAddressId(address, index, type) === selectedAddressIds[type]
        );
        const matchedIndex =
            addressIndex >= 0 ? addressIndex : findAddressIndex(addresses, currentAddress);
        const address =
            matchedIndex >= 0
                ? addresses[matchedIndex]
                : currentAddress || addresses[0] || {};
        const addressId =
            matchedIndex >= 0
                ? getAddressId(addresses[matchedIndex], matchedIndex, type)
                : null;

        setEditType(type);
        setEditingAddressId(addressId);
        localForm.resetFields();
        localForm.setFieldsValue({
            [`${type}Address`]: normalizeAddress(address),
        });
        setOpen(true);
    };

    const handleModalAddressSelect = (addressId) => {
        if (!editType) return;
        const addresses = getPartyAddresses(data, editType);
        const index = addresses.findIndex(
            (address, addressIndex) =>
                getAddressId(address, addressIndex, editType) === addressId
        );
        if (index < 0) return;

        setEditingAddressId(addressId);
        localForm.setFieldsValue({
            [`${editType}Address`]: normalizeAddress(addresses[index]),
        });
    };

    const handleUpdate = async () => {
        if (!editType) return;
        try {
            const values = await localForm.validateFields();
            const fieldName = `${editType}Address`;
            const arrayName = `${editType}Addresses`;
            const updatedAddress = normalizeAddress(values[fieldName]);
            const addresses = getPartyAddresses(data, editType);
            const selectedIndex = addresses.findIndex(
                (address, index) =>
                    getAddressId(address, index, editType) === editingAddressId
            );

            if (selectedIndex < 0) {
                form?.setFieldsValue({ [fieldName]: updatedAddress });
                setOpen(false);
                setEditType(null);
                message.success("Address updated for this document.");
                return;
            }

            const savedAddress = {
                ...addresses[selectedIndex],
                ...updatedAddress,
            };
            const nextAddresses = addresses.map((address, index) =>
                index === selectedIndex ? savedAddress : address
            );
            const payload = {
                ...data,
                [arrayName]: nextAddresses,
                [fieldName]:
                    selectedIndex === 0
                        ? savedAddress
                        : data[fieldName] || nextAddresses[0],
            };
            const response = await appApiCall(
                "post",
                "update",
                { values: payload },
                { id, entity }
            );
            if (!response?.success) {
                throw new Error(response?.message || "Address update failed.");
            }

            setData(payload);
            setSelectedAddressIds((current) => ({
                ...current,
                [editType]: getAddressId(savedAddress, selectedIndex, editType),
            }));
            form?.setFieldsValue({ [fieldName]: updatedAddress });
            setOpen(false);
            setEditType(null);
            message.success("Address updated successfully.");
        } catch (error) {
            message.error(error.message || "Address update failed.");
        }
    };

    const handleSameAsBillingDirect = async () => {
        const billing =
            form?.getFieldValue("billingAddress") ||
            getPartyAddresses(data, "billing")[0];
        if (!hasAddress(billing)) {
            message.warning("No billing address found.");
            return;
        }

        const shippingAddresses = getPartyAddresses(data, "shipping");
        const currentShipping = form?.getFieldValue("shippingAddress");
        let selectedIndex = shippingAddresses.findIndex(
            (address, index) =>
                getAddressId(address, index, "shipping") ===
                selectedAddressIds.shipping
        );
        if (selectedIndex < 0) {
            selectedIndex = findAddressIndex(shippingAddresses, currentShipping);
        }

        const billingValues = { ...billing };
        delete billingValues._id;
        const target = selectedIndex >= 0 ? shippingAddresses[selectedIndex] : {};
        const copiedAddress = {
            ...billingValues,
            ...(target._id ? { _id: target._id } : {}),
        };
        const nextAddresses = [...shippingAddresses];
        if (selectedIndex >= 0) nextAddresses[selectedIndex] = copiedAddress;
        else {
            selectedIndex = nextAddresses.length;
            nextAddresses.push(copiedAddress);
        }

        const payload = {
            ...data,
            shippingAddresses: nextAddresses,
            shippingAddress: nextAddresses[0],
        };

        setLoading(true);
        try {
            const response = await appApiCall(
                "post",
                "update",
                { values: payload },
                { id, entity }
            );
            if (!response?.success) {
                throw new Error(
                    response?.message || "Failed to update shipping address."
                );
            }

            setData(payload);
            setSelectedAddressIds((current) => ({
                ...current,
                shipping: getAddressId(copiedAddress, selectedIndex, "shipping"),
            }));
            form?.setFieldsValue({ shippingAddress: copiedAddress });
            message.success("Shipping address updated to match billing.");
        } catch (error) {
            message.error(error.message || "Failed to update shipping address.");
        } finally {
            setLoading(false);
        }
    };

    const renderAddressBlock = (type) => {
        const addresses = getPartyAddresses(data, type);
        const selectedIndex = addresses.findIndex(
            (address, index) =>
                getAddressId(address, index, type) === selectedAddressIds[type]
        );
        const formAddress = form?.getFieldValue(`${type}Address`);
        const address =
            selectedIndex >= 0
                ? addresses[selectedIndex]
                : hasAddress(formAddress)
                  ? formAddress
                  : addresses[0];
        const title = type === "billing" ? "Billing Address" : "Shipping Address";
        const addressName =
            entity === "tenant" ? data?.companyName : address?.name;

        return (
            <Col xs={24} md={12} key={type}>
                <Card
                    className="party-address-display-card"
                    title={title}
                    extra={
                        <div className="party-address-card__actions">
                            {type === "shipping" && (
                                <Button
                                    type="link"
                                    onClick={handleSameAsBillingDirect}
                                    loading={loading}
                                >
                                    Same as Billing
                                </Button>
                            )}
                            <Button
                                type="link"
                                onClick={() => handleEditClick(type)}
                                disabled={!address}
                            >
                                Edit
                            </Button>
                        </div>
                    }
                >
                    {addresses.length > 1 && (
                        <Select
                            className="party-address-select"
                            value={selectedAddressIds[type] || undefined}
                            placeholder={`Select ${type} address`}
                            options={addresses.map((item, index) => ({
                                value: getAddressId(item, index, type),
                                label: addressLabel(item, index),
                            }))}
                            onChange={(value) => selectAddress(type, value)}
                        />
                    )}
                    {loading && !address ? (
                        <Spin size="small" />
                    ) : address ? (
                        <div className="party-address-card__details">
                            {addressName && <strong>{addressName}</strong>}
                            {address.street1 && <div>{address.street1}</div>}
                            {address.street2 && <div>{address.street2}</div>}
                            <div>
                                {[address.city, address.state]
                                    .filter(Boolean)
                                    .join(", ")}
                                {address.pincode ? ` - ${address.pincode}` : ""}
                            </div>
                            {address.country && <div>{address.country}</div>}
                        </div>
                    ) : (
                        <div className="party-address-card__empty">
                            No {type} address found.
                        </div>
                    )}
                </Card>
            </Col>
        );
    };

    const modalAddresses = editType ? getPartyAddresses(data, editType) : [];

    return (
        <div>
            {id && data && (
                <Row gutter={[16, 16]} className="party-address-grid">
                    {!showShipping && renderAddressBlock("billing")}
                    {renderAddressBlock("shipping")}
                </Row>
            )}

            <Modal
                className="party-address-editor-modal"
                title={`Edit ${editType === "billing" ? "Billing" : "Shipping"} Address`}
                open={open}
                onOk={handleUpdate}
                onCancel={() => {
                    setOpen(false);
                    setEditType(null);
                }}
                okText="Save address"
                confirmLoading={loading}
                destroyOnClose
                width="min(760px, calc(100vw - 32px))"
                maskClosable={false}
            >
                {editType && (
                    <>
                        <p className="party-address-editor-modal__hint">
                            Select the saved address to edit. Other addresses stay unchanged.
                        </p>
                        {modalAddresses.length > 1 && (
                            <div className="party-address-editor-modal__saved-address">
                                <label>Saved address</label>
                                <Select
                                    value={editingAddressId || undefined}
                                    options={modalAddresses.map((address, index) => ({
                                        value: getAddressId(address, index, editType),
                                        label: addressLabel(address, index),
                                    }))}
                                    onChange={handleModalAddressSelect}
                                />
                            </div>
                        )}
                        <Form
                            form={localForm}
                            layout="vertical"
                            className="party-address-editor-form"
                        >
                            <Row gutter={16}>
                                <Col span={24}>
                                    <Form.Item
                                        name={[`${editType}Address`, "name"]}
                                        label="Name / Attention"
                                    >
                                        <Input placeholder="Contact name (optional)" />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name={[`${editType}Address`, "street1"]}
                                        label="Street 1"
                                        rules={[
                                            {
                                                required: true,
                                                message: "Enter the first address line.",
                                            },
                                        ]}
                                    >
                                        <Input placeholder="Building, street, area" />
                                    </Form.Item>
                                </Col>
                                <Col span={24}>
                                    <Form.Item
                                        name={[`${editType}Address`, "street2"]}
                                        label="Street 2"
                                    >
                                        <Input placeholder="Landmark or additional details" />
                                    </Form.Item>
                                </Col>
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        name={[`${editType}Address`, "city"]}
                                        label="City"
                                        rules={[
                                            {
                                                required: true,
                                                message: "Enter the city.",
                                            },
                                        ]}
                                    >
                                        <Input placeholder="City" />
                                    </Form.Item>
                                </Col>
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        name={[`${editType}Address`, "state"]}
                                        label="State"
                                        rules={[
                                            {
                                                required: true,
                                                message: "Select a state.",
                                            },
                                        ]}
                                    >
                                        <Select
                                            showSearch
                                            optionFilterProp="label"
                                            options={CoustomerData.states}
                                            placeholder="Select state"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        name={[`${editType}Address`, "pincode"]}
                                        label="Pincode"
                                        rules={[
                                            {
                                                required: true,
                                                message: "Enter the pincode.",
                                            },
                                        ]}
                                    >
                                        <Input inputMode="numeric" placeholder="Pincode" />
                                    </Form.Item>
                                </Col>
                                <Col xs={24} sm={12}>
                                    <Form.Item
                                        name={[`${editType}Address`, "country"]}
                                        label="Country"
                                    >
                                        <Input placeholder="Country" />
                                    </Form.Item>
                                </Col>
                            </Row>
                        </Form>
                    </>
                )}
            </Modal>
        </div>
    );
};

export default AddressComponent;
