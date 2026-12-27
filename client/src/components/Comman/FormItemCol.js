import React, { useContext } from "react";
import { Col, Form } from "antd";
import CustomLabel from "./CustomLabel";
import CustomInput from "./CustomInput";
import { DocumentFormContext } from "Helper/formLayoutConfig";

const FormItemCol = ({
    label,
    name,
    required = false,
    labelCol,
    rules = [],
    labelAlign = "left",
    tooltip,
    readOnly,
    type,
    entity,
    entityName,
    fieldName,
    width,
    preFillValue,
    xl = 12,
    lg = 12,
    md = 12,
    sm = 24,
    xs = 24,
    hidden,
    ...restProps
}) => {
    const isDocument = useContext(DocumentFormContext);

    return (
        <Col
            xs={isDocument ? 24 : xl}
            sm={isDocument ? 24 : lg}
            md={isDocument ? 12 : md}
            lg={isDocument ? 12 : lg}
            xl={isDocument ? 12 : lg}
            className={isDocument ? "form-item-col" : undefined}
            style={hidden ? { display: "none" } : undefined}
        >
            <Form.Item
                label={
                    label ? <CustomLabel required={required} label={label} /> : null
                }
                name={name}
                labelAlign={labelAlign}
                rules={rules}
                labelCol={isDocument ? undefined : labelCol}
                tooltip={tooltip}
                valuePropName={type === "image" ? "file" : "value"}
                getValueFromEvent={type === "image" ? (e) => e : undefined}
                className="floating-label-input"
                hidden={hidden}
                style={{ textAlign: isDocument ? "left" : "center" }}
            >
                <CustomInput
                    type={type}
                    readOnly={readOnly}
                    entity={entity}
                    entityName={entityName}
                    fieldName={fieldName}
                    width={isDocument ? "100%" : width}
                    preFillValue={preFillValue}
                    {...restProps}
                />
            </Form.Item>
        </Col>
    );
};

export default FormItemCol;
