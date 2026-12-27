import React, { useCallback, useEffect, useState } from "react";
import { Button, Col, Form, Input, InputNumber, Modal, Row, Skeleton } from "antd";
import { SettingOutlined } from "@ant-design/icons";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import { fetchTitleName } from "Helper/PageTitle";
import "./CustomCounters.css";

const formatNumber = (prefix, number, suffix) => {
    const normalizedPrefix = String(prefix || "").trim().toUpperCase();
    const normalizedSuffix = String(suffix || "").trim().toUpperCase();
    if (number === undefined || number === null || number === "") return "";
    return `${normalizedPrefix ? `${normalizedPrefix}-` : ""}${number}${normalizedSuffix}`;
};

const CustomInputWithModal = ({
    parentForm,
    preFillValue,
    updateInForm,
    width,
    entity,
}) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [inputValue, setInputValue] = useState("");
    const [loading, setLoading] = useState(false);
    const { appApiCall } = useAuth();
    const [form] = Form.useForm();
    const documentName =
        fetchTitleName(entity) ||
        String(entity || "document")
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replace(/s$/, "");
    const previewPrefix = Form.useWatch("prefix", form);
    const previewNumber = Form.useWatch("nextNumber", form);
    const previewSuffix = Form.useWatch("suffix", form);
    const preview = formatNumber(previewPrefix, previewNumber, previewSuffix);

    const fetchCountersNumber = useCallback(
        async (type) => {
            if (type === "update") {
                const prefix = parentForm?.getFieldValue("prefix");
                const number = parentForm?.getFieldValue("no");
                const suffix = parentForm?.getFieldValue("suffix");
                form.setFieldsValue({
                    prefix: prefix || "",
                    nextNumber: number,
                    suffix: suffix || "",
                });
                setInputValue(formatNumber(prefix, number, suffix));
                return;
            }

            setLoading(true);
            try {
                const response = await appApiCall(
                    "get",
                    "fetchCountersNumber",
                    {},
                    { entityName: entity }
                );
                if (!response?.success) {
                    throw new Error(response?.message || "Unable to load numbering.");
                }

                const { prefix = "", nextNumber = 1, suffix = "" } =
                    response.result || {};
                parentForm?.setFieldsValue({
                    prefix,
                    no: nextNumber,
                    suffix,
                });
                form.setFieldsValue({
                    prefix,
                    nextNumber,
                    suffix,
                });
                setInputValue(formatNumber(prefix, nextNumber, suffix));
            } catch (error) {
                NotificationHandler.error(error.message || "Unable to load numbering.");
            } finally {
                setLoading(false);
            }
        },
        [appApiCall, entity, form, parentForm]
    );

    useEffect(() => {
        const hasExistingNumber =
            preFillValue !== undefined &&
            preFillValue !== null &&
            preFillValue !== "";
        fetchCountersNumber(hasExistingNumber ? "update" : "create");
    }, [fetchCountersNumber, preFillValue]);

    const openModal = () => {
        form.setFieldsValue({
            prefix: parentForm?.getFieldValue("prefix") || "",
            nextNumber: parentForm?.getFieldValue("no"),
            suffix: parentForm?.getFieldValue("suffix") || "",
        });
        setModalVisible(true);
    };

    const closeModal = () => setModalVisible(false);

    const handleFormFinish = (values) => {
        const prefix = String(values.prefix || "").trim().toUpperCase();
        const nextNumber = Number(values.nextNumber);
        const suffix = String(values.suffix || "").trim().toUpperCase();
        parentForm?.setFieldsValue({
            prefix,
            no: nextNumber,
            suffix,
        });
        updateInForm?.(nextNumber);
        const formatted = formatNumber(prefix, nextNumber, suffix);
        setInputValue(formatted);
        closeModal();
    };

    return (
        <div className="counter-number-field" style={{ width }}>
            {inputValue ? (
                <Input
                    aria-label={`${documentName} number`}
                    className="counter-number-field__input"
                    value={inputValue}
                    readOnly
                    suffix={
                        <Button
                            type="text"
                            size="small"
                            aria-label={`Configure ${documentName} number`}
                            icon={<SettingOutlined />}
                            onClick={openModal}
                            disabled={loading}
                        />
                    }
                />
            ) : (
                <Skeleton.Input active block />
            )}

            <Modal
                className="counter-config-modal"
                open={modalVisible}
                onCancel={closeModal}
                title={
                    <div className="counter-config-modal__heading">
                        <span className="counter-config-modal__icon">
                            <SettingOutlined />
                        </span>
                        <div>
                            <div>Configure {documentName} number</div>
                            <span>Set the format used for this document.</span>
                        </div>
                    </div>
                }
                footer={null}
                destroyOnClose
                width={600}
                maskClosable={false}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleFormFinish}
                    className="counter-config-form"
                >
                    <div className="counter-config-preview">
                        <span>Next {documentName} number</span>
                        <strong>{preview || "Enter a number to preview"}</strong>
                    </div>

                    <Row gutter={16}>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="prefix"
                                label="Prefix"
                                rules={[
                                    {
                                        required: true,
                                        message: "Enter a prefix.",
                                    },
                                    {
                                        pattern: /^[A-Za-z0-9\s/-]+$/,
                                        message: "Use letters, numbers, spaces, / or -.",
                                    },
                                ]}
                            >
                                <Input
                                    maxLength={16}
                                    placeholder={`${documentName} prefix`}
                                    autoCapitalize="characters"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="nextNumber"
                                label={`Next ${documentName} number`}
                                rules={[
                                    {
                                        required: true,
                                        message: "Enter the next number.",
                                    },
                                ]}
                            >
                                <InputNumber
                                    min={1}
                                    precision={0}
                                    controls={false}
                                    style={{ width: "100%" }}
                                    placeholder="e.g. 101"
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item
                                name="suffix"
                                label="Suffix"
                                rules={[
                                    {
                                        pattern: /^[A-Za-z]?$/,
                                        message: "Use one letter or leave it empty.",
                                    },
                                ]}
                            >
                                <Input
                                    maxLength={1}
                                    placeholder="Optional"
                                    autoCapitalize="characters"
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <div className="counter-config-actions">
                        <Button onClick={closeModal}>Cancel</Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={loading}
                        >
                            Save numbering
                        </Button>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default CustomInputWithModal;
