import { Row, Col, Select, Button, DatePicker, Dropdown } from "antd";
import {
    FileExcelOutlined,
    FilePdfOutlined,
    DownOutlined,
    CheckOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import React, { useEffect, useRef, useState } from "react";
import {
    useParams,
    useNavigate,
    useLocation,
    useOutletContext,
} from "react-router-dom";
import { pdf } from "@react-pdf/renderer";

import CustomTable from "components/CustomTable";
import useDataFetching from "Hook/useDataFetching";
import ListModule from "module/ListModule/ListModule";
import "App.css";
import CustomDialog from "components/CustomDialog";
import CustomForm from "components/CreateCustomForm";
import { useAuth } from "state/AuthProvider";
import ListReportPdf from "PdfTemplates/ListReportPdf";
import {
    downloadExcelReport,
    getReportColumns,
    getReportTitle,
} from "Helper/listReport";
import NotificationHandler from "EventHandler/NotificationHandler";
import BankSelect from "components/Comman/BankSelect";
import useListColumns from "Hook/useListColumns";
import ListColumnPicker from "components/ListColumnPicker";
import buildListColumns from "list/buildListColumns";
import {
    getAddLabel,
    getListTitle,
    usesListDateFilter,
    usesListSummary,
} from "Helper/transactionNav";
import {
    canAccessEntity,
    canWriteEntity,
    visibleTransactions,
} from "Helper/roleAccess";
import PartyWorkspace from "pages/Details/Customer/PartyWorkspace";

const parseAppliedFilter = (filterKey) => {
    if (!filterKey) return undefined;
    try {
        const parsed = JSON.parse(filterKey);
        if (
            typeof parsed?.value === "string" &&
            ["equals", "contains"].includes(parsed.operator)
        ) {
            return parsed;
        }
    } catch {
        return undefined;
    }
    return undefined;
};

const DetailsLayout = () => {
    const { tenantId, entity, id, pageNo, pageSize } = useParams();
    const { profile } = useOutletContext();

    const [selectedRowKey, setSelectedRowKey] = useState(null);
    const [selectedPartyId, setSelectedPartyId] = useState(null);
    const [partyRefreshKey, setPartyRefreshKey] = useState(0);
    const [details, setDetails] = useState(false);

    const [selectedStatus, setSelectedStatus] = useState("");
    const [columnFilters, setColumnFilters] = useState({});
    const [columnFilterEntity, setColumnFilterEntity] = useState(entity);
    const [tableSort, setTableSort] = useState({
        field: null,
        order: null,
    });
    const pendingColumnFilterKey = useRef(null);
    const [reportLoading, setReportLoading] = useState(false);
    const [bank, setBank] = useState("");
    const [monthKey, setMonthKey] = useState("this-month");
    const [dateRange, setDateRange] = useState(() => [
        dayjs().startOf("month"),
        dayjs().endOf("month"),
    ]);
    const [formKey, setFormKey] = useState(Date.now());

    const dataForTable = ListModule(entity);
    const [deleteRowKeys, setDeleteRowKeys] = useState([]);
    const { adminApiCall, appApiCall } = useAuth();
    const { columnOptions, visibleKeys, saveVisibleKeys, resetColumns } =
        useListColumns(entity);

    const [show, setShow] = useState(false);
    const location = useLocation();

    const navigate = useNavigate();
    const switcherItems = visibleTransactions(profile);
    const canCreate = canWriteEntity(profile, entity);
    const canOpen = canAccessEntity(profile, entity);

    const showDateFilter = usesListDateFilter(entity);
    const showSummary = usesListSummary(entity);
    const activeColumnFilters =
        columnFilterEntity === entity ? columnFilters : {};
    const hasColumnSearch = Object.values(activeColumnFilters).some(
        (columnFilter) =>
            columnFilter?.value !== undefined &&
            String(columnFilter.value).trim() !== ""
    );

    const { data, total, summary, isLoading, fetchData } = useDataFetching(
        entity,
        dataForTable.select,
        pageNo,
        pageSize,
        undefined,
        {
            fromDate: showDateFilter
                ? dateRange?.[0]?.format("YYYY-MM-DD")
                : undefined,
            toDate: showDateFilter
                ? dateRange?.[1]?.format("YYYY-MM-DD")
                : undefined,
            status: selectedStatus,
            bank,
            columnFilters: activeColumnFilters,
            sortField: tableSort.field || undefined,
            sortOrder: tableSort.order || undefined,
        }
    );

    const resetListPage = () => {
        if (Number(pageNo) !== 1) {
            navigate(`/app/${tenantId}/${entity}/1/${pageSize}`, {
                replace: true,
            });
        }
    };

    const applyMonth = (key) => {
        setMonthKey(key);
        resetListPage();
        const now = dayjs();
        if (key === "this-month") {
            setDateRange([now.startOf("month"), now.endOf("month")]);
        } else if (key === "last-month") {
            const last = now.subtract(1, "month");
            setDateRange([last.startOf("month"), last.endOf("month")]);
        } else if (key === "this-quarter") {
            const quarterStartMonth = Math.floor(now.month() / 3) * 3;
            const start = now.month(quarterStartMonth).startOf("month");
            setDateRange([start, start.add(2, "month").endOf("month")]);
        } else if (key === "this-fy") {
            const startYear = now.month() >= 3 ? now.year() : now.year() - 1;
            setDateRange([
                dayjs(`${startYear}-04-01`),
                dayjs(`${startYear + 1}-03-31`),
            ]);
        }
    };

    const money = (value) =>
        Number(value || 0).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        });

    const reportMeta = () => ({
        entity,
        columns: getReportColumns(columnOptions, visibleKeys),
        fromDate: showDateFilter ? dateRange?.[0]?.format("DD/MM/YYYY") : "",
        toDate: showDateFilter ? dateRange?.[1]?.format("DD/MM/YYYY") : "",
        companyName: profile?.user?.companyName,
        phone: profile?.user?.phone || profile?.tenant?.phone,
    });

    const fetchReportRows = async () => {
        const response = await appApiCall(
            "post",
            "read",
            {
                entity,
                pageNo: 1,
                pageSize: 5000,
                fromDate: showDateFilter
                    ? dateRange?.[0]?.format("YYYY-MM-DD")
                    : undefined,
                toDate: showDateFilter
                    ? dateRange?.[1]?.format("YYYY-MM-DD")
                    : undefined,
                status: selectedStatus,
                bank,
            },
            {}
        );
        if (!response.success) {
            throw new Error(response.message || "Could not load report data");
        }
        return response.result || [];
    };

    const exportExcelReport = async () => {
        setReportLoading(true);
        try {
            const rows = await fetchReportRows();
            downloadExcelReport({ ...reportMeta(), rows });
        } catch (error) {
            NotificationHandler.error(error.message);
        }
        setReportLoading(false);
    };

    const exportPdfReport = async () => {
        setReportLoading(true);
        try {
            const rows = await fetchReportRows();
            const blob = await pdf(
                <ListReportPdf {...reportMeta()} rows={rows} />
            ).toBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${getReportTitle(entity).replace(/\s+/g, "-")}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            NotificationHandler.error(error.message);
        }
        setReportLoading(false);
    };
    const openNewModal = () => {
        setSelectedRowKey(null);
        setFormKey(Date.now());
        setShow(true);
    };

    const statusOptions =
        entity === "quotations"
            ? ["DRAFT", "SEND_TO_CLIENT", "FINALIZED"]
            : [
                  "DRAFT",
                  "SENT_TO_CLIENT",
                  "PARTIALLY_RECEIVED",
                  "FULL_RECEIVED",
                  "CANCELLED",
              ];

    const onTableChange = (pagination, filters = {}, sorter = {}) => {
        const { current: nextPage, pageSize: nextPageSize } = pagination;
        const sortField = sorter?.field || sorter?.columnKey;
        if (sortField && (sorter.order === "ascend" || sorter.order === "descend")) {
            setTableSort({ field: sortField, order: sorter.order });
            if (Number(pageNo) !== 1) {
                navigate(`/app/${tenantId}/${entity}/1/${pageSize}`, {
                    replace: true,
                });
            }
        } else if (sorter && Object.keys(sorter).length) {
            setTableSort({ field: null, order: null });
        }
        const appliedFilters = Object.fromEntries(
            Object.entries(filters)
                .map(([key, values]) => [
                    key,
                    parseAppliedFilter(values?.[0]),
                ])
                .filter(([, value]) => value)
        );
        const pendingKey = pendingColumnFilterKey.current;
        pendingColumnFilterKey.current = null;
        const appliedKeys = Object.keys(appliedFilters);
        let activeKey = appliedKeys[appliedKeys.length - 1];
        if (pendingKey) {
            activeKey = appliedFilters[pendingKey] ? pendingKey : null;
        }
        const nextColumnFilters = activeKey
            ? { [activeKey]: appliedFilters[activeKey] }
            : {};
        setColumnFilters((current) =>
            JSON.stringify(current) === JSON.stringify(nextColumnFilters)
                ? current
                : nextColumnFilters
        );
        setColumnFilterEntity(entity);
        if (Object.keys(nextColumnFilters).length || hasColumnSearch) {
            if (Number(pageNo) !== 1) {
                navigate(`/app/${tenantId}/${entity}/1/${pageSize}`, {
                    replace: true,
                });
            }
            return;
        }
        navigate(
            `/app/${tenantId}/${entity}/${nextPage || 1}/${nextPageSize || pageSize}`
        );
    };
    const resetFilters = () => {
        setSelectedStatus("");
        setBank("");
        setColumnFilters({});
        setTableSort({ field: null, order: null });
        applyMonth("this-month");
    };

    const rowSelection = {
        deleteRowKeys,
        onChange: (keys) => setDeleteRowKeys(keys),
    };

    const onDeleteSelected = async () => {
        let { success, message } = await adminApiCall(
            "post",
            "delete",
            {},
            { entity, tenantId, deleteRowKeys }
        );

        if (success) {
            NotificationHandler.success(message);

            fetchData();

            setDeleteRowKeys([]);
        } else {
            NotificationHandler.error(message);
        }
    };

    useEffect(() => {
        setDetails(window.location.pathname.includes("details"));
        setSelectedRowKey(id);
    }, [id]);

    const rowClassName = (record) =>
        record._id === selectedRowKey
            ? "custom-row selected-row"
            : "custom-row";

    useEffect(() => {
        setSelectedStatus("");
        setSelectedPartyId(null);
        setColumnFilters({});
        setColumnFilterEntity(entity);
        setTableSort({ field: null, order: null });
    }, [entity]);

    useEffect(() => {
        if (!canOpen) {
            NotificationHandler.error("You do not have access to this screen");
            navigate(`/app/${tenantId}/dashboard`);
        }
    }, [canOpen, navigate, tenantId]);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (params.get("new") === "1" && canCreate) {
            openNewModal();
            navigate(`/app/${tenantId}/${entity}/${pageNo}/${pageSize}`, {
                replace: true,
            });
        }
    }, [location.search, canCreate, entity, navigate, pageNo, pageSize, tenantId]);

    const paidLabel = [
        "paymentsmade",
        "expenses",
        "purchases",
        "purchaseorders",
    ].includes(entity)
        ? "Paid"
        : "Received";
    const changePercent = Number(summary?.changePercent || 0);

    const titleMenu = {
        items: switcherItems.map((item) => ({
            key: item.entity,
            label: (
                <div className="vyapar-switcher-item">
                    <span>{item.label}</span>
                    {item.entity === entity ? <CheckOutlined /> : null}
                </div>
            ),
        })),
        onClick: ({ key }) => {
            if (key !== entity) {
                navigate(`/app/${tenantId}/${key}/1/10`);
            }
        },
    };

    if (!canOpen) return null;

    if (entity === "customers") {
        return (
            <div className="erp-list-page">
                <div className="vyapar-list-top">
                    <h2 className="erp-list-title">Parties</h2>
                    {canCreate && (
                        <button
                            type="button"
                            className="vyapar-add-btn"
                            onClick={openNewModal}
                        >
                            + {getAddLabel(entity)}
                        </button>
                    )}
                </div>
                <PartyWorkspace
                    partyId={selectedPartyId}
                    onSelectParty={setSelectedPartyId}
                    refreshKey={partyRefreshKey}
                    canEditParty={canWriteEntity(profile, "customers")}
                    canEditTransaction={(transactionEntity) =>
                        canWriteEntity(profile, transactionEntity)
                    }
                    onPartyChanged={() =>
                        setPartyRefreshKey((value) => value + 1)
                    }
                />
                <CustomDialog
                    entity={entity}
                    show={show}
                    setShow={setShow}
                    children={
                        <CustomForm
                            key={formKey}
                            entityOfModal={entity}
                            closeModal={(reload) => {
                                setShow(false);
                                if (reload) {
                                    fetchData();
                                    setPartyRefreshKey((value) => value + 1);
                                }
                            }}
                        />
                    }
                />
            </div>
        );
    }

    return (
        <Row className="erp-list-page">
            <Col xs={24} md={details ? 6 : 24}>
                <div className="vyapar-list-top">
                    <div className="vyapar-title-row">
                        {switcherItems.some((item) => item.entity === entity) ? (
                            <Dropdown
                                menu={titleMenu}
                                trigger={["click"]}
                                overlayClassName="vyapar-switcher-menu"
                            >
                                <button
                                    type="button"
                                    className="vyapar-title-switcher"
                                >
                                    {getListTitle(entity)}
                                    <DownOutlined />
                                </button>
                            </Dropdown>
                        ) : (
                            <h2 className="erp-list-title">
                                {getListTitle(entity)}
                            </h2>
                        )}
                    </div>
                    {canCreate && (
                        <button
                            type="button"
                            className="vyapar-add-btn"
                            onClick={openNewModal}
                        >
                            + {getAddLabel(entity)}
                        </button>
                    )}
                </div>

                {(showDateFilter || showSummary) && (
                    <div className="vyapar-list-summary">
                        {showDateFilter && (
                            <div className="vyapar-filter-row">
                                <Select
                                    value={monthKey}
                                    style={{ width: 160 }}
                                    onChange={applyMonth}
                                    options={[
                                        {
                                            label: "This Month",
                                            value: "this-month",
                                        },
                                        {
                                            label: "Last Month",
                                            value: "last-month",
                                        },
                                        {
                                            label: "This Quarter",
                                            value: "this-quarter",
                                        },
                                        {
                                            label: "This Financial Year",
                                            value: "this-fy",
                                        },
                                        { label: "Custom", value: "custom" },
                                    ]}
                                />
                                <DatePicker.RangePicker
                                    value={dateRange}
                                    format="DD/MM/YYYY"
                                    allowClear={false}
                                    onChange={(value) => {
                                        setMonthKey("custom");
                                        setDateRange(value);
                                        resetListPage();
                                    }}
                                />
                                {(entity === "invoices" ||
                                    entity === "quotations" ||
                                    entity === "cashinvoices" ||
                                    entity === "proformainvoices") && (
                                    <Select
                                        placeholder="All items"
                                        style={{ width: 160 }}
                                        allowClear
                                        value={selectedStatus || undefined}
                                        onChange={(value) => {
                                            setSelectedStatus(value || "");
                                            resetListPage();
                                        }}
                                        options={statusOptions.map((s) => ({
                                            label: s.replace(/_/g, " "),
                                            value: s,
                                        }))}
                                    />
                                )}
                                {[
                                    "expenses",
                                    "paymentsreceived",
                                    "paymentsmade",
                                    "invoices",
                                    "cashinvoices",
                                ].includes(entity) && (
                                    <BankSelect
                                        width="160px"
                                        updateInForm={(value) => {
                                            setBank(value || "");
                                            resetListPage();
                                        }}
                                        preFillValue={bank}
                                    />
                                )}
                            </div>
                        )}

                        {showSummary && summary && (
                            <div className="vyapar-summary-card">
                                <div className="vyapar-summary-card__top">
                                    <span>Total Amount</span>
                                    <em
                                        className={
                                            changePercent < 0 ? "down" : "up"
                                        }
                                    >
                                        {Math.abs(changePercent)}%{" "}
                                        {changePercent < 0 ? "↘" : "↗"}
                                    </em>
                                </div>
                                <strong>{money(summary.total)}</strong>
                                <div className="vyapar-summary-card__meta">
                                    vs last month
                                </div>
                                <div className="vyapar-summary-card__paid">
                                    {paidLabel}: {money(summary.received)}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                <div
                    className={`vyapar-table-tools${
                        !showDateFilter && !showSummary
                            ? " vyapar-table-tools--spaced"
                            : ""
                    }`}
                >
                    {!details && (
                        <ListColumnPicker
                            columns={columnOptions}
                            onSave={saveVisibleKeys}
                            onReset={resetColumns}
                        />
                    )}
                    <Button
                        icon={<FileExcelOutlined />}
                        loading={reportLoading}
                        onClick={exportExcelReport}
                    >
                        Excel
                    </Button>
                    <Button
                        icon={<FilePdfOutlined />}
                        loading={reportLoading}
                        onClick={exportPdfReport}
                    >
                        PDF
                    </Button>
                    {deleteRowKeys.length > 0 && (
                        <Button danger onClick={onDeleteSelected}>
                            Delete
                        </Button>
                    )}
                    <Button onClick={resetFilters}>Refresh</Button>
                </div>

                <CustomTable
                    columns={buildListColumns({
                        entity,
                        details,
                        handlers: {
                            onStatusUpdated: fetchData,
                            onApplyColumnFilter: (columnKey) => {
                                pendingColumnFilterKey.current = columnKey;
                            },
                            sortField: tableSort.field,
                            sortOrder: tableSort.order,
                        },
                        columnOptions,
                        visibleKeys,
                        columnFilters: activeColumnFilters,
                    })}
                    dataSource={data}
                    isLoading={isLoading}
                    onTableChange={onTableChange}
                    rowClassName={rowClassName}
                    pagination={!hasColumnSearch}
                    totalCount={total}
                    currentPage={pageNo}
                    rowSelection={rowSelection}
                />

                <CustomDialog
                    entity={entity}
                    show={show}
                    setShow={setShow}
                    children={
                        <CustomForm
                            key={formKey}
                            entityOfModal={entity}
                            closeModal={(reload) => {
                                setShow(false);
                                if (reload) fetchData();
                            }}
                        />
                    }
                />
            </Col>
        </Row>
    );
};

export default DetailsLayout;
