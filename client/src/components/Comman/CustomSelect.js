import React, { useEffect, useState, useRef } from "react";
import { Modal, Input, Divider, Space, AutoComplete } from "antd";
import { useAuth } from "../../state/AuthProvider";
import CustomButton from "./CoustomButton";
import NotificationHandler from "EventHandler/NotificationHandler";
import PageLoader from "pages/PageLoader";
import {
    NESTED_FIELD_MODAL_Z_INDEX,
    vyaparFieldDropdownProps,
} from "Helper/formLayoutConfig";

const CustomerSelect = ({
    entity,
    entityName,
    width = "15vw",
    updateInForm,
    preFillValue,
}) => {
    const [options, setOptions] = useState([]);
    const [addModalOpen, setAddModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [addValue, setAddValue] = useState("");
    const [value, setValue] = useState(preFillValue);
    const { appApiCall } = useAuth();
    const cachedDataRef = useRef({});

    const fetchData = async () => {
        const response = await appApiCall(
            "get",
            "fetchSelectData",
            {},
            { entityName }
        );
        if (!response.success) {
            NotificationHandler.error("Failed to fetch data");
        } else {
            setOptions(response.result);
            cachedDataRef.current[entityName] = response.result;
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (preFillValue) {
            setValue(preFillValue);
        }
    }, [preFillValue]);

    const handleChange = (nextValue) => {
        setValue(nextValue);
        updateInForm(nextValue);
    };

    const closeAddModal = () => {
        setAddModalOpen(false);
        setAddValue("");
    };

    const addNewOption = async () => {
        const trimmed = (addValue || "").trim();
        if (!trimmed) {
            return NotificationHandler.info({
                message: "Please type a value to add",
            });
        }
        setIsLoading(true);
        const payload = {
            entityName,
            data: [{ label: trimmed, value: trimmed }],
        };
        const response = await appApiCall("post", "addSelectData", payload);
        if (response.success) {
            await fetchData();
            setValue(trimmed);
            updateInForm(trimmed);
            closeAddModal();
        } else {
            NotificationHandler.error(response.message);
        }
        setIsLoading(false);
    };

    const entityLabel = entity || entityName || "value";

    return (
        <>
            <AutoComplete
                value={value ? value : ""}
                options={options}
                notFoundContent={<span>No options yet</span>}
                onChange={handleChange}
                style={{ width }}
                {...vyaparFieldDropdownProps}
                dropdownRender={(menu) => (
                    <>
                        <div style={{ maxHeight: 200, overflow: "auto" }}>
                            {menu}
                        </div>
                        <Divider style={{ margin: "6px 0" }} />
                        <Space style={{ padding: "0 8px 6px" }}>
                            <CustomButton
                                text="Add new"
                                details={true}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => setAddModalOpen(true)}
                            />
                        </Space>
                    </>
                )}
                onPressEnter={(e) => {
                    e.preventDefault();
                }}
            />

            <Modal
                title={`Add ${entityLabel}`}
                zIndex={NESTED_FIELD_MODAL_Z_INDEX}
                open={addModalOpen}
                width={340}
                centered
                className="vyapar-quick-add-modal"
                onCancel={closeAddModal}
                maskClosable
                destroyOnClose
                confirmLoading={isLoading}
                onOk={addNewOption}
                okText="Save"
                cancelText="Cancel"
            >
                {isLoading ? (
                    <PageLoader
                        isLoading={isLoading}
                        text={`Adding ${entityName}…`}
                        height="64px"
                    />
                ) : (
                    <Input
                        placeholder={`Enter ${entityLabel.toLowerCase()}`}
                        value={addValue}
                        onChange={(e) => setAddValue(e.target.value)}
                        onPressEnter={addNewOption}
                        autoFocus
                        size="middle"
                    />
                )}
            </Modal>
        </>
    );
};

export default CustomerSelect;