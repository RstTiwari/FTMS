import React, { useEffect, useState } from "react";
import {
    Button,
    Dropdown,
    Form,
    Input,
    Select,
    Tabs,
} from "antd";
import {
    DeleteOutlined,
    EditOutlined,
    EyeInvisibleOutlined,
    EyeOutlined,
    MoreOutlined,
    PlusOutlined,
} from "@ant-design/icons";
import CustomerData from "Data/CoustomerData";

const GST_TYPES = [
    { label: "Unregistered/Consumer", value: "Unregistered/Consumer" },
    { label: "Registered Business - Regular", value: "Registered Business - Regular" },
    { label: "Registered Business - Composition", value: "Registered Business - Composition" },
    { label: "Overseas", value: "Overseas" },
    { label: "Special Economic Zone", value: "Special Economic Zone" },
    { label: "Deemed Export", value: "Deemed Export" },
    { label: "Tax Deductor", value: "Tax Deductor" },
    { label: "SEZ Developer", value: "SEZ Developer" },
];

const GST_STATE_CODES = {
    "01": "Jammu and Kashmir",
    "02": "Himachal Pradesh",
    "03": "Punjab",
    "04": "Chandigarh",
    "05": "Uttarakhand",
    "06": "Haryana",
    "07": "Delhi",
    "08": "Rajasthan",
    "09": "Uttar Pradesh",
    10: "Bihar",
    11: "Sikkim",
    12: "Arunachal Pradesh",
    13: "Nagaland",
    14: "Manipur",
    15: "Mizoram",
    16: "Tripura",
    17: "Meghalaya",
    18: "Assam",
    19: "West Bengal",
    20: "Jharkhand",
    21: "Odisha",
    22: "Chhattisgarh",
    23: "Madhya Pradesh",
    24: "Gujarat",
    27: "Maharashtra",
    29: "Karnataka",
    30: "Goa",
    32: "Kerala",
    33: "Tamil Nadu",
    34: "Puducherry",
    36: "Telangana",
    37: "Andhra Pradesh",
};

const COUNTRIES = [
    { label: "India", value: "India" },
    { label: "Nepal", value: "Nepal" },
    { label: "Bangladesh", value: "Bangladesh" },
    { label: "United Arab Emirates", value: "United Arab Emirates" },
    { label: "United States", value: "United States" },
];

const emptyAddress = () => ({
    street1: "",
    street2: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    text: "",
});

const hasAddress = (addr = {}) =>
    Boolean(
        addr.street1 ||
            addr.street2 ||
            addr.city ||
            addr.state ||
            addr.pincode ||
            addr.text
    );

const formatAddress = (addr = {}) =>
    [
        addr.street1 || addr.text,
        addr.street2,
        [addr.city, addr.state].filter(Boolean).join(", ") +
            (addr.pincode ? `-${addr.pincode}` : ""),
        addr.country || "India",
    ]
        .filter((line) => String(line || "").replace(/[-,]/g, "").trim())
        .join("\n");

const AddressColumn = ({ title, addresses, onChange, onDraftChange }) => {
    const [draft, setDraft] = useState(emptyAddress());
    const [detailed, setDetailed] = useState(false);
    const [editingIndex, setEditingIndex] = useState(-1);
    const [adding, setAdding] = useState(!addresses.length);

    useEffect(() => {
        if (!addresses.length) setAdding(true);
    }, [addresses.length]);

    const updateDraft = (nextDraft) => {
        setDraft(nextDraft);
        onDraftChange?.(nextDraft);
    };

    const resetDraft = () => {
        updateDraft(emptyAddress());
        setDetailed(false);
        setEditingIndex(-1);
        setAdding(false);
    };

    const saveDraft = () => {
        if (!hasAddress(draft)) return;
        const next = [...addresses];
        const saved = {
            ...draft,
            street1: draft.street1 || draft.text,
            country: draft.country || "India",
        };
        if (editingIndex >= 0) next[editingIndex] = saved;
        else next.push(saved);
        onChange(next);
        resetDraft();
    };

    const startAdd = () => {
        updateDraft(emptyAddress());
        setDetailed(false);
        setEditingIndex(-1);
        setAdding(true);
    };

    const startEdit = (index) => {
        updateDraft({ ...emptyAddress(), ...addresses[index] });
        setDetailed(true);
        setEditingIndex(index);
        setAdding(true);
    };

    const removeAddress = (index) => {
        onChange(addresses.filter((_, itemIndex) => itemIndex !== index));
        if (!addresses.length || addresses.length === 1) setAdding(true);
    };

    const makeDefault = (index) => {
        if (index === 0) return;
        const next = [...addresses];
        const [selected] = next.splice(index, 1);
        onChange([selected, ...next]);
    };

    return (
        <div className="party-address-col">
            <div className="party-address-title">{title}</div>
            {addresses.length > 0 && (
                <button type="button" className="party-add-address" onClick={startAdd}>
                    <PlusOutlined /> Add New Address
                </button>
            )}
            {addresses.map((addr, index) => (
                <div
                    key={addr._id || `${title}-${index}`}
                    className={`party-address-card ${index === 0 ? "is-default" : ""}`}
                    onClick={() => makeDefault(index)}
                >
                    <pre>{formatAddress(addr)}</pre>
                    <Dropdown
                        trigger={["click"]}
                        menu={{
                            items: [
                                {
                                    key: "edit",
                                    icon: <EditOutlined />,
                                    label: "Edit",
                                },
                                {
                                    key: "delete",
                                    icon: <DeleteOutlined />,
                                    label: "Delete",
                                    danger: true,
                                },
                            ],
                            onClick: ({ key, domEvent }) => {
                                domEvent?.stopPropagation();
                                if (key === "edit") startEdit(index);
                                if (key === "delete") removeAddress(index);
                            },
                        }}
                    >
                        <button
                            type="button"
                            className="party-address-more"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <MoreOutlined />
                        </button>
                    </Dropdown>
                </div>
            ))}
            {(adding || !addresses.length) && (
                <div className="party-address-editor">
                    {!detailed ? (
                        <Input.TextArea
                            rows={4}
                            placeholder={title}
                            value={draft.text || draft.street1}
                            onChange={(event) =>
                                updateDraft({
                                    ...draft,
                                    text: event.target.value,
                                    street1: event.target.value,
                                })
                            }
                        />
                    ) : (
                        <div className="party-address-fields">
                            <Input
                                placeholder="Address Line 1"
                                value={draft.street1}
                                    onChange={(event) =>
                                        updateDraft({ ...draft, street1: event.target.value })
                                    }
                            />
                            <Input
                                placeholder="Address Line 2"
                                value={draft.street2}
                                    onChange={(event) =>
                                        updateDraft({ ...draft, street2: event.target.value })
                                    }
                            />
                            <div className="party-address-row">
                                <Input
                                    placeholder="City"
                                    value={draft.city}
                                    onChange={(event) =>
                                        updateDraft({ ...draft, city: event.target.value })
                                    }
                                />
                                <Select
                                    placeholder="Select State"
                                    options={CustomerData.states}
                                    value={draft.state || undefined}
                                    onChange={(value) => updateDraft({ ...draft, state: value })}
                                />
                            </div>
                            <Input
                                placeholder="Pincode"
                                value={draft.pincode}
                                    onChange={(event) =>
                                        updateDraft({ ...draft, pincode: event.target.value })
                                    }
                            />
                            <Select
                                options={COUNTRIES}
                                value={draft.country || "India"}
                                onChange={(value) => updateDraft({ ...draft, country: value })}
                            />
                        </div>
                    )}
                    <button
                        type="button"
                        className="party-toggle-detail"
                        onClick={() => setDetailed((open) => !open)}
                    >
                        {detailed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                        {detailed ? " Hide Detailed Address" : " Show Detailed Address"}
                    </button>
                    <div className="party-address-actions">
                        <Button size="small" onClick={resetDraft}>
                            Cancel
                        </Button>
                        <Button
                            size="small"
                            type="primary"
                            disabled={!hasAddress(draft)}
                            onClick={saveDraft}
                        >
                            Save
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};

export const collectPartyValues = (form, values = {}) => {
    const allValues = { ...form.getFieldsValue(true), ...values };
    const billingAddresses = [...(allValues.billingAddresses || [])];
    const shippingAddresses = [...(allValues.shippingAddresses || [])];
    if (!billingAddresses.length && hasAddress(allValues.billingAddress)) {
        billingAddresses.push(allValues.billingAddress);
    }
    if (!shippingAddresses.length && hasAddress(allValues.shippingAddress)) {
        shippingAddresses.push(allValues.shippingAddress);
    }
    if (hasAddress(allValues.billingDraft)) billingAddresses.push(allValues.billingDraft);
    if (hasAddress(allValues.shippingDraft)) shippingAddresses.push(allValues.shippingDraft);
    return {
        ...allValues,
        billingAddresses,
        shippingAddresses,
        billingAddress: billingAddresses[0] || allValues.billingAddress,
        shippingAddress: shippingAddresses[0] || allValues.shippingAddress,
    };
};

const readAddressList = (form, arrayName, singleName) => {
    const values = form.getFieldsValue(true) || {};
    if (Array.isArray(values[arrayName]) && values[arrayName].length) {
        return values[arrayName];
    }
    return hasAddress(values[singleName]) ? [values[singleName]] : [];
};

const CoustomersForm = ({ form, prefillName }) => {
    useEffect(() => {
        if (prefillName) {
            form.setFieldsValue({ name: prefillName });
        }
    }, [form, prefillName]);
    const [billingList, setBillingList] = useState(() =>
        readAddressList(form, "billingAddresses", "billingAddress")
    );
    const [shippingList, setShippingList] = useState(() =>
        readAddressList(form, "shippingAddresses", "shippingAddress")
    );

    useEffect(() => {
        const billing = readAddressList(form, "billingAddresses", "billingAddress");
        const shipping = readAddressList(form, "shippingAddresses", "shippingAddress");
        if (billing.length) setBillingList(billing);
        if (shipping.length) setShippingList(shipping);
    }, [form]);

    const setBilling = (list) => {
        setBillingList(list);
        form.setFieldsValue({
            billingAddresses: list,
            billingAddress: list[0] || emptyAddress(),
            state: form.getFieldValue("state") || list[0]?.state,
        });
    };

    const setShipping = (list) => {
        setShippingList(list);
        form.setFieldsValue({
            shippingAddresses: list,
            shippingAddress: list[0] || emptyAddress(),
        });
    };

    const onGstChange = (event) => {
        const gstNo = event.target.value?.toUpperCase() || "";
        form.setFieldsValue({ gstNo });
        if (gstNo.length >= 2) {
            const mappedState = GST_STATE_CODES[gstNo.slice(0, 2)];
            if (mappedState) form.setFieldsValue({ state: mappedState });
        }
        if (gstNo.length === 15) {
            form.setFieldsValue({ gstType: "Registered Business - Regular" });
        }
    };

    return (
        <div className="party-form">
            <Form.Item name="isDemo" hidden>
                <Input />
            </Form.Item>

            <div className="party-form-top">
                <Form.Item
                    name="name"
                    rules={[{ required: true, message: "Please Provide Party Name" }]}
                >
                    <Input placeholder="Party Name *" />
                </Form.Item>
                <Form.Item name="gstNo">
                    <Input placeholder="GSTIN" onChange={onGstChange} maxLength={15} />
                </Form.Item>
                <Form.Item name="phone">
                    <Input placeholder="Phone Number" maxLength={10} />
                </Form.Item>
            </div>

            <Tabs
                className="party-form-tabs"
                items={[
                    {
                        key: "gst",
                        label: "GST & Address",
                        children: (
                            <div className="party-gst-grid">
                                <div className="party-gst-fields">
                                    <Form.Item name="gstType" initialValue="Unregistered/Consumer" label="GST Type">
                                        <Select options={GST_TYPES} />
                                    </Form.Item>
                                    <Form.Item name="state" label="State">
                                        <Select
                                            placeholder="State"
                                            options={CustomerData.states}
                                            allowClear
                                        />
                                    </Form.Item>
                                    <Form.Item name="email" label="Email ID">
                                        <Input placeholder="Email ID" />
                                    </Form.Item>
                                </div>
                                <AddressColumn
                                    title="Billing Address"
                                    addresses={billingList}
                                    onChange={setBilling}
                                    onDraftChange={(draft) =>
                                        form.setFieldsValue({ billingDraft: draft })
                                    }
                                />
                                <AddressColumn
                                    title="Shipping Address"
                                    addresses={shippingList}
                                    onChange={setShipping}
                                    onDraftChange={(draft) =>
                                        form.setFieldsValue({ shippingDraft: draft })
                                    }
                                />
                            </div>
                        ),
                    },
                    {
                        key: "credit",
                        label: (
                            <span>
                                Credit & Balance <em className="party-new-badge">New</em>
                            </span>
                        ),
                        children: (
                            <div className="party-credit-grid">
                                <Form.Item name="advanceAmount" label="Opening Balance">
                                    <Input placeholder="Opening Balance" type="number" />
                                </Form.Item>
                                <Form.Item
                                    name="openingBalanceType"
                                    initialValue="receive"
                                    label="Opening Balance Type"
                                >
                                    <Select
                                        options={[
                                            { label: "To Receive", value: "receive" },
                                            { label: "To Pay", value: "pay" },
                                        ]}
                                    />
                                </Form.Item>
                                <Form.Item shouldUpdate noStyle>
                                    {() => {
                                        const amount = Number(form.getFieldValue("advanceAmount") || 0);
                                        const kind = form.getFieldValue("openingBalanceType") || "receive";
                                        return (
                                            <div className="party-balance-lines">
                                                <div>
                                                    <span>Total to Pay</span>
                                                    <strong className="is-pay">
                                                        {kind === "pay" ? amount.toFixed(2) : "0.00"}
                                                    </strong>
                                                </div>
                                                <div>
                                                    <span>Total Paid</span>
                                                    <strong>0.00</strong>
                                                </div>
                                                <div>
                                                    <span>Total to Receive</span>
                                                    <strong className="is-receive">
                                                        {kind === "receive" ? amount.toFixed(2) : "0.00"}
                                                    </strong>
                                                </div>
                                            </div>
                                        );
                                    }}
                                </Form.Item>
                            </div>
                        ),
                    },
                    {
                        key: "additional",
                        label: "Additional Fields",
                        children: (
                            <div className="party-additional-grid">
                                <Form.Item name="type" initialValue="CUSTOMER" label="Type">
                                    <Select
                                        options={[
                                            { label: "Customer", value: "CUSTOMER" },
                                            { label: "Vendor", value: "VENDOR" },
                                            { label: "Both", value: "BOTH" },
                                        ]}
                                        onChange={(value) => {
                                            form.setFieldsValue({
                                                type: value,
                                                openingBalanceType:
                                                    value === "VENDOR" ? "pay" : "receive",
                                            });
                                        }}
                                    />
                                </Form.Item>
                                <Form.Item name="alternateEmail" label="Alternate Email">
                                    <Input />
                                </Form.Item>
                                <Form.Item name="panNo" label="Pan No">
                                    <Input />
                                </Form.Item>
                                <Form.Item name="contactPerson" label="Contact Person">
                                    <Input />
                                </Form.Item>
                                <Form.Item name="mfgNo" label="MFG No">
                                    <Input />
                                </Form.Item>
                                <Form.Item name="msmebNo" label="MSME REG NO">
                                    <Input />
                                </Form.Item>
                            </div>
                        ),
                    },
                ]}
            />
        </div>
    );
};

export default CoustomersForm;
