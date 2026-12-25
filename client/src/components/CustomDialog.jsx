import React, { useState, useEffect } from "react";
import { Modal, Spin } from "antd";
import CustomForm from "./CreateCustomForm";

const CustomDialog = ({
    entity,
    show,
    setShow,
    setLoading,
    loading,
    children,
    showCloseButton = true,
    title,
    height = "90vh",
    width = "90%",
}) => {
    useEffect(() => {}, []);
    const isParty = entity === "customers" || entity === "vendors";
    return (
        <Modal
            open={show}
            footer={null}
            closeIcon={null}
            maskClosable={false}
            width={isParty ? 860 : width}
            centered={isParty}
            bodyStyle={{
                padding: isParty ? "0" : undefined,
                paddingRight: isParty ? 0 : "15px",
                height: isParty ? "auto" : height,
                maxHeight: isParty ? "90vh" : undefined,
                overflowY: "auto",
                zIndex: 1000000,
            }}
            style={{
                top: isParty ? undefined : 0,
                left: isParty ? undefined : 50,
                maxHeight: "100vh",
                zIndex: 1000000,
            }}
        >
            {children}
        </Modal>
    );
};

export default CustomDialog;
