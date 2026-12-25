import React, { useEffect, useMemo, useState } from "react";
import { Button, Modal, Table, Upload, message } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useCookies } from "react-cookie";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import AddBankAccountModal from "components/AddBankAccountModal";
import { canAccessEntity } from "Helper/roleAccess";

const sameBank = (item, bank) => {
    if (bank?._id && item?._id) return String(item._id) === String(bank._id);
    if (typeof bank?._index === "number") return item?._index === bank._index;
    return (
        String(item.accountNo || "") === String(bank.accountNo || "") &&
        String(item.bankName || "") === String(bank.bankName || "") &&
        String(item.displayName || "") === String(bank.displayName || "")
    );
};

const TITLES = {
    pos: "POS",
    purchasereturns: "Purchase Return/ Dr. Note",
    grow: "Grow Your Business",
    bankaccounts: "Bank Accounts",
    cashinhand: "Cash In Hand",
    cheques: "Cheques",
    reports: "Reports",
    "import-items": "Import Items",
    barcode: "Barcode Generator",
    "bulk-items": "Update Items in Bulk",
    "import-tally": "Import From Tally",
    "import-parties": "Import Parties",
    "export-tally": "Exports To Tally",
    "export-items": "Export Items",
    "verify-data": "Verify My Data",
    "close-fy": "Close Financial Year",
};

const downloadCsv = (filename, rows) => {
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};

const HubPage = () => {
    const { tenantId, pageKey } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [cookies] = useCookies(["profile"]);
    const { appApiCall, adminApiCall } = useAuth();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [verify, setVerify] = useState(null);
    const [bankModalOpen, setBankModalOpen] = useState(false);
    const [editingBank, setEditingBank] = useState(null);
    const [savingBank, setSavingBank] = useState(false);
    const canAddBank = canAccessEntity(cookies.profile, "bankaccounts");

    const title = TITLES[pageKey] || pageKey;

    const loadList = async (entity, extra = {}) => {
        setLoading(true);
        const response = await appApiCall(
            "post",
            "read",
            { entity, pageNo: 1, pageSize: 500, ...extra },
            {}
        );
        setLoading(false);
        if (response.success) setRows(response.result || []);
        else NotificationHandler.error(response.message);
    };

    useEffect(() => {
        setRows([]);
        setVerify(null);
        if (pageKey === "cashinhand") {
            Promise.all([
                appApiCall("post", "read", { entity: "paymentsreceived", pageNo: 1, pageSize: 500 }, {}),
                appApiCall("post", "read", { entity: "paymentsmade", pageNo: 1, pageSize: 500 }, {}),
                appApiCall("post", "read", { entity: "expenses", pageNo: 1, pageSize: 500 }, {}),
            ]).then(([inn, out, exp]) => {
                const cash = (list, kind) =>
                    (list.result || [])
                        .filter((row) => String(row.bank || row.paymentMode || "").toUpperCase().includes("CASH"))
                        .map((row) => ({ ...row, kind }));
                setRows([
                    ...cash(inn, "Payment-In"),
                    ...cash(out, "Payment-Out"),
                    ...cash(exp, "Expense"),
                ]);
            });
        } else if (pageKey === "cheques") {
            Promise.all([
                appApiCall("post", "read", { entity: "paymentsreceived", pageNo: 1, pageSize: 500 }, {}),
                appApiCall("post", "read", { entity: "paymentsmade", pageNo: 1, pageSize: 500 }, {}),
            ]).then(([inn, out]) => {
                const cheques = (list, kind) =>
                    (list.result || [])
                        .filter((row) => String(row.paymentMode || "").toUpperCase().includes("CHEQUE"))
                        .map((row) => ({ ...row, kind }));
                setRows([...cheques(inn, "Payment-In"), ...cheques(out, "Payment-Out")]);
            });
        } else if (pageKey === "bankaccounts") {
            adminApiCall("get", "read", {}, { entity: "tenant", tenantId }).then((response) => {
                setRows(
                    (response.result?.bankDetails || []).map((bank, index) => ({
                        ...bank,
                        _index: index,
                    }))
                );
            });
        } else if (["barcode", "export-items", "bulk-items"].includes(pageKey)) {
            loadList("products");
        } else if (pageKey === "export-tally") {
            loadList("invoices");
        } else if (pageKey === "verify-data") {
            Promise.all(
                ["customers", "products", "invoices", "purchases", "expenses"].map((entity) =>
                    appApiCall("post", "read", { entity, pageNo: 1, pageSize: 1 }, {})
                )
            ).then((results) => {
                setVerify({
                    parties: results[0].total || 0,
                    items: results[1].total || 0,
                    sales: results[2].total || 0,
                    purchases: results[3].total || 0,
                    expenses: results[4].total || 0,
                });
            });
        }
    }, [pageKey, tenantId]);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (pageKey === "bankaccounts" && params.get("new") === "1" && canAddBank) {
            setEditingBank(null);
            setBankModalOpen(true);
            navigate(`/app/${tenantId}/hub/bankaccounts`, { replace: true });
        }
    }, [location.search, pageKey, canAddBank, navigate, tenantId]);

    const loadBanks = async () => {
        const response = await adminApiCall(
            "get",
            "read",
            {},
            { entity: "tenant", tenantId }
        );
        setRows(
            (response.result?.bankDetails || []).map((bank, index) => ({
                ...bank,
                _index: index,
            }))
        );
        return response.result;
    };

    const persistBanks = async (bankDetails, successMessage) => {
        const response = await adminApiCall(
            "post",
            "update",
            { values: { bankDetails } },
            { entity: "tenant", tenantId }
        );
        if (!response.success) {
            NotificationHandler.error(response.message || "Could not save bank account");
            return false;
        }
        NotificationHandler.success(successMessage);
        await loadBanks();
        return true;
    };

    const saveBankAccount = async (bank) => {
        setSavingBank(true);
        const tenant = await loadBanks();
        const current = tenant?.bankDetails || [];
        let bankDetails;
        if (editingBank) {
            bankDetails = current.map((item, index) =>
                sameBank({ ...item, _index: index }, editingBank)
                    ? {
                          ...item,
                          ...bank,
                          _id: item._id,
                          isPrimary: item.isPrimary,
                      }
                    : item
            );
        } else {
            bankDetails = [...current, bank];
            if (bankDetails.length === 1) bankDetails[0].isPrimary = true;
        }
        const saved = await persistBanks(
            bankDetails,
            editingBank ? "Bank account updated" : "Bank account saved"
        );
        setSavingBank(false);
        if (!saved) return;
        setBankModalOpen(false);
        setEditingBank(null);
    };

    const openAddBank = () => {
        setEditingBank(null);
        setBankModalOpen(true);
    };

    const openEditBank = (bank) => {
        setEditingBank(bank);
        setBankModalOpen(true);
    };

    const deleteBankAccount = (bank) => {
        Modal.confirm({
            title: "Delete this bank account?",
            content: "This cannot be undone.",
            okText: "Delete",
            okButtonProps: { danger: true },
            cancelText: "Cancel",
            onOk: async () => {
                const tenant = await loadBanks();
                const remaining = (tenant?.bankDetails || []).filter(
                    (item, index) => !sameBank({ ...item, _index: index }, bank)
                );
                if (remaining.length && !remaining.some((item) => item.isPrimary)) {
                    remaining[0].isPrimary = true;
                }
                await persistBanks(remaining, "Bank account deleted");
            },
        });
    };

    const importCsv = async (file, entity, mapRow) => {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter(Boolean);
        const headers = lines[0].split(",").map((h) => h.trim().replace(/"/g, ""));
        let saved = 0;
        for (const line of lines.slice(1)) {
            const values = line.split(",").map((v) => v.trim().replace(/"/g, ""));
            const raw = {};
            headers.forEach((header, index) => {
                raw[header] = values[index];
            });
            const payload = mapRow(raw);
            if (!payload) continue;
            const response = await appApiCall("post", "create", { values: payload }, { entity });
            if (response.success) saved += 1;
        }
        message.success(`${saved} records imported`);
        return false;
    };

    const reportLinks = useMemo(
        () => [
            { label: "Sale Invoices", path: "invoices" },
            { label: "Purchase Bills", path: "purchases" },
            { label: "Payment-In", path: "paymentsreceived" },
            { label: "Payment-Out", path: "paymentsmade" },
            { label: "Expenses", path: "expenses" },
            { label: "Party Details", path: "customers" },
        ],
        []
    );

    return (
        <div className="vyapar-hub-page">
            {pageKey === "bankaccounts" ? (
                <div className="vyapar-list-top">
                    <h2 className="erp-list-title">{title}</h2>
                    {canAddBank && (
                        <button
                            type="button"
                            className="vyapar-add-btn"
                            onClick={openAddBank}
                        >
                            + Add Bank
                        </button>
                    )}
                </div>
            ) : (
                <h2>{title}</h2>
            )}

            {pageKey === "pos" && (
                <Button type="primary" onClick={() => navigate(`/app/${tenantId}/invoices/1/10?new=1`)}>
                    Open Sale Invoice
                </Button>
            )}

            {pageKey === "grow" && (
                <p>Use Sale, Parties, and Reports to grow billing, collections, and stock visibility.</p>
            )}

            {pageKey === "purchasereturns" && (
                <p>Purchase returns can be recorded from Purchase Bills using Convert To Return after opening a bill.</p>
            )}

            {pageKey === "reports" && (
                <div className="vyapar-hub-links">
                    {reportLinks.map((item) => (
                        <Button key={item.path} onClick={() => navigate(`/app/${tenantId}/${item.path}/1/10`)}>
                            {item.label}
                        </Button>
                    ))}
                </div>
            )}

            {pageKey === "bankaccounts" && (
                <>
                    <Table
                        rowKey={(row, index) =>
                            row._id || row.accountNo || row.displayName || index
                        }
                        dataSource={rows}
                        pagination={false}
                        columns={[
                            {
                                title: "Account",
                                render: (_, row) =>
                                    row.displayName || row.bankName || "-",
                            },
                            { title: "Bank", dataIndex: "bankName" },
                            { title: "Account No", dataIndex: "accountNo" },
                            {
                                title: "IFSC",
                                render: (_, row) => row.ifscCode || row.ifsc || "-",
                            },
                            ...(canAddBank
                                ? [
                                      {
                                          title: "Actions",
                                          width: 110,
                                          align: "center",
                                          render: (_, row) => (
                                              <span className="vyapar-row-actions">
                                                  <EditOutlined
                                                      className="vyapar-action-icon"
                                                      onClick={() => openEditBank(row)}
                                                  />
                                                  <DeleteOutlined
                                                      className="vyapar-action-icon"
                                                      onClick={() => deleteBankAccount(row)}
                                                  />
                                              </span>
                                          ),
                                      },
                                  ]
                                : []),
                        ]}
                    />
                    <AddBankAccountModal
                        open={bankModalOpen}
                        bank={editingBank}
                        onClose={() => {
                            setBankModalOpen(false);
                            setEditingBank(null);
                        }}
                        onSave={saveBankAccount}
                        saving={savingBank}
                    />
                </>
            )}

            {["cashinhand", "cheques"].includes(pageKey) && (
                <Table
                    loading={loading}
                    rowKey="_id"
                    dataSource={rows}
                    columns={[
                        { title: "Type", dataIndex: "kind" },
                        { title: "No", dataIndex: "no" },
                        { title: "Amount", dataIndex: "amount" },
                        { title: "Mode", dataIndex: "paymentMode" },
                        { title: "Bank", dataIndex: "bank" },
                    ]}
                />
            )}

            {pageKey === "barcode" && (
                <Table
                    rowKey="_id"
                    dataSource={rows}
                    columns={[
                        { title: "Item", dataIndex: "name" },
                        { title: "Code", dataIndex: "code" },
                        {
                            title: "Barcode",
                            render: (_, row) => (
                                <span className="vyapar-barcode">{row.code || row.name}</span>
                            ),
                        },
                    ]}
                />
            )}

            {pageKey === "import-items" && (
                <Upload
                    accept=".csv"
                    beforeUpload={(file) =>
                        importCsv(file, "products", (row) => ({
                            name: row.name || row.Name,
                            code: row.code || row.Code,
                            rate: Number(row.rate || row.Rate || 0),
                            hsnCode: row.hsn || row.HSN,
                        }))
                    }
                    showUploadList={false}
                >
                    <Button>Upload Items CSV</Button>
                </Upload>
            )}

            {pageKey === "import-parties" && (
                <Upload
                    accept=".csv"
                    beforeUpload={(file) =>
                        importCsv(file, "customers", (row) => ({
                            name: row.name || row.Name,
                            phone: row.phone || row.Phone,
                            email: row.email || row.Email,
                            gstNo: row.gstNo || row.GSTIN,
                            type: (row.type || row.Type || "CUSTOMER").toUpperCase(),
                        }))
                    }
                    showUploadList={false}
                >
                    <Button>Upload Parties CSV</Button>
                </Upload>
            )}

            {pageKey === "bulk-items" && (
                <Button onClick={() => navigate(`/app/${tenantId}/products/1/10`)}>
                    Open Items
                </Button>
            )}

            {pageKey === "import-tally" && (
                <p>Export the Tally file as CSV, then use Import Items or Import Parties.</p>
            )}

            {pageKey === "export-items" && (
                <Button
                    onClick={() =>
                        downloadCsv("items.csv", [
                            ["name", "code", "rate", "hsnCode"],
                            ...rows.map((row) => [row.name, row.code, row.rate, row.hsnCode]),
                        ])
                    }
                >
                    Export Items
                </Button>
            )}

            {pageKey === "export-tally" && (
                <Button
                    onClick={() =>
                        downloadCsv("sales.csv", [
                            ["no", "party", "amount", "date"],
                            ...rows.map((row) => [
                                row.no,
                                row.customer?.name,
                                row.grandTotal,
                                row.invoiceDate,
                            ]),
                        ])
                    }
                >
                    Export Sales
                </Button>
            )}

            {pageKey === "verify-data" && verify && (
                <ul>
                    <li>Parties: {verify.parties}</li>
                    <li>Items: {verify.items}</li>
                    <li>Sale Invoices: {verify.sales}</li>
                    <li>Purchase Bills: {verify.purchases}</li>
                    <li>Expenses: {verify.expenses}</li>
                </ul>
            )}

            {pageKey === "close-fy" && (
                <p>Close the current financial year after all sale, purchase, and payment entries are checked.</p>
            )}
        </div>
    );
};

export default HubPage;
