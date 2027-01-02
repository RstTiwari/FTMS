import Taglabel from "components/Comman/Taglabel";
import ShowEntityNo from "components/Comman/ShowEntityNo";
import MoreActionDropDown from "components/Comman/MoreActionDropDown";
import MoreActionDropDownData from "Data/MoreActionDropDownData";
import StatusTableSelect from "components/Comman/StatusTableSelect";
import { jsDateIntoDayjsDate } from "Helper/EpochConveter";
import { normalizeStatusValue } from "Helper/entityStatus";
import { useEffect, useState } from "react";
import { Image, Input, InputNumber, Button, Select } from "antd";
import { FilterOutlined } from "@ant-design/icons";
import {
    getDocumentDateField,
    isNumericTableFilterColumn,
    isTableFilterColumn,
    isTableSortColumn,
} from "./listColumnMeta";

const text = (value, details) => (
    <Taglabel type="text" text={value || "—"} details={details} />
);

const amount = (value, details) => (
    <span className="list-amount">
        <Taglabel
            type="amount"
            text={value === 0 || value ? value : "—"}
            details={details}
        />
    </span>
);

const date = (value, details) =>
    text(value ? jsDateIntoDayjsDate(value) : "—", details);

const dateTime = (value) => {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const money = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return number.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    });
};

const party = (value, details) => (
    <Taglabel type="customer" text={value || "—"} details={details} />
);

const docNo = (record) => (
    <ShowEntityNo
        prefix={record.prefix}
        no={record.no}
        suffix={record.suffix}
    />
);

const statusCell = (entity, record, details, handlers) => {
    if (
        !details &&
        ["quotations", "invoices", "cashinvoices", "proformainvoices"].includes(entity)
    ) {
        return (
            <StatusTableSelect
                entity={entity}
                recordId={record._id}
                value={record.status}
                onUpdated={handlers.onStatusUpdated}
            />
        );
    }
    return text(normalizeStatusValue(entity, record.status) || record.status, details);
};

const COLUMN_RENDERERS = {
    customers: {
        name: (r, d) => party(r.name, d),
        balance: (r) => (
            <span className={Number(r.balance) < 0 ? "party-amount-pay" : "party-amount-receive"}>
                {money(Math.abs(Number(r.balance) || 0))}
            </span>
        ),
        type: (r, d) => text(r.type || "CUSTOMER", d),
        contactPerson: (r, d) => text(r.contactPerson, d),
        phone: (r, d) => text(r.phone, d),
        email: (r, d) => text(r.email, d),
        gstNo: (r, d) => text(r.gstNo, d),
        panNo: (r, d) => text(r.panNo, d),
        alternateEmail: (r, d) => text(r.alternateEmail, d),
        advanceAmount: (r, d) => amount(r.advanceAmount, d),
        billingCity: (r, d) => text(r.billingAddress?.city, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    vendors: {
        name: (r, d) => party(r.name, d),
        contactPerson: (r, d) => text(r.contactPerson, d),
        phone: (r, d) => text(r.phone, d),
        email: (r, d) => text(r.email, d),
        gstNo: (r, d) => text(r.gstNo, d),
        panNo: (r, d) => text(r.panNo, d),
        advanceAmount: (r, d) => amount(r.advanceAmount, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    products: {
        name: (r, d) => party(r.name, d),
        code: (r, d) => text(r.code, d),
        image: (r) =>
            r.image ? (
                <Image width={56} height={36} src={r.image} style={{ objectFit: "cover" }} />
            ) : (
                text("No image")
            ),
        rate: (r, d) => amount(r.rate, d),
        purchaseRate: (r, d) => amount(r.purchaseRate, d),
        hsnCode: (r, d) => text(r.hsnCode, d),
        itemType: (r, d) => text(r.itemType, d),
        description: (r, d) => text(r.description, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    quotations: {
        no: (r) => docNo(r),
        customer: (r, d) => party(r.customer?.name || r.temCustomerName, d),
        quoteDate: (r, d) => date(r.quoteDate, d),
        expiryDate: (r, d) => date(r.expiryDate, d),
        status: (r, d, e, h) => statusCell("quotations", r, d, h),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        taxAmount: (r, d) => amount(r.taxAmount, d),
        grandTotal: (r, d) => amount(r.grandTotal, d),
        type: (r, d) => text(r.type, d),
        salesPerson: (r, d) => text(r.salesPerson, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    invoices: {
        no: (r) => docNo(r),
        quotationNo: (r, d) => text(r.quotationNo, d),
        customer: (r, d) => party(r.customer?.name, d),
        invoiceDate: (r) => text(dateTime(r.invoiceDate)),
        dueDate: (r, d) => date(r.dueDate, d),
        status: (r, d, e, h) => statusCell("invoices", r, d, h),
        bank: (r, d) => text(r.bank, d),
        transaction: (r, d) => text(r.type || "Sale", d),
        paymentType: (r, d) => text(r.bank || "Cash", d),
        balance: (r) => text(money((r.grandTotal || 0) - (r.paymentReceived || 0))),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        taxAmount: (r, d) => amount(r.taxAmount, d),
        grandTotal: (r, d) => amount(r.grandTotal, d),
        paymentReceived: (r) => text(money(r.paymentReceived)),
        type: (r, d) => text(r.type, d),
        vehicleNo: (r, d) => text(r.vehicleNo, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    cashinvoices: {
        no: (r) => docNo(r),
        customer: (r, d) => party(r.customer?.name, d),
        invoiceDate: (r, d) => date(r.invoiceDate, d),
        dueDate: (r, d) => date(r.dueDate, d),
        status: (r, d, e, h) => statusCell("cashinvoices", r, d, h),
        bank: (r, d) => text(r.bank, d),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        taxAmount: (r, d) => amount(r.taxAmount, d),
        grandTotal: (r, d) => amount(r.grandTotal, d),
        paymentReceived: (r, d) => amount(r.paymentReceived, d),
        type: (r, d) => text(r.type, d),
        vehicleNo: (r, d) => text(r.vehicleNo, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    proformainvoices: {
        no: (r) => docNo(r),
        customer: (r, d) => party(r.customer?.name, d),
        invoiceDate: (r, d) => date(r.invoiceDate, d),
        dueDate: (r, d) => date(r.dueDate, d),
        status: (r, d, e, h) => statusCell("proformainvoices", r, d, h),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        taxAmount: (r, d) => amount(r.taxAmount, d),
        grandTotal: (r, d) => amount(r.grandTotal, d),
        paymentReceived: (r, d) => amount(r.paymentReceived, d),
        type: (r, d) => text(r.type, d),
        vehicleNo: (r, d) => text(r.vehicleNo, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    challans: {
        no: (r) => docNo(r),
        deliveredTo: (r, d) => party(r.delivery?.to, d),
        challanDate: (r, d) => date(r.challanDate, d),
        status: (r, d) => text(r.status, d),
        challanType: (r, d) => text(r.challanType, d),
        vehicleNo: (r, d) => text(r.vehicleNo, d),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    purchases: {
        no: (r) => docNo(r),
        vendor: (r, d) => party(r.vendor?.name, d),
        purchaseDate: (r, d) => date(r.purchaseDate, d),
        deliveryDate: (r, d) => date(r.deliveryDate, d),
        status: (r, d) => text(r.status, d),
        grossTotal: (r, d) => amount(r.grossTotal, d),
        taxAmount: (r, d) => amount(r.taxAmount, d),
        grandTotal: (r, d) => amount(r.grandTotal, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    paymentsreceived: {
        no: (r) => docNo(r),
        customer: (r, d) => party(r.customer?.name, d),
        paymentDate: (r, d) => date(r.paymentDate, d),
        amount: (r, d) => amount(r.amount, d),
        bank: (r, d) => text(r.bank, d),
        paymentMode: (r, d) => text(r.paymentMode, d),
        paymentType: (r, d) => text(r.paymentType, d),
        ref: (r, d) => text(r.ref, d),
        quoteNo: (r, d) => text(r.quoteNo, d),
        note: (r, d) => text(r.note, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    paymentsmade: {
        no: (r) => docNo(r),
        vendor: (r, d) => party(r.vendor?.name, d),
        paymentDate: (r, d) => date(r.paymentDate, d),
        amount: (r, d) => amount(r.amount, d),
        bank: (r, d) => text(r.bank, d),
        paymentMode: (r, d) => text(r.paymentMode, d),
        ref: (r, d) => text(r.ref, d),
        note: (r, d) => text(r.note, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    expenses: {
        expenseDate: (r, d) => date(r.expenseDate, d),
        no: (r) => docNo(r),
        categoryName: (r, d) => party(r.categoryName, d),
        amount: (r, d) => amount(r.amount, d),
        bank: (r, d) => text(r.bank, d),
        note: (r, d) => text(r.note, d),
        customer: (r, d) => party(r.customer?.name, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    workorders: {
        no: (r) => docNo(r),
        type: (r, d) => party(r.type, d),
        startDate: (r, d) => date(r.startDate, d),
        dueDate: (r, d) => date(r.dueDate, d),
        status: (r, d) => text(r.status, d),
        incharge: (r, d) => text(r.incharge, d),
        quotationNo: (r, d) => text(r.quotationNo, d),
        createdAt: (r, d) => date(r.createdAt, d),
    },
    user: {
        name: (r, d) => party(r.name, d),
        email: (r, d) => text(r.email, d),
        role: (r, d) => text(r.role, d),
        status: (r, d) => text(r.removed ? "Inactive" : "Active", d),
        created: (r, d) => text(r.created, d),
    },
    leads: {
        source: (r, d) => text(r.source, d),
        customer: (r, d) => party(r.customer?.name, d),
        recivedDate: (r, d) => text(r.recivedDate, d),
        status: (r, d) => text(r.status, d),
    },
};

Object.keys(COLUMN_RENDERERS).forEach((entityKey) => {
    if (!COLUMN_RENDERERS[entityKey].updatedAt) {
        COLUMN_RENDERERS[entityKey].updatedAt = (r) =>
            text(dateTime(r.updatedAt));
    }
});

const AMOUNT_KEYS = new Set([
    "grossTotal",
    "taxAmount",
    "grandTotal",
    "amount",
    "rate",
    "purchaseRate",
    "paymentReceived",
    "advanceAmount",
    "balance",
]);

const parseFilterKey = (key, defaultOperator) => {
    if (!key) return { value: "", operator: defaultOperator };
    try {
        const parsed = JSON.parse(key);
        if (typeof parsed?.value === "string") {
            return {
                value: parsed.value,
                operator: parsed.operator || defaultOperator,
            };
        }
    } catch {
        return { value: String(key), operator: defaultOperator };
    }
    return { value: "", operator: defaultOperator };
};

const RemoteColumnFilter = ({
    columnKey,
    columnLabel,
    numeric,
    dateField,
    selectedKeys,
    setSelectedKeys,
    confirm,
    clearFilters,
    onApplyColumnFilter,
}) => {
    const defaultOperator = numeric ? "equals" : "contains";
    const selectedFilterKey = selectedKeys[0];
    const initialFilter = parseFilterKey(selectedFilterKey, defaultOperator);
    const [operator, setOperator] = useState(initialFilter.operator);
    const [value, setValue] = useState(initialFilter.value);

    useEffect(() => {
        const nextFilter = parseFilterKey(selectedFilterKey, defaultOperator);
        setOperator(nextFilter.operator);
        setValue(nextFilter.value);
    }, [selectedFilterKey, defaultOperator]);

    const applyFilter = () => {
        setSelectedKeys(
            value === ""
                ? []
                : [JSON.stringify({ operator, value: String(value) })]
        );
        onApplyColumnFilter?.(columnKey);
        confirm();
    };

    const resetFilter = () => {
        setOperator(defaultOperator);
        setValue("");
        clearFilters?.();
        setSelectedKeys([]);
        confirm();
    };

    return (
        <div
            style={{ width: 210, padding: 12 }}
            onKeyDown={(event) => event.stopPropagation()}
        >
            <label
                htmlFor={`${columnKey}-filter-operator`}
                style={{ display: "block", marginBottom: 6, color: "#667085" }}
            >
                Select Category
            </label>
            <Select
                id={`${columnKey}-filter-operator`}
                value={operator}
                onChange={setOperator}
                style={{ width: "100%", marginBottom: 12 }}
                options={
                    numeric
                        ? [
                              { label: "Equal To", value: "equals" },
                              { label: "Contains", value: "contains" },
                          ]
                        : [
                              { label: "Contains", value: "contains" },
                              { label: "Equal To", value: "equals" },
                          ]
                }
            />
            <label
                htmlFor={`${columnKey}-filter-value`}
                style={{ display: "block", marginBottom: 6, color: "#667085" }}
            >
                {columnLabel}
            </label>
            {numeric ? (
                <InputNumber
                    id={`${columnKey}-filter-value`}
                    value={value === "" ? null : Number(value)}
                    onChange={(nextValue) =>
                        setValue(nextValue === null ? "" : String(nextValue))
                    }
                    min={columnKey === "no" ? 0 : undefined}
                    precision={columnKey === "no" ? 0 : undefined}
                    style={{ width: "100%", marginBottom: 12 }}
                />
            ) : (
                <Input
                    id={`${columnKey}-filter-value`}
                    value={value}
                    placeholder={
                        dateField ? "DD/MM/YYYY or partial" : undefined
                    }
                    onChange={(event) => setValue(event.target.value)}
                    onPressEnter={applyFilter}
                    style={{ marginBottom: 12 }}
                />
            )}
            <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}
            >
                <Button
                    onClick={resetFilter}
                    style={{
                        backgroundColor: "#f3f4f6",
                        borderColor: "#f3f4f6",
                        borderRadius: 18,
                        color: "#667085",
                    }}
                >
                    Clear
                </Button>
                <Button
                    type="primary"
                    danger
                    onClick={applyFilter}
                    style={{
                        backgroundColor: "#f0143c",
                        borderColor: "#f0143c",
                        borderRadius: 18,
                    }}
                >
                    Apply
                </Button>
            </div>
        </div>
    );
};

export const buildListColumns = ({
    entity,
    details = false,
    handlers = {},
    columnOptions = [],
    visibleKeys = [],
    columnFilters = {},
}) => {
    const renderers = COLUMN_RENDERERS[entity] || {};
    const visible = new Set(
        visibleKeys.length
            ? visibleKeys
            : columnOptions
                  .filter((col) => col.visible || col.locked)
                  .map((col) => col.key)
    );

    const dataColumns = columnOptions
        .filter((col) => visible.has(col.key) && renderers[col.key])
        .map((col) => {
            const isNumericFilter = isNumericTableFilterColumn(
                entity,
                col.key
            );
            const isDateFilter =
                getDocumentDateField(entity) === col.key;
            const isFilterableColumn = isTableFilterColumn(entity, col.key);
            const isSortableColumn = isTableSortColumn(entity, col.key);

            return {
                title: <span className="list-col-title">{col.label}</span>,
                dataIndex: col.key,
                key: col.key,
                align: AMOUNT_KEYS.has(col.key) ? "right" : "left",
                width: AMOUNT_KEYS.has(col.key) ? 130 : 160,
                ...(isSortableColumn
                    ? {
                          sorter: true,
                          sortOrder:
                              handlers.sortField === col.key
                                  ? handlers.sortOrder || null
                                  : null,
                      }
                    : {}),
                ...(isFilterableColumn
                    ? {
                          filteredValue: columnFilters[col.key]
                              ? [JSON.stringify(columnFilters[col.key])]
                              : null,
                          filterIcon: (filtered) => (
                              <FilterOutlined
                                  style={{
                                      color: filtered ? "#f0143c" : "#94a3b8",
                                  }}
                              />
                          ),
                          filterDropdown: (props) => (
                              <RemoteColumnFilter
                                  {...props}
                                  columnKey={col.key}
                                  columnLabel={col.label}
                                  numeric={isNumericFilter}
                                  dateField={isDateFilter}
                                  onApplyColumnFilter={
                                      handlers.onApplyColumnFilter
                                  }
                              />
                          ),
                      }
                    : {}),
                render: (_, record) =>
                    renderers[col.key](record, details, entity, handlers),
            };
        });

    if (!details && entity !== "customers") {
        dataColumns.push({
            title: <span className="list-col-title">Actions</span>,
            dataIndex: "operation",
            key: "operation",
            width: 88,
            align: "center",
            render: (_, record) => (
                <MoreActionDropDown
                    entity={entity}
                    items={MoreActionDropDownData(entity)}
                    rowData={record}
                    onChanged={handlers.onStatusUpdated}
                    variant="vyapar"
                />
            ),
        });
    }

    return dataColumns;
};

export default buildListColumns;
