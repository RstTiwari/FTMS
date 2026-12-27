import React, { useEffect, useMemo, useState } from "react";
import {
    Button,
    Checkbox,
    Col,
    Collapse,
    Divider,
    Form,
    Input,
    Modal,
    Row,
    AutoComplete,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { DeleteOutline } from "@mui/icons-material";
import { useParams } from "react-router-dom";
import NotificationHandler from "EventHandler/NotificationHandler";
import { useAuth } from "state/AuthProvider";

const { Panel } = Collapse;

const APPLICABLE_DOCUMENTS = [
    { label: "Sales Invoice", value: "salesInvoice" },
    { label: "Sale Order", value: "saleOrder" },
    { label: "Delivery Challan", value: "deliveryChallan" },
    { label: "Estimation/Quotation", value: "estimationQuotation" },
    { label: "Purchase Bill", value: "purchaseBill" },
    { label: "Purchase Order", value: "purchaseOrder" },
    { label: "Proforma Invoice", value: "proformaInvoice" },
];

const normalizeOption = (option) =>
    typeof option === "string" ? { value: option } : option || {};

const ReusableTextList = ({
    form,
    name,
    label,
    addLabel,
    panelTitle,
    width = "75vw",
    options = [],
    organizationMode = false,
    withApplicability = false,
    documentTarget,
}) => {
    const [modalForm] = Form.useForm();
    const [modalOpen, setModalOpen] = useState(false);
    const [activeRow, setActiveRow] = useState(null);
    const [openDropdownRow, setOpenDropdownRow] = useState(null);
    const [savedOptions, setSavedOptions] = useState(options);
    const { adminApiCall } = useAuth();
    const { tenantId } = useParams();

    useEffect(() => {
        setSavedOptions(options || []);
    }, [options]);

    const availableOptions = useMemo(
        () =>
            (savedOptions || [])
                .map(normalizeOption)
                .filter((option) => option.value)
                .filter((option) => {
                    if (name !== "terms" || !documentTarget) return true;
                    if (!Array.isArray(option.appliesTo)) {
                        return documentTarget === "estimationQuotation";
                    }
                    return option.appliesTo.includes(documentTarget);
                }),
        [documentTarget, name, savedOptions]
    );

    const openAddNew = (row) => {
        setActiveRow(row);
        modalForm.setFieldsValue({
            value: "",
            appliesTo: [documentTarget || "estimationQuotation"],
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setActiveRow(null);
        modalForm.resetFields();
    };

    const saveNew = async () => {
        let values;
        try {
            values = await modalForm.validateFields();
        } catch (error) {
            if (error?.errorFields) return;
            throw error;
        }

        const newOption = {
            value: values.value.trim(),
            ...(withApplicability ? { appliesTo: values.appliesTo } : {}),
        };

        if (organizationMode) {
            const currentValues = form.getFieldValue(name) || [];
            form.setFieldValue(name, [...currentValues, newOption]);
            closeModal();
            return;
        }

        const currentOptions = (savedOptions || []).map(normalizeOption);
        const existingIndex = currentOptions.findIndex(
            (option) =>
                option.value?.trim().toLowerCase() ===
                newOption.value.toLowerCase()
        );
        let updatedOptions;
        if (existingIndex >= 0) {
            const existingOption = currentOptions[existingIndex];
            updatedOptions = [...currentOptions];
            updatedOptions[existingIndex] = {
                ...existingOption,
                ...newOption,
                ...(withApplicability
                    ? {
                          appliesTo: [
                              ...new Set([
                                  ...(existingOption.appliesTo || []),
                                  ...(newOption.appliesTo || []),
                              ]),
                          ],
                      }
                    : {}),
            };
        } else {
            updatedOptions = [...currentOptions, newOption];
        }
        const response = await adminApiCall(
            "post",
            "update",
            { values: { [name]: updatedOptions } },
            { entity: "tenant", tenantId }
        );

        if (!response?.success) {
            NotificationHandler.error(
                response?.message || `Unable to save ${label.toLowerCase()}`
            );
            return;
        }

        setSavedOptions(updatedOptions);
        if (activeRow !== null) {
            const fieldName =
                name === "notes"
                    ? [name, activeRow]
                    : [name, activeRow, "value"];
            form.setFieldValue(fieldName, newOption.value);
        }
        closeModal();
    };

    return (
        <Col style={{ width }}>
            <Collapse
                defaultActiveKey={["1"]}
                expandIconPosition="right"
                style={{ backgroundColor: "#fff", marginBottom: 16 }}
            >
                <Panel header={panelTitle} key="1">
                    <Form.List name={name}>
                        {(fields, { add, remove }) => (
                            <>
                                <Row
                                    justify="start"
                                    style={{ marginBottom: 12 }}
                                >
                                    <Button
                                        type="link"
                                        icon={<PlusOutlined />}
                                        onClick={() => {
                                            if (organizationMode) {
                                                openAddNew(null);
                                            } else {
                                                add(
                                                    name === "notes"
                                                        ? ""
                                                        : { value: "" }
                                                );
                                            }
                                        }}
                                        style={{
                                            color: "#22b378",
                                            paddingLeft: 0,
                                        }}
                                    >
                                        {addLabel}
                                    </Button>
                                </Row>

                                {fields.map(({ key, name: rowName, ...rest }) => (
                                    <Row
                                        key={key}
                                        align="middle"
                                        gutter={8}
                                        style={{ marginBottom: 8 }}
                                    >
                                        <Col flex="32px">
                                            <DeleteOutline
                                                onClick={() => remove(rowName)}
                                                style={{
                                                    color: "red",
                                                    cursor: "pointer",
                                                }}
                                            />
                                        </Col>
                                        <Col flex="1">
                                            <Form.Item
                                                {...rest}
                                                name={
                                                    organizationMode ||
                                                    name !== "notes"
                                                        ? [rowName, "value"]
                                                        : [rowName]
                                                }
                                                style={{ marginBottom: 0 }}
                                            >
                                                {organizationMode ? (
                                                    <Input.TextArea
                                                        autoSize={{
                                                            minRows: 1,
                                                            maxRows: 4,
                                                        }}
                                                        placeholder={`Enter ${label.toLowerCase()}`}
                                                    />
                                                ) : (
                                                    <AutoComplete
                                                        open={
                                                            openDropdownRow ===
                                                            rowName
                                                        }
                                                        onFocus={() =>
                                                            setOpenDropdownRow(
                                                                rowName
                                                            )
                                                        }
                                                        onBlur={() =>
                                                            setOpenDropdownRow(
                                                                null
                                                            )
                                                        }
                                                        onSelect={() =>
                                                            setOpenDropdownRow(
                                                                null
                                                            )
                                                        }
                                                        placeholder={`Select or enter ${label.toLowerCase()}`}
                                                        options={availableOptions.map(
                                                            (option) => ({
                                                                value: option.value,
                                                            })
                                                        )}
                                                        notFoundContent={`No saved ${label.toLowerCase()}s`}
                                                        filterOption={(
                                                            inputValue,
                                                            option
                                                        ) =>
                                                            option?.value
                                                                ?.toLowerCase()
                                                                .includes(
                                                                    inputValue.toLowerCase()
                                                                )
                                                        }
                                                        dropdownRender={(menu) => (
                                                            <>
                                                                {menu}
                                                                <Divider
                                                                    style={{
                                                                        margin: "4px 0",
                                                                    }}
                                                                />
                                                                <Button
                                                                    type="link"
                                                                    icon={
                                                                        <PlusOutlined />
                                                                    }
                                                                    onMouseDown={(
                                                                        event
                                                                    ) =>
                                                                        event.preventDefault()
                                                                    }
                                                                    onClick={() => {
                                                                        setOpenDropdownRow(
                                                                            null
                                                                        );
                                                                        openAddNew(
                                                                            rowName
                                                                        );
                                                                    }}
                                                                >
                                                                    Add New{" "}
                                                                    {label}
                                                                </Button>
                                                            </>
                                                        )}
                                                    />
                                                )}
                                            </Form.Item>
                                            {organizationMode &&
                                                withApplicability && (
                                                    <Form.Item
                                                        {...rest}
                                                        name={[
                                                            rowName,
                                                            "appliesTo",
                                                        ]}
                                                        style={{
                                                            marginTop: 8,
                                                            marginBottom: 0,
                                                        }}
                                                    >
                                                        <Checkbox.Group
                                                            options={
                                                                APPLICABLE_DOCUMENTS
                                                            }
                                                        />
                                                    </Form.Item>
                                                )}
                                        </Col>
                                    </Row>
                                ))}
                            </>
                        )}
                    </Form.List>
                </Panel>
            </Collapse>

            <Modal
                title={`Add ${label}`}
                open={modalOpen}
                onCancel={closeModal}
                onOk={saveNew}
                okText="Save Changes"
                cancelText="No, Cancel"
                destroyOnClose
            >
                <Form form={modalForm} layout="vertical">
                    <Form.Item
                        label={label}
                        name="value"
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: `Please enter ${label.toLowerCase()}`,
                            },
                        ]}
                    >
                        <Input.TextArea
                            rows={8}
                            placeholder={`Paste/Write your ${label.toLowerCase()} here`}
                        />
                    </Form.Item>
                    {withApplicability && (
                        <Form.Item
                            label="Applicable for"
                            name="appliesTo"
                            rules={[
                                {
                                    type: "array",
                                    min: 1,
                                    required: true,
                                    message:
                                        "Select at least one document type",
                                },
                            ]}
                        >
                            <Checkbox.Group
                                options={APPLICABLE_DOCUMENTS}
                            />
                        </Form.Item>
                    )}
                </Form>
            </Modal>
        </Col>
    );
};

export default ReusableTextList;
