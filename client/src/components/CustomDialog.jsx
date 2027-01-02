import React from "react";
import { Modal } from "antd";
import {
    isDocumentForm,
    isWideDocumentModal,
    isCompactDocumentModal,
} from "Helper/formLayoutConfig";

const WIDE_DOCUMENT_MODAL_WIDTH = "calc(100vw - 20px)";
const STANDARD_DOCUMENT_MODAL_WIDTH = 1120;
const COMPACT_PAYMENT_MODAL_WIDTH = 640;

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
    const isWideDocument = isWideDocumentModal(entity);
    const isCompactPayment = isCompactDocumentModal(entity);

    const documentModalClass = isWideDocument
        ? "vyapar-doc-modal--wide"
        : isCompactPayment
        ? "vyapar-doc-modal--compact"
        : "vyapar-doc-modal--standard";

    return (
        <Modal
            open={show}
            footer={null}
            closeIcon={null}
            maskClosable={false}
            zIndex={2000}
            width={
                isParty
                    ? 860
                    : isItem
                    ? 760
                    : isDocument
                    ? isCompactPayment
                        ? COMPACT_PAYMENT_MODAL_WIDTH
                        : isWideDocument
                        ? WIDE_DOCUMENT_MODAL_WIDTH
                        : STANDARD_DOCUMENT_MODAL_WIDTH
                    : width
            }
            centered={isParty || isItem || isDocument}
            className={
                isParty || isItem
                    ? undefined
                    : isDocument
                    ? `vyapar-doc-modal ${documentModalClass}`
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
