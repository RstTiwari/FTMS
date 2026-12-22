import React, { useState } from "react";
import {
    Form,
    Row,
    Col,
    Input,
    DatePicker,
    Select,
    Button,
    Typography,
    message,
} from "antd";
import FormItemCol from "components/Comman/FormItemCol";

const PaymentForm = ({ form, initialValue = {}, isUpdate,entity }) => {
    const paymentType = Form.useWatch("paymentType", form);

    const handleItemUpdate = (value, fieldName) => {
        if (fieldName === "customer") {
            form.setFieldsValue({ customer: value });
        } else if (fieldName === "paymentMode") {
            form.setFieldsValue({ paymentMode: value });
        } else if (fieldName === "paymentDate") {
            form.setFieldsValue({ paymentDate: value });
        } else if (fieldName === "no") {
            form.setFieldsValue({ no: value });
        } else {
        }
    };

    return (
        <div>
            <Row>
                <Col span={24}>
                    <FormItemCol
                        label="Select Customer"
                        name="customer"
                        required={true}
                        labelCol={{ span: 12 }}
                        rules={[
                            {
                                required: true,
                                message: "Plese Select Customer",
                            },
                        ]}
                        labelAlign="left"
                        width={"25vw"}
                        entity={"customers"}
                        fieldName={"name"}
                        updateInForm={(value) => {
                            handleItemUpdate(value, "customer");
                        }}
                        onlyShippingAddress={true}
                        preFillValue={form.getFieldValue("customer")?.name}
                        type={"options"}
                        disabled={form.getFieldValue("customer")?.name || ""} // if value availbel mark as disabled
                        form= {form}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol name="prefix" required={true} hidden={true} />
                    <FormItemCol
                        label="Payment No"
                        name="no"
                        required={true}
                        labelCol={{ span: 12 }}
                        rules={[
                            {
                                required: true,
                                message: "Plese Select Customer",
                            },
                        ]}
                        labelAlign="left"
                        width={"25vw"}
                        fieldName={"name"}
                        updateInForm={(value) => {
                            handleItemUpdate(value, "no");
                        }}
                        entity={entity}
                        onlyShippingAddress={true}
                        preFillValue={form.getFieldValue("no")?.name}
                        parentForm = {form}
                        type={"counters"}
                        disabled={form.getFieldValue("no")?.name}
                        form ={form}
                    />
                    <FormItemCol name="suffix" hidden={true} />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Payment Date"
                        name="paymentDate"
                        required={true}
                        width={"25vw"}
                        rules={[
                            {
                                required: true,
                                message: "Please Select Date",
                            },
                        ]}
                        labelAlign="left"
                        labelCol={{ span: 12 }}
                        type={"date"}
                        updateInForm={(value) =>
                            handleItemUpdate(value, "paymentDate")
                        }
                        preFillValue={form.getFieldValue("paymentDate")}
                        form ={form}
                    />
                </Col>
                 <Col span={24}>
                    <FormItemCol
                        label="Payment Type"
                        name="paymentType"
                        required={true}
                        labelAlign="left"
                        labelCol={{ span: 12 }}
                        width={"25vw"}
                        type={"selectcomponent"}
                        fieldName={"paymentType"}
                        entity={"Payment Type"}
                        form={form}
                        options={[
                            { label: "ADVANCE", value: "ADVANCE" },
                            { label: "AFTER DISPATCH", value: "AFTER_DISPATCH" },
                            { label: "OTHER", value: "OTHER" }
                        ]}
                        rules={[{ required: true, message: "Payment Type is required" }]}
                        preFillValue={form.getFieldValue("paymentType")}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Payment Mode"
                        name="paymentMode"
                        labelAlign="left"
                        labelCol={{ span: 12 }}
                        type={"paymentmode"}
                        width={"25vw"}
                        required={true}
                        rules={[{ required: true, message: "Payment Mode is required" }]}
                        entity="Payment Mode"
                        entityName={"paymentMode"}
                        updateInForm={(value) => {
                            handleItemUpdate(value, "paymentMode");
                        }}
                        preFillValue={form.getFieldValue("paymentMode")}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Reference"
                        name="ref"
                        tooltip={"Check No or UPI Transaction No"}
                        labelAlign="left"
                        labelCol={{ span: 12 }}
                        type={"input"}
                        width={"25vw"}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Received Amount(Rs)"
                        name="amount"
                        labelAlign="left"
                        required={true}
                        type={"number"}
                        width={"25vw"}
                        labelCol={{ span: 12 }}
                        rules={[
                            {
                                required: true,
                                message: "Amount need to specified",
                            },
                            () => ({
                                validator(_, value) {
                                    if (value === undefined || value === null) {
                                        return Promise.reject(new Error("Amount need to specified"));
                                    }
                                    if (paymentType === "ADVANCE" && Number(value) <= 0) {
                                        return Promise.reject(new Error("Advance amount must be greater than zero"));
                                    }
                                    if (paymentType === "OTHER" && Number(value) <= 0) {
                                        return Promise.reject(new Error("Other payment amount cannot be zero"));
                                    }
                                    if (Number(value) < 0) {
                                        return Promise.reject(new Error("Amount cannot be negative"));
                                    }
                                    return Promise.resolve();
                                },
                            }),
                        ]}
                        preFillValue={form.getFieldValue('amount')}
                        disabled={isUpdate}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Select bank"
                        name="bank"
                        labelAlign="left"
                        width={"25vw"}
                        required={true}
                        form={form}
                        rules={[{ required: true, message: "Bank Selection is Required" }]}
                        labelCol={{ span: 12 }}
                        updateInForm={(val) => (form.setFieldValue("bank", val), console.log(val, "vallll"))}
                        preFillValue={form.getFieldValue("bank")}
                        type={"bank"}
                    />
                </Col>

                <Col span={24}>
                    <FormItemCol
                        label={"NOTE"}
                        name={"note"}
                        labelAlign="left"
                        tooltip={"Remark or Comment"}
                        labelCol={{ span: 12 }}
                        type={"input"}
                        width={"25vw"}
                    />
                </Col>
                <Col span={24}>
                    <FormItemCol
                        label="Quote No"
                        name="quoteNo"
                        required={paymentType === "ADVANCE" || paymentType === "AFTER_DISPATCH"}
                        labelAlign="left"
                        labelCol={{ span: 12 }}
                        width={"25vw"}
                        type={"number"}
                        preFillValue={form.getFieldValue("quoteNo")}
                        rules={[
                            {
                                validator(_, value) {
                                    if (["ADVANCE", "AFTER_DISPATCH"].includes(paymentType)
                                        && (value === undefined || value === null || value <= 0)) {
                                        return Promise.reject(new Error("Quote No is required"));
                                    }
                                    if (value !== undefined && value !== null && value <= 0) {
                                        return Promise.reject(new Error("Enter a valid quote number"));
                                    }
                                    return Promise.resolve();
                                },
                            },
                        ]}
                    />
                </Col>
               
            </Row>
        </div>
    );
};

export default PaymentForm;
