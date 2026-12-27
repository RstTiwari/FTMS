import React, { useEffect, useState } from "react";
import { Checkbox, DatePicker, Form, Input, Modal } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import NotificationHandler from "EventHandler/NotificationHandler";

const emptyValues = {
    displayName: "",
    openingBalance: "",
    asOfDate: dayjs(),
    accountNo: "",
    ifscCode: "",
    upiId: "",
    bankName: "",
    accountHolderName: "",
    printUpiQr: false,
    printBankDetails: false,
};

const valuesFromBank = (bank) => ({
    displayName: bank.displayName || bank.bankName || "",
    openingBalance:
        bank.openingBalance === 0 || bank.openingBalance
            ? String(bank.openingBalance)
            : "",
    asOfDate: bank.asOfDate ? dayjs(bank.asOfDate) : dayjs(),
    accountNo: bank.accountNo || "",
    ifscCode: bank.ifscCode || bank.ifsc || "",
    upiId: bank.upiId || "",
    bankName: bank.bankName || "",
    accountHolderName: bank.accountHolderName || "",
    printUpiQr: Boolean(bank.printUpiQr),
    printBankDetails: Boolean(bank.printBankDetails),
});

const AddBankAccountModal = ({ open, onClose, onSave, saving, bank }) => {
    const [form] = Form.useForm();
    const [lookingUp, setLookingUp] = useState(false);
    const isEdit = Boolean(bank);

    useEffect(() => {
        if (open) {
            form.setFieldsValue(bank ? valuesFromBank(bank) : emptyValues);
        }
    }, [open, form, bank]);

    const lookupIfsc = async () => {
        const ifsc = String(form.getFieldValue("ifscCode") || "")
            .trim()
            .toUpperCase();
        if (!ifsc) {
            NotificationHandler.error("Enter IFSC code");
            return;
        }
        setLookingUp(true);
        try {
            const response = await fetch(`https://ifsc.razorpay.com/${ifsc}`);
            if (!response.ok) {
                throw new Error("IFSC not found");
            }
            const data = await response.json();
            form.setFieldsValue({
                ifscCode: ifsc,
                bankName: data.BANK || form.getFieldValue("bankName"),
            });
        } catch (error) {
            NotificationHandler.error(error.message || "Could not find IFSC");
        }
        setLookingUp(false);
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            await onSave({
                displayName: values.displayName.trim(),
                bankName: (values.bankName || values.displayName).trim(),
                accountHolderName: values.accountHolderName || "",
                accountNo: values.accountNo || "",
                ifscCode: String(values.ifscCode || "").toUpperCase(),
                upiId: values.upiId || "",
                openingBalance: Number(values.openingBalance || 0),
                asOfDate: values.asOfDate
                    ? values.asOfDate.toISOString()
                    : new Date().toISOString(),
                printUpiQr: Boolean(values.printUpiQr),
                printBankDetails: Boolean(values.printBankDetails),
                isPrimary: Boolean(bank?.isPrimary),
                branchName: bank?.branchName || "",
            });
        } catch (error) {
            if (error?.errorFields) return;
            NotificationHandler.error(error.message);
        }
    };

    return (
        <Modal
            open={open}
            footer={null}
            closable={false}
            centered
            width={860}
            onCancel={onClose}
            className="bank-account-modal"
            destroyOnClose
        >
            <div className="bank-account-modal__header">
                <h3>{isEdit ? "Edit Bank Account" : "Add Bank Account"}</h3>
                <button type="button" onClick={onClose} aria-label="Close">
                    ×
                </button>
            </div>
            <Form form={form} layout="vertical" className="bank-account-form">
                <div className="bank-account-form__grid">
                    <Form.Item
                        label="Account Display Name"
                        name="displayName"
                        rules={[
                            {
                                required: true,
                                message: "Enter account display name",
                            },
                        ]}
                    >
                        <Input placeholder="Enter Account Display Name" />
                    </Form.Item>
                    <Form.Item label="Opening Balance" name="openingBalance">
                        <Input placeholder="Enter Opening Balance" />
                    </Form.Item>
                    <Form.Item label="As of Date" name="asOfDate">
                        <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: "100%" }}
                            allowClear={false}
                        />
                    </Form.Item>
                    <Form.Item label="Account Number" name="accountNo">
                        <Input placeholder="Enter Account Number" />
                    </Form.Item>
                    <Form.Item label="IFSC Code" name="ifscCode">
                        <Input
                            placeholder="Enter IFSC"
                            suffix={
                                <SearchOutlined
                                    onClick={lookupIfsc}
                                    style={{
                                        cursor: lookingUp
                                            ? "wait"
                                            : "pointer",
                                    }}
                                />
                            }
                        />
                    </Form.Item>
                    <Form.Item label="UPI ID for QR Code" name="upiId">
                        <Input placeholder="Enter UPI ID" />
                    </Form.Item>
                    <Form.Item label="Bank Name" name="bankName">
                        <Input placeholder="Enter Bank Name" />
                    </Form.Item>
                    <Form.Item
                        label="Account Holder Name"
                        name="accountHolderName"
                    >
                        <Input placeholder="Enter Account Holder Name" />
                    </Form.Item>
                </div>
                <Form.Item
                    name="printUpiQr"
                    valuePropName="checked"
                    className="bank-account-form__check"
                >
                    <Checkbox>
                        Print offline UPI QR on Invoices (Only UPI, No
                        automatic reconciliation)
                    </Checkbox>
                </Form.Item>
                <Form.Item
                    name="printBankDetails"
                    valuePropName="checked"
                    className="bank-account-form__check"
                >
                    <Checkbox>Print Bank Details on Invoices</Checkbox>
                </Form.Item>
            </Form>
            <div className="bank-account-modal__footer">
                <button
                    type="button"
                    className="bank-account-modal__cancel"
                    onClick={onClose}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className="bank-account-modal__save"
                    onClick={handleSave}
                    disabled={saving}
                >
                    Save Details
                </button>
            </div>
        </Modal>
    );
};

export default AddBankAccountModal;
