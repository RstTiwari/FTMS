import React from "react";
import ReusableTextList from "./ReusableTextList";

const NotesForm = ({
    form,
    width = "35vw",
    options = [],
    organizationMode = false,
}) => (
    <ReusableTextList
        form={form}
        name="notes"
        label="Note"
        addLabel="Add Note"
        panelTitle="Add NOTES"
        width={width}
        options={options}
        organizationMode={organizationMode}
    />
);

export default NotesForm;
