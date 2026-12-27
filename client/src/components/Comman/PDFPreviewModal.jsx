import React, { useEffect, useState } from "react";
import { Alert, Modal, Spin } from "antd";
import { CloseOutlined } from "@ant-design/icons";
import { useAuth } from "state/AuthProvider";

const PreviewModal = ({
    open,
    onClose,
    width = 96,
    entity,
    id,
    no,
    tenantId,
    callApi,
    localData,
    loadPdf,
    newTab = false,
}) => {
    const { pdfGenerate } = useAuth();
    const [loading, setLoading] = useState(false);
    const [pdfUrl, setPdfUrl] = useState(null);
    const [error, setError] = useState("");
    const [loadedRequestKey, setLoadedRequestKey] = useState(null);
    const requestKey = JSON.stringify([entity, id, no, tenantId]);

    useEffect(() => {
        if (!open) return undefined;

        let active = true;
        setLoading(true);
        setPdfUrl(null);
        setError("");

        const fetchPdfUrl = async () => {
            try {
                const url = loadPdf
                    ? await loadPdf()
                    : await pdfGenerate(
                          entity,
                          id,
                          no,
                          "display",
                          tenantId,
                          callApi,
                          localData
                      );
                if (!url) throw new Error("No PDF was returned.");
                if (!active) return;
                setPdfUrl(url);
                setLoadedRequestKey(requestKey);
                if (newTab) window.open(url, "_blank", "noopener,noreferrer");
            } catch (requestError) {
                if (!active) return;
                console.error("Failed to generate PDF:", requestError);
                setError(requestError.message || "Could not generate the PDF.");
                setLoadedRequestKey(requestKey);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchPdfUrl();
        return () => {
            active = false;
        };
    }, [
        open,
        entity,
        id,
        no,
        tenantId,
        callApi,
        localData,
        loadPdf,
        newTab,
        pdfGenerate,
        requestKey,
    ]);

    const currentPdf = loadedRequestKey === requestKey ? pdfUrl : null;
    const showLoading = loading || (open && loadedRequestKey !== requestKey);
    const handleClose = () => {
        setPdfUrl(null);
        setLoadedRequestKey(null);
        onClose();
    };

    if (newTab) return null;

    return (
        <Modal
            className="pdf-preview-modal"
            open={open}
            onCancel={handleClose}
            centered
            closable
            title={
                <div className="pdf-preview-modal__title">
                    <span>PDF Preview</span>
                    {no !== undefined && no !== null && (
                        <span className="pdf-preview-modal__number">
                            {no}
                        </span>
                    )}
                </div>
            }
            closeIcon={<CloseOutlined />}
            width={`${width}vw`}
            maskClosable={false}
            keyboard
            zIndex={100000}
            footer={null}
            styles={{ body: { padding: "0 16px 16px" } }}
        >
            <div className="pdf-preview-modal__body">
                {showLoading ? (
                    <div className="pdf-preview-modal__loading">
                        <Spin size="large" />
                        <span>Preparing PDF preview…</span>
                    </div>
                ) : error ? (
                    <Alert
                        type="error"
                        showIcon
                        message="PDF preview unavailable"
                        description={error}
                    />
                ) : currentPdf ? (
                    <iframe
                        className="pdf-preview-modal__frame"
                        src={currentPdf}
                        title="PDF Preview"
                    />
                ) : null}
            </div>
        </Modal>
    );
};

export default PreviewModal;
