import React, { useState, useEffect } from "react";
import { Form, Select, Col, Row } from "antd";
import FormItemCol from "components/Comman/FormItemCol";
import Taglabel from "components/Comman/Taglabel";

const roleUsesPermissions = (role) => role === "custom" || role === "user";

const UserForm = ({ form }) => {
    const [showPermissions, setShowPermissions] = useState(false);

    const handleItemsUpdate = (value, fieldName) => {
        if (fieldName === "role") {
            form.setFieldsValue({ role: value });
            const assignable = roleUsesPermissions(value);
            setShowPermissions(assignable);
            if (!assignable) {
                form.setFieldsValue({ permissions: [] });
            }
        }
    };

    useEffect(() => {
        const role = form.getFieldValue("role");
        setShowPermissions(roleUsesPermissions(role));
    }, [form]);

    return (
        <>
            <Row justify={"center"} style={{ margin: "10px" }}>
                <Taglabel
                    text={"Email Will be send to User For Onboarding process"}
                    weight={1000}
                />
            </Row>
            <FormItemCol
                label="Name"
                name="name"
                required={true}
                rules={[{ required: true, message: "Please input the name!" }]}
                width={"30vw"}
                labelCol={{ span: 8 }}
            />
            <FormItemCol
                label="Email Id"
                name="email"
                required={true}
                rules={[{ required: true, message: "Please input the email!" }]}
                width={"30vw"}
                labelCol={{ span: 8 }}
            />
            <FormItemCol
                label="Role"
                name="role"
                required={true}
                rules={[{ required: true, message: "Please Select the role!" }]}
                width={"30vw"}
                labelCol={{ span: 8 }}
                type={"role"}
                updateInForm={(value) => handleItemsUpdate(value, "role")}
                preFillValue={form.getFieldValue("role") || ""}
            />
            <Col span={12}>
                <Form.Item
                    label={"Status"}
                    labelCol={{ span: 8 }}
                    labelAlign="left"
                    name={"removed"}
                    initialValue={form.getFieldValue("removed") || false}
                >
                    <Select
                        options={[
                            { label: "ACTIVE", value: false },
                            { label: "DEACTIVE", value: true },
                        ]}
                        style={{ width: "30vw" }}
                    />
                </Form.Item>
            </Col>

            {showPermissions && (
                <FormItemCol
                    label="Permission"
                    name="permissions"
                    required={form.getFieldValue("role") === "custom"}
                    rules={
                        form.getFieldValue("role") === "custom"
                            ? [
                                  {
                                      required: true,
                                      message: "Please Select the role!",
                                  },
                              ]
                            : []
                    }
                    width={"30vw"}
                    labelCol={{ span: 8 }}
                    labelAlign="left"
                    type={"permissions"}
                    updateInForm={(value) => handleItemsUpdate(value, "role")}
                    form={form}
                />
            )}
        </>
    );
};

export default UserForm;
