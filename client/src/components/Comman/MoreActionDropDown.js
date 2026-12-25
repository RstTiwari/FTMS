import { Dropdown, Menu, Modal, Space } from "antd";
import {
    EditOutlined,
    PrinterOutlined,
    MoreOutlined,
} from "@ant-design/icons";
import { useAuth } from "state/AuthProvider";
import { useParams, useNavigate } from "react-router-dom";
import PreviewModal from "./PDFPreviewModal";
import { useState } from "react";
import WhatsAppMessageSender from "Helper/Whatsappmessagesender";
import NotificationHandler from "EventHandler/NotificationHandler";
import CustomDialog from "components/CustomDialog";
import UpdateCustomForm from "components/UpdateCustomForm";
import Details from "components/Details";
import RecordPayment from "pages/Payment/RecordPayment";

const DOCUMENT_ACTIONS = [
    { key: "edit", label: "View/Edit" },
    { key: "einvoice", label: "Generate e-Invoice" },
    { key: "paymentsreceived", label: "Receive Payment" },
    { key: "return", label: "Convert To Return" },
    { key: "challan", label: "Preview Delivery Challan" },
    { key: "cancel", label: "Cancel Invoice" },
    { key: "delete", label: "Delete" },
    { key: "duplicate", label: "Duplicate" },
    { key: "download", label: "Open PDF" },
    { key: "preview", label: "Preview" },
    { key: "print", label: "Print" },
    { key: "history", label: "View History" },
];

export default function MoreActionDropDown({
    entity,
    items = [],
    rowData,
    onChanged,
    variant,
}) {
    const { tenantId } = useParams();
    const [open, setOpen] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [isWhatsAppModalVisible, setWhatsAppModalVisible] = useState(false);
    const [showDetail, setShowDetail] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [history, setHistory] = useState([]);
    const [historyOpen, setHistoryOpen] = useState(false);

    const navigate = useNavigate();
    const { pdfGenerate, adminApiCall, appApiCall } = useAuth();
    const { _id, no } = rowData || {};
    const isDocument = [
        "invoices",
        "cashinvoices",
        "proformainvoices",
        "quotations",
        "purchases",
        "challans",
    ].includes(entity);
    const useVyapar = variant === "vyapar" && isDocument;

    const refresh = () => {
        if (onChanged) onChanged();
        else navigate(0);
    };

    const deleteTheRow = async () => {
        const { success, message } = await adminApiCall(
            "post",
            "delete",
            {},
            { entity, tenantId, deleteRowKeys: [_id], _id }
        );
        if (success) {
            NotificationHandler.success(message);
            refresh();
        } else {
            NotificationHandler.error(message);
        }
    };

    const handleMenuClick = async (rowClicked) => {
        const key = rowClicked.key;
        if (key === "preview" || key === "print") {
            if (key === "print") {
                await pdfGenerate(entity, _id, no, "display", tenantId);
            }
            setOpen(true);
            return;
        }
        if (key === "details") return setShowDetail(true);
        if (key === "download") {
            return pdfGenerate(entity, _id, no, "download", tenantId);
        }
        if (key === "edit") return setShowEditModal(true);
        if (key === "paymentsreceived" || key === "paymentsmade") {
            return setShowPaymentModal(true);
        }
        if (key === "shareonemail") {
            return navigate(`/app/${tenantId}/${entity}/${_id}/sendmail`);
        }
        if (key === "shareonwhatsapp") return setWhatsAppModalVisible(true);
        if (key === "einvoice") {
            return Modal.info({
                title: "Generate e-Invoice",
                content:
                    "GST e-invoice is not configured for this company yet. Add GST credentials before generating an IRN.",
            });
        }
        if (key === "challan") {
            return NotificationHandler.info({
                content: "No delivery challan is linked to this invoice.",
            });
        }
        if (key === "cancel") {
            const response = await appApiCall(
                "patch",
                "patch",
                {
                    action: "set",
                    keyName: "status",
                    values: "CANCELLED",
                    id: _id,
                },
                { entity }
            );
            if (response?.success) {
                NotificationHandler.success("Invoice cancelled");
                refresh();
            } else {
                NotificationHandler.error(response?.message || "Cancel failed");
            }
            return;
        }
        if (key === "duplicate" || key === "return") {
            const route = key === "duplicate" ? "duplicate" : "convertToReturn";
            const response = await appApiCall("post", route, {}, { entity, id: _id });
            if (response?.success) {
                NotificationHandler.success(response.message);
                refresh();
            } else {
                NotificationHandler.error(response?.message || "Action failed");
            }
            return;
        }
        if (key === "history") {
            const response = await appApiCall(
                "get",
                "fetchComments",
                {},
                { entity, id: _id }
            );
            setHistory(response?.result || []);
            setHistoryOpen(true);
            return;
        }
        if (key === "delete") {
            Modal.confirm({
                title: "Delete this record?",
                content: "This cannot be undone.",
                okText: "Delete",
                okButtonProps: { danger: true },
                cancelText: "Cancel",
                onOk: deleteTheRow,
            });
        }
    };

    const menuItems = useVyapar
        ? DOCUMENT_ACTIONS.filter((item) => {
              if (entity !== "invoices" && entity !== "cashinvoices" && entity !== "proformainvoices") {
                  return !["einvoice", "return", "challan", "cancel"].includes(
                      item.key
                  );
              }
              return true;
          })
        : items;

    const menu = (
        <Menu
            items={menuItems}
            onClick={(item) => handleMenuClick(item)}
            style={{ minWidth: 220, padding: "6px 0" }}
        />
    );

    const paymentEntity =
        entity === "vendors" || entity === "purchases"
            ? "paymentsmade"
            : "paymentsreceived";
    const paymentId =
        rowData?.customer?._id || rowData?.vendor?._id || rowData?._id;

    return (
        <Space size={10} className="vyapar-row-actions">
            {useVyapar ? (
                <>
                    <PrinterOutlined
                        className="vyapar-action-icon"
                        onClick={() => handleMenuClick({ key: "print" })}
                    />
                    <EditOutlined
                        className="vyapar-action-icon"
                        onClick={() => handleMenuClick({ key: "edit" })}
                    />
                    <Dropdown trigger={["click"]} overlay={menu}>
                        <MoreOutlined className="vyapar-action-icon" />
                    </Dropdown>
                </>
            ) : (
                <Dropdown trigger={["click"]} overlay={menu}>
                    <b style={{ cursor: "pointer", fontSize: "20px" }}>...</b>
                </Dropdown>
            )}

            <PreviewModal
                open={open}
                onClose={() => setOpen(false)}
                width={80}
                entity={entity}
                id={rowData?._id}
                no={rowData?.no}
                tenantId={tenantId}
            />
            {isWhatsAppModalVisible && (
                <WhatsAppMessageSender
                    onClose={() => setWhatsAppModalVisible(false)}
                    entity={entity}
                    tenantId={tenantId}
                    id={_id}
                />
            )}
            <CustomDialog
                entity={entity}
                show={showEditModal}
                setShow={setShowEditModal}
                children={
                    <UpdateCustomForm
                        entity={entity}
                        id={_id}
                        closeModal={() => setShowEditModal(false)}
                    />
                }
            />
            <CustomDialog
                entity={entity}
                show={showDetail}
                setShow={setShowDetail}
                children={
                    <Details
                        entity={entity}
                        id={_id}
                        closeModal={() => setShowDetail(false)}
                    />
                }
            />
            <CustomDialog
                entity={paymentEntity}
                show={showPaymentModal}
                setShow={setShowPaymentModal}
                children={
                    <RecordPayment
                        entity={paymentEntity}
                        id={paymentId}
                        closeModal={() => {
                            setShowPaymentModal(false);
                            refresh();
                        }}
                    />
                }
            />
            <Modal
                title="View History"
                open={historyOpen}
                footer={null}
                onCancel={() => setHistoryOpen(false)}
            >
                {history.length === 0 ? (
                    <div>No history yet for this record.</div>
                ) : (
                    history.map((item) => (
                        <div key={item._id} className="vyapar-history-row">
                            <strong>{item.userName || "User"}</strong>
                            <span>{item.text}</span>
                        </div>
                    ))
                )}
            </Modal>
        </Space>
    );
}
