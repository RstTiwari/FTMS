import React from "react";
import ReusableTextList from "./ReusableTextList";

const TechnicalSpecification = ({
    form,
    width = "75vw",
    options = [],
    organizationMode = false,
}) => (
    <ReusableTextList
        form={form}
        name="specification"
        label="Specification"
        addLabel="Add Specification"
        panelTitle="Technical Specifications"
        width={width}
        options={options}
        organizationMode={organizationMode}
    />
);

export default TechnicalSpecification;
