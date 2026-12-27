import React from "react";
import { Modal } from "antd";
import { isDocumentForm } from "Helper/formLayoutConfig";

const CustomDialog = ({
    entity,
    show,
    setShow,
    children,
    height = "90vh",
    width = "90%",
}) => {
    const isParty = entity === "customers" || entity === "vendors";
    const isItem = entity === "products";
    const isDocument = isDocumentForm(entity);

    return (
        <Modal
            open={show}
            footer={null}
            closeIcon={null}
            maskClosable={false}
            zIndex={2000}
            width={isParty ? 860 : isItem ? 760 : isDocument ? 1120 : width}
            centered={isParty || isItem || isDocument}
            className={
                isParty || isItem
                    ? undefined
                    : isDocument
                    ? "vyapar-doc-modal"
                    : undefined
            }
            bodyStyle={{
                padding: isParty || isItem || isDocument ? 0 : undefined,
                paddingRight: isParty || isItem || isDocument ? 0 : "15px",
                height: isParty || isItem || isDocument ? "auto" : height,
                maxHeight: isParty || isItem || isDocument ? "94vh" : undefined,
                overflowY: isDocument ? "hidden" : "auto",
                zIndex: 1000000,
            }}
            style={{
                top: isParty || isItem || isDocument ? undefined : 0,
                left: isParty || isItem || isDocument ? undefined : 50,
                maxHeight: "100vh",
                zIndex: 1000000,
            }}
            onCancel={() => setShow?.(false)}
        >
            {children}
        </Modal>
    );
};

export default CustomDialog;
