import React from "react";
import ReusableTextList from "./ReusableTextList";

const TermsAndConditionsForm = ({
    form,
    width = "75vw",
    options = [],
    organizationMode = false,
    documentTarget,
}) => (
    <ReusableTextList
        form={form}
        name="terms"
        label="Term"
        addLabel="Add Term"
        panelTitle="ADD TERMS & CONDITIONS"
        width={width}
        options={options}
        organizationMode={organizationMode}
        withApplicability={true}
        documentTarget={documentTarget}
    />
);

export default TermsAndConditionsForm;
