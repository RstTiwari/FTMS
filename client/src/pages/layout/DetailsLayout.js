import { Row, Col, Select, Input, Button } from "antd";
import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";

import CustomTable from "components/CustomTable";
import useDataFetching from "Hook/useDataFetching";
import ListModule from "module/ListModule/ListModule";
import "App.css";
import CoustomButton from "components/Comman/CoustomButton";
import { fetchTitleName } from "Helper/PageTitle";
import CustomDialog from "components/CustomDialog";
import CustomForm from "components/CreateCustomForm";
import useDebounce from "Hook/useDebounce";
import useSearch from "Hook/useSearch";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import BankSelect from "components/Comman/BankSelect";
import useListColumns from "Hook/useListColumns";
import ListColumnPicker from "components/ListColumnPicker";
import buildListColumns from "list/buildListColumns";

const DetailsLayout = () => {
    const { tenantId, entity, id, pageNo, pageSize } = useParams();

    const [selectedRowKey, setSelectedRowKey] = useState(null);
    const [details, setDetails] = useState(false);

    const [searchInput, setSearchInput] = useState("");
    const [selectedFY, setSelectedFY] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("");
    const [bank ,setBank] = useState("")
    const [formKey, setFormKey] = useState(Date.now());

    const debouncedSearch = useDebounce(searchInput, 300);

    const dataForTable = ListModule(entity);
    const [deleteRowKeys, setDeleteRowKeys] = useState([]);
    const { adminApiCall } = useAuth();
    const {
        columnOptions,
        visibleKeys,
        saveVisibleKeys,
        resetColumns,
    } = useListColumns(entity);

    const [show, setShow] = useState(false);
    const location = useLocation();

    const navigate = useNavigate();

    const { data, total, isLoading, fetchData } = useDataFetching(
        entity,
        dataForTable.select,
        pageNo,
        pageSize
    );

    const {
        data: searchResults,
        isLoading: searchLoading,
        refetch: refetchSearch,
    } = useSearch(
        entity,
        debouncedSearch,
        selectedFY,
        selectedStatus,
        bank,
        dataForTable.select
    );

    const isFiltering =
        debouncedSearch.trim() || selectedFY || selectedStatus || bank;

    const getFinancialYears = () => {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth();

        let startYear = currentMonth >= 3 ? currentYear : currentYear - 1;

        const years = [];
        for (let i = 0; i < 5; i++) {
            const from = startYear - i;
            const to = from + 1;
            years.push(`${from}-${to}`);
        }
        return years;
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

    const onTableChange = (pagination) => {
        const { current: pageNo, pageSize } = pagination;
        navigate(`/app/${tenantId}/${entity}/${pageNo}/${pageSize}`);
    };
    const resetFilters = () => {

    setSearchInput("");
    setSelectedFY("");
    setSelectedStatus("");
    setBank("");

};

const handleSearchChange = (e) => {

    resetFilters();

    setSearchInput(e.target.value);
};

const handleFYChange = (value) => {

    resetFilters();

    setSelectedFY(value || "");
};

const handleStatusChange = (value) => {

    resetFilters();

    setSelectedStatus(value || "");
};

const handleBankChange = (value) => {

    resetFilters();

    setBank(value || "");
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

            if (isFiltering) {
                await refetchSearch(); 
            } else {
                fetchData();
            }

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

        setSearchInput("");
        setSelectedFY("");
        setSelectedStatus("");

    }, [location.pathname]);

    return (
        <Row className="erp-list-page">
            <Col xs={24} md={details ? 6 : 24}>

                <div className="erp-list-header">
                    <div>
                        <div className="erp-list-kicker">Workspace</div>
                        <h2 className="erp-list-title">
                            {fetchTitleName(entity) || entity}
                        </h2>
                    </div>
                    <div className="erp-list-header-actions">
                        <CoustomButton
                            text="NEW"
                            onClick={openNewModal}
                        />
                    </div>
                </div>

                <div className="erp-list-toolbar">

                    <Input
                        placeholder="Search..."
                        style={{ width: 150 }}
                        value={searchInput}
                        onChange={handleSearchChange}
                        allowClear
                    />

                    <Select
                        placeholder="FY"
                        style={{ width: 150 }}
                        allowClear
                        value={selectedFY || undefined}
                       onChange={handleFYChange}
                        options={getFinancialYears().map((fy) => ({
                            label: fy,
                            value: fy,
                        }))}
                    />

                    {(entity === "invoices" ||
                        entity === "quotations" ||
                        entity === "cashinvoices") && (
                        <Select
                            placeholder="Status"
                            style={{ width: 180 }}
                            allowClear
                            value={selectedStatus || undefined}
                            onChange={handleStatusChange}
                            options={statusOptions.map((s) => ({
                                label: s.replace(/_/g, " "),
                                value: s,
                            }))}
                        />
                    )}
                    {
                        ["expenses","paymentsreceived","paymentsmade","invoices"].includes(entity) && (
                            <BankSelect width="10vw"  updateInForm={handleBankChange} preFillValue={""}/>
                        )
                    }

                    <Button
                        onClick={() => {
                            resetFilters();
                            fetchData();
                        }}
                    >
                        Refresh
                    </Button>

                    {deleteRowKeys.length > 0 && (
                        <Button danger onClick={onDeleteSelected}>
                            Delete
                        </Button>
                    )}
                </div>

                {!details && (
                    <div className="erp-list-table-bar">
                        <ListColumnPicker
                            columns={columnOptions}
                            onSave={saveVisibleKeys}
                            onReset={resetColumns}
                        />
                    </div>
                )}

                <CustomTable
                    columns={buildListColumns({
                        entity,
                        details,
                        handlers: {
                            onStatusUpdated: () => {
                                if (isFiltering) {
                                    refetchSearch();
                                } else {
                                    fetchData();
                                }
                            },
                        },
                        columnOptions,
                        visibleKeys,
                    })}
                    dataSource={isFiltering ? searchResults : data}
                    isLoading={isFiltering ? searchLoading : isLoading}
                    onTableChange={onTableChange}
                    rowClassName={rowClassName}
                    pagination={!isFiltering}
                    totalCount={isFiltering ? 0 : total}
                    currentPage={isFiltering ? 0 : pageNo}
                    rowSelection={rowSelection}
                />

                {/* MODAL */}
                <CustomDialog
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