import React, { useEffect, useState } from "react";
import { Select } from "antd";
import { vyaparFieldDropdownProps } from "Helper/formLayoutConfig";

const SelectComponent = ({ options = [], form, name, entity, preFillValue }) => {
    const [value, setValue] = useState(preFillValue ?? form?.getFieldValue?.(name));

    useEffect(() => {
        setValue(preFillValue ?? form?.getFieldValue?.(name));
    }, [preFillValue, form, name]);

    const handleChange = (nextValue) => {
        setValue(nextValue);
        if (form?.setFieldsValue) {
            form.setFieldsValue({ [name]: nextValue });
        }
    };

    return (
        <Select
            style={{ width: "100%", textAlign: "left" }}
            value={value}
            options={options}
            onChange={handleChange}
            allowClear
            {...vyaparFieldDropdownProps}
        />
    );
};

export default SelectComponent;
