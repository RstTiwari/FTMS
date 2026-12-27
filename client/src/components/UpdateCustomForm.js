import React, { useState, useEffect } from "react";
import { Form, Row, Button, Col, Modal } from "antd";
import { CloseOutlined, EyeOutlined } from "@ant-design/icons";
import { DocumentFormContext, getFormLayoutSettings, isDocumentForm } from "Helper/formLayoutConfig";
import { collectPartyValues } from "Forms/App/CoustomersForm";
import "../App.css";
import { useAuth } from "state/AuthProvider";
import { useParams } from "react-router-dom";
import NotificationHandler from "EventHandler/NotificationHandler";
import useFormActions from "Hook/useFormAction";
import useInitialFormValues from "Hook/useIntialFormValues";
import UpdateModule from "module/UpdateModule/UpdateModule";
import PageLoader from "pages/PageLoader";
import { fetchTitleName } from "Helper/PageTitle";
import generateFormPdfPreview from "Helper/generateFormPdfPreview";
import PreviewModal from "components/Comman/PDFPreviewModal";

const UpdateCustomForm = ({ isModal = false, entity, id, closeModal }) => {
    const { tenantId } = useParams()
    const { appApiCall, adminApiCall, pdfGenerate } = useAuth();
    const [form] = Form.useForm();
    const [unfilledField, setUnfilledField] = useState(null);
    const [changedField, setChangedField] = useState({});
    const [isFormChanged, setIsFormChanged] = useState(false); // Track form changes
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewInstance, setPreviewInstance] = useState(0);
    const { isFetching, initialValues, fetchInitialValues } =
        useInitialFormValues(entity, "get", id);
    const [tenantDefaults, setTenantDefaults] = useState({
        terms: [],
        notes: [],
        specification: [],
        formSettings: {},
    });

    let isAdmin = entity === "user" ? true : false;

    const { isLoading, error, handleFormSubmit } = useFormActions(
        entity,
        true,
        id,
        closeModal
    );
    const fetchData = async () => {

        const { result } = await adminApiCall(
            "get",
            "read",
            {},
            {
                entity: "tenant",
                tenantId,
            }
        );

        setTenantDefaults({
            terms: result?.terms || [],
            notes: result?.notes || [],
            specification: result?.specification || [],
            formSettings: getFormLayoutSettings(tenantId, result),
        });

    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        const fetchAndSetInitialValues = async () => {
            await fetchInitialValues();
            form.setFieldsValue(initialValues);
        };

        fetchAndSetInitialValues();
    }, []);

    const validateFields = async () => {
        try {
            const values = await form.validateFields();
            setUnfilledField(null); // Clear unfilledField state if validation succeeds
            handleFormUpdate(values); // Proceed with form submission logic
        } catch (error) {
            const firstField = error.errorFields[0].errors[0];
            setUnfilledField(firstField); // Set the first unfilled field
            return NotificationHandler.error(`${firstField}`);
        }
    };

    const isParty = entity === "customers";
    const isItem = entity === "products";
    const isDocument = isDocumentForm(entity);
    const loadPreviewPdf = () =>
        generateFormPdfPreview({
            entity,
            id,
            tenantId,
            values: form.getFieldsValue(true),
            appApiCall,
            pdfGenerate,
        });
    const handleFormUpdate = async (values) => {
        if (isParty) values = collectPartyValues(form, values);
        // Checking if image contains image object and is updated
        if (values.hasOwnProperty("image")) {
            let image = values?.image;
            if (typeof image === "object") {
                //then now upload the file before saving it
                const formData = new FormData();
                formData.append("file", values.image);
                const response = await appApiCall(
                    "post",
                    "upload",
                    formData,
                    {}
                );

                if (!response.success) {
                    return NotificationHandler.error("failed to Upload Image");
                }
                values.image = response.result;
            }
        }
        await handleFormSubmit(values, isModal, undefined, isAdmin);
    };

    const handleValueChange = (changeValues, allValues) => {
        setChangedField({ ...changedField, ...changeValues });
        setIsFormChanged(true);
    };
    const handleCloseModal = () => {
        if (isFormChanged) {
            Modal.confirm({
                title: "Are you sure you want to discard your changes?",
                content: "Your changes will be lost if you do not save them.",
                okText: "Yes, discard",
                cancelText: "No, Keep Editing",
                onOk: () => closeModal(),
            });
        } else {
            closeModal();
        }
    };

    if (isFetching) {
        return (
            <PageLoader
                isLoading={true}
                text={"Fetching Details Please Wait"}
            />
        );
    }
    if (isLoading) {
        return (
            <PageLoader isLoading={true} text={"...Hold on Updating Data"} />
        );
    }

    return (
        <DocumentFormContext.Provider value={isDocument}>
        <>
        <Form
            name={`${entity}Form`}
            form={form}
            initialValues={initialValues}
            onFinish={handleFormUpdate}
            onFinishFailed={validateFields}
            onValuesChange={handleValueChange}
            validateTrigger={unfilledField}
            requiredMark={false}
            layout={isModal || isDocument ? "vertical" : "horizontal"}
            className={
                isParty || isItem
                    ? "party-modal"
                    : isDocument
                    ? "vyapar-doc-form"
                    : undefined
            }
            style={{
                flexGrow: 1,
                display: "flex",
                flexDirection: "column",
            }}
        >
            {isParty || isItem ? (
                <div className="party-modal-header">
                    <h3>{isItem ? "Edit Item" : "Edit Party"}</h3>
                    <button type="button" className="party-modal-close" onClick={handleCloseModal}>
                        <CloseOutlined />
                    </button>
                </div>
            ) : isDocument ? (
                <div className="vyapar-doc-form__header">
                    <div className="vyapar-doc-form__title">
                        {fetchTitleName(entity) || entity || "Document"}
                    </div>
                    <button type="button" onClick={handleCloseModal} aria-label="Close">
                        <CloseOutlined />
                    </button>
                </div>
            ) : (
            <Row align={"middle"}>
                <Col span={12}>
                    <h3>{`EDIT ${fetchTitleName(entity).toUpperCase()}`}</h3>
                </Col>
                <Col span={12} style={{ textAlign: "right" }}>
                    <Button
                        htmlType="submit"
                        type="primary"
                        style={{
                            backgroundColor: "#22b378",
                            cursor: "pointer",
                        }}
                    >
                        UPDATE
                    </Button>
                    <Button onClick={handleCloseModal}>CLOSE</Button>{" "}
                    {/* Trigger custom close logic */}
                </Col>
            </Row>
            )}

            <div className={isDocument ? "vyapar-doc-form__body" : undefined}>
            <UpdateModule entity={entity} form={form} tenantDefaults={tenantDefaults} />
            </div>
            {(isParty || isItem) && (
                <div className="party-modal-footer">
                    <Button onClick={handleCloseModal}>Cancel</Button>
                    <Button type="primary" htmlType="submit">
                        Save
                    </Button>
                </div>
            )}
            {isDocument && (
                <div className="vyapar-doc-form__footer">
                    <Button
                        htmlType="button"
                        icon={<EyeOutlined />}
                        onClick={() => {
                            setPreviewInstance((instance) => instance + 1);
                            setPreviewOpen(true);
                        }}
                    >
                        Preview
                    </Button>
                    <Button
                        type="primary"
                        className="vyapar-doc-form__save"
                        htmlType="submit"
                    >
                        Save
                    </Button>
                </div>
            )}
        </Form>
        {isDocument && (
            <PreviewModal
                key={previewInstance}
                open={previewOpen}
                onClose={() => setPreviewOpen(false)}
                entity={entity}
                id={id}
                no={form.getFieldValue("no")}
                tenantId={tenantId}
                loadPdf={loadPreviewPdf}
            />
        )}
        </>
        </DocumentFormContext.Provider>
    );
};

export default UpdateCustomForm;
