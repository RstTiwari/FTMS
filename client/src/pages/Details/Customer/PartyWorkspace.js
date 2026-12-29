import React, { useEffect, useMemo, useState } from "react";
import { Button, Input, Tabs, Table } from "antd";
import { EditOutlined, SearchOutlined } from "@ant-design/icons";
import { useAuth } from "state/AuthProvider";
import PageLoader from "pages/PageLoader";
import LeadgerDetails from "components/Comman/LeadgerDetails";
import { jsDateIntoDayjsDate } from "Helper/EpochConveter";
import CustomDialog from "components/CustomDialog";
import UpdateCustomForm from "components/UpdateCustomForm";

const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    });

const addressText = (address) =>
    [address?.street1, address?.street2, address?.city, address?.state, address?.pincode]
        .filter(Boolean)
        .join(", ") || "—";

const PartyWorkspace = ({
    partyId,
    onSelectParty,
    refreshKey = 0,
    canEditParty = false,
    canEditTransaction = () => false,
    onPartyChanged,
}) => {
    const { appApiCall } = useAuth();
    const [search, setSearch] = useState("");
    const [parties, setParties] = useState([]);
    const [details, setDetails] = useState(null);
    const [editTarget, setEditTarget] = useState(null);
    const [loadingList, setLoadingList] = useState(true);
    const [loadingDetails, setLoadingDetails] = useState(true);
    const [activeTab, setActiveTab] = useState("overview");

    useEffect(() => {
        let active = true;
        setLoadingList(true);
        appApiCall("get", "getPartyDirectory", {}, {}).then((response) => {
            if (!active) return;
            setParties(response?.result || []);
            setLoadingList(false);
        });
        return () => {
            active = false;
        };
    }, [appApiCall, refreshKey]);

    useEffect(() => {
        if (loadingList || !parties.length) return;
        const stillSelected = parties.some((party) => party._id === partyId);
        if (!stillSelected) {
            onSelectParty(parties[0]._id);
        }
    }, [loadingList, onSelectParty, parties, partyId]);

    useEffect(() => {
        if (!partyId) {
            setDetails(null);
            setLoadingDetails(false);
            return undefined;
        }
        let active = true;
        setLoadingDetails(true);
        appApiCall("get", "getPartyDetails", {}, { id: partyId }).then((response) => {
            if (!active) return;
            setDetails(response?.result || null);
            setLoadingDetails(false);
        });
        return () => {
            active = false;
        };
    }, [appApiCall, partyId, refreshKey]);

    const visibleParties = useMemo(() => {
        const needle = search.trim().toLowerCase();
        if (!needle) return parties;
        return parties.filter((party) =>
            `${party.name || ""} ${party.phone || ""}`.toLowerCase().includes(needle)
        );
    }, [parties, search]);

    const party = details?.party;
    const overview = details?.overview || {};

    const transactionColumns = [
        {
            title: "Type",
            dataIndex: "type",
            key: "type",
            render: (value) => (value === "Sale" ? "Sale Invoice" : value),
        },
        { title: "Number", dataIndex: "number", key: "number" },
        {
            title: "Date",
            dataIndex: "date",
            key: "date",
            render: (value) => (value ? jsDateIntoDayjsDate(value) : "—"),
        },
        {
            title: "Total",
            dataIndex: "total",
            key: "total",
            align: "right",
            render: (value) => money(value),
        },
        {
            title: "Balance",
            dataIndex: "balance",
            key: "balance",
            align: "right",
            render: (value) => money(value),
        },
        {
            title: "",
            key: "actions",
            align: "right",
            render: (_, transaction) =>
                canEditTransaction(transaction.entity) ? (
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() =>
                            setEditTarget({
                                entity: transaction.entity,
                                id: transaction.id,
                            })
                        }
                    >
                        Edit
                    </Button>
                ) : null,
        },
    ];

    return (
        <div className="party-workspace">
            <aside className="party-workspace__list">
                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Search Party Name"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <div className="party-workspace__list-head">
                    <span>Party Name</span>
                    <span>Amount</span>
                </div>
                <div className="party-workspace__list-body">
                    {loadingList ? (
                        <PageLoader isLoading text="Loading parties" height="20vh" />
                    ) : (
                        visibleParties.map((item) => (
                            <button
                                type="button"
                                key={item._id}
                                className={`party-workspace__party${
                                    item._id === partyId ? " is-active" : ""
                                }`}
                                onClick={() => onSelectParty(item._id)}
                            >
                                <span>{item.name}</span>
                                <em className={Number(item.balance) < 0 ? "is-pay" : "is-receive"}>
                                    {money(Math.abs(Number(item.balance) || 0))}
                                </em>
                            </button>
                        ))
                    )}
                </div>
            </aside>

            <section className="party-workspace__detail">
                <div className="party-workspace__detail-head">
                    <div>
                        <h3 className="party-workspace__party-name">
                            {party?.name || "Party"}
                            {canEditParty && party && (
                                <Button
                                    className="party-workspace__edit-party"
                                    type="text"
                                    size="small"
                                    aria-label="Edit party"
                                    icon={<EditOutlined />}
                                    onClick={() =>
                                        setEditTarget({
                                            entity: "customers",
                                            id: party._id,
                                        })
                                    }
                                />
                            )}
                        </h3>
                        <div className="party-workspace__contacts">
                            <span>
                                {party?.type === "VENDOR"
                                    ? "Vendor"
                                    : party?.type === "BOTH"
                                    ? "Customer & Vendor"
                                    : "Customer"}
                            </span>
                            <span>Phone: {party?.phone || "—"}</span>
                            <span>Email: {party?.email || "—"}</span>
                        </div>
                    </div>
                </div>

                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={[
                        { key: "overview", label: "Overview" },
                        { key: "transaction", label: "Transaction" },
                        { key: "statement", label: "Statement" },
                    ]}
                />

                {!partyId && !loadingList ? (
                    <p className="party-workspace__empty">No parties found.</p>
                ) : loadingDetails || loadingList ? (
                    <PageLoader isLoading text="Loading party" height="30vh" />
                ) : (
                    <>
                        {activeTab === "overview" && (
                            <div className="party-workspace__overview">
                                <div>
                                    <span>To Receive</span>
                                    <strong className="is-receive">{money(overview.toReceive)}</strong>
                                </div>
                                <div>
                                    <span>To Pay</span>
                                    <strong className="is-pay">{money(overview.toPay)}</strong>
                                </div>
                                <div>
                                    <span>Total Sale</span>
                                    <strong>{money(overview.totalSale)}</strong>
                                </div>
                                <div>
                                    <span>Total Received</span>
                                    <strong>{money(overview.totalReceived)}</strong>
                                </div>
                                <div>
                                    <span>Total Purchase</span>
                                    <strong>{money(overview.totalPurchase)}</strong>
                                </div>
                                <div>
                                    <span>Total Paid</span>
                                    <strong>{money(overview.totalPaid)}</strong>
                                </div>
                                <div>
                                    <span>GST No</span>
                                    <strong>{party?.gstNo || "—"}</strong>
                                </div>
                                <div>
                                    <span>Email</span>
                                    <strong>{party?.email || "—"}</strong>
                                </div>
                                <div>
                                    <span>Billing Address</span>
                                    <strong>{addressText(party?.billingAddress)}</strong>
                                </div>
                                <div>
                                    <span>Shipping Address</span>
                                    <strong>{addressText(party?.shippingAddress)}</strong>
                                </div>
                            </div>
                        )}

                        {activeTab === "transaction" && (
                            <Table
                                rowKey="id"
                                size="small"
                                columns={transactionColumns}
                                dataSource={details?.transactions || []}
                                pagination={false}
                                scroll={{ y: 480 }}
                                locale={{ emptyText: "No transactions found" }}
                            />
                        )}

                        {activeTab === "statement" && (
                            <LeadgerDetails
                                id={partyId}
                                type={party?.type === "VENDOR" ? "vendors" : "customers"}
                            />
                        )}
                    </>
                )}
            </section>
            <CustomDialog
                entity={editTarget?.entity || "customers"}
                show={Boolean(editTarget)}
                setShow={(show) => {
                    if (!show) setEditTarget(null);
                }}
            >
                {editTarget && (
                    <UpdateCustomForm
                        key={`${editTarget.entity}-${editTarget.id}`}
                        entity={editTarget.entity}
                        id={editTarget.id}
                        closeModal={(reload) => {
                            setEditTarget(null);
                            if (reload) onPartyChanged?.();
                        }}
                    />
                )}
            </CustomDialog>
        </div>
    );
};

export default PartyWorkspace;
