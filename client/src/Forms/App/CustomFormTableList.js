import React, { useEffect, useState, useRef, useMemo } from "react";
import {
    Form,
    Table,
    Button,
    Select,
    Row,
    Col,
    Divider,
    Input,
    InputNumber,
    Tooltip,
    Checkbox,
    Popover,
} from "antd";
import { PlusOutlined, DeleteOutlined, SettingOutlined } from "@ant-design/icons";
import FormItemCol from "components/Comman/FormItemCol";
import Taglabel from "components/Comman/Taglabel";
import CustomModel from "components/CustomProductSelect";
import TaxPercent from "components/Comman/TaxPercent";
import { useParams } from "react-router-dom";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import CoustomButton from "components/Comman/CoustomButton";
import {
    getFormLayoutSettings,
    ITEM_TABLE_COLUMN_WIDTHS,
} from "Helper/formLayoutConfig";
import ItemImageUpload from "components/Comman/ItemImageUpload";

const CustomFormTableList = ({ form }) => {
    const { entity, tenantId } = useParams();
    const { appApiCall } = useAuth();
    const unitOptions = getFormLayoutSettings(tenantId).unitOptions;
    const clearProductImage = (rowName) => {
        const items = [...(form.getFieldValue("items") || [])];
        items[rowName] = { ...items[rowName], image: "" };
        form.setFieldsValue({ items });
    };

    const calculateDiscount = (discountPercent, rate) => {
        let discoumntAmount = Math.floor((rate * discountPercent) / 100);
        return Math.ceil(rate - discoumntAmount);
    };

    const calculateTaxAmount = (taxPercent, rate, qty) => {
        let taxAmount = (rate * taxPercent) / 100;
        return taxAmount * qty;
    };

    const handleItemsUpdate = (value, filedName, rowName, options, rowKey) => {
        const items = form.getFieldValue("items");
        let temObj = items[rowName];
        if (options) {
            temObj.gstType = options.type
        }
        if (filedName === "code" || filedName === "description") {
            let { details } = value;
            if (details?.image) {
                temObj.image = details.image;
            }
            temObj.code = details?.code || temObj.code || "";
            temObj.description =
                details?.name ?? value?.description ?? temObj.description;
            temObj.hsnCode = details?.hsnCode || "";
            temObj.rate = details?.rate || 0;
            let finalAmount = calculateDiscount(
                temObj?.discountPercent || 0,
                temObj?.rate || 0
            );
            temObj.discountAmount = finalAmount;
            temObj.taxAmount = calculateTaxAmount(
                temObj?.gstPercent || 0,
                temObj?.discountAmount || temObj.rate,
                temObj?.qty || 0
            );
            temObj.finalAmount = temObj.discountAmount * temObj.qty;
        } else if (filedName === "hsnCode") {
            temObj.hsnCode = value;
        } else if (filedName === "unit") {
            temObj.unit = value;
        } else if (filedName === "qty") {
            temObj.qty = value;
            temObj.taxAmount = calculateTaxAmount(
                temObj?.gstPercent || 0,
                temObj?.rate,
                temObj?.qty || 0
            );
            temObj.finalAmount = Math.ceil(value * temObj.rate);
        } else if (filedName === "rate") {
            temObj.rate = value;
            let finalAmount = calculateDiscount(
                temObj?.discountPercent || 0,
                temObj?.rate || 0
            );
            temObj.discountAmount = finalAmount;
            temObj.taxAmount = calculateTaxAmount(
                temObj?.gstPercent || 0,
                temObj?.discountAmount || temObj?.rate,
                temObj?.qty || 0
            );
            temObj.finalAmount = Math.ceil(temObj.discountAmount * temObj.qty);
        } else if (filedName === "gstPercent") {
            value = options.rate;
            temObj.gstPercent = value;
            temObj.taxAmount = calculateTaxAmount(
                temObj?.gstPercent || 0,
                temObj?.discountAmount || temObj?.rate,
                temObj?.qty || 0
            );
        } else if (filedName === "discountPercent") {
            value = Number(value);
            temObj.discountPercent = value;

            let finalAmount = calculateDiscount(
                temObj.discountPercent,
                temObj.rate
            );
            temObj.taxAmount = calculateTaxAmount(
                temObj?.gstPercent || 0,
                finalAmount,
                temObj?.qty || 0
            );
            temObj.discountAmount = finalAmount;
            temObj.finalAmount = temObj.discountAmount * temObj.qty;
        }

        items[rowName] = temObj;
        form.setFieldsValue({ items: items });


        const taxValues = [];

        items.forEach((item) => {
            if (!item.gstPercent || !item.taxAmount) return;

            const gstValue = item.gstPercent;
            const taxAmount = item.taxAmount;

            const addOrUpdate = (taxName, rate, type, amount) => {
                const existing = taxValues.find(
                    (t) => t.type === type && t.rate === rate
                );
                if (existing) {
                    existing.amount += Math.ceil(amount);
                } else {
                    taxValues.push({
                        taxName,
                        rate,
                        type,
                        amount: Math.ceil(amount),
                    });
                }
            };


            if (item.gstType === "IGST") {
                addOrUpdate(`IGST%${gstValue}`, gstValue, "IGST", taxAmount);
            } else {
                const halfRate = gstValue / 2;
                const halfAmount = taxAmount / 2;
                addOrUpdate(`CGST%${halfRate}+SGST%${halfRate}`, halfRate, "CGST", taxAmount);
                // addOrUpdate(`SGST@${halfRate}`, halfRate,"SGST", halfAmount) 
            }
        });
        taxValues.sort((a, b) => a.rate - b.rate)
        form.setFieldsValue({ taxValues: taxValues })




        // Tax Calculator
        let grossTotal = items.reduce((a, b) => a + b.finalAmount, 0);
        const temItems = items.map((item) => ({
            ...item,
            taxAmount: item.taxAmount,
        }));

        let taxAmount = temItems.reduce(
            (acc, item) => acc + (item.taxAmount || 0),
            0
        );
        let totalWithTax = grossTotal + taxAmount;
        let otherChargesAmount = 0
        let otherCharges = form.getFieldValue("otherCharges") || [];
        otherCharges.forEach((charge) => {

            if (charge.action === "add") {
                otherChargesAmount += charge.amount || 0;
            } else {
                otherChargesAmount -= charge.amount || 0;
            }
        });

        let grandTotal = totalWithTax + otherChargesAmount;
        form.setFieldsValue({
            grossTotal: Math.round(grossTotal),
            taxAmount: Math.round(taxAmount),
            totalWithTax: Math.round(totalWithTax),
            grandTotal: Math.round(grandTotal),
        });
    };



    const handleDelete = (rowIndex) => {
        const items = form.getFieldValue("items") || [];
        items.splice(rowIndex, 1); // Remove the item

        // Recalculate totals
        let grossTotal = items.reduce((a, b) => a + (b.finalAmount || 0), 0);

        let taxAmount = items.reduce(
            (acc, item) => acc + (item.taxAmount || 0),
            0
        );

        let totalWithTax = grossTotal + taxAmount;
        let grandTotal = totalWithTax;

        // Determine intra/inter state

        const taxValues = [];

        items.forEach((item) => {
            if (!item.gstPercent || !item.taxAmount) return; // Skip if no GST or taxAmount

            const gstValue = item.gstPercent;
            const taxAmount = item.taxAmount;

            const addOrUpdate = (taxName, rate, type, amount) => {
                const existing = taxValues.find(
                    (t) => t.type === type && t.rate === rate
                );
                if (existing) {
                    existing.amount += Math.ceil(amount);
                } else {
                    taxValues.push({
                        taxName,
                        type,
                        rate,
                        amount: Math.ceil(amount),
                    });
                }
            };

            if (item.gstType === "IGST") {
                // For IGST, add as a separate tax type
                addOrUpdate(`IGST@${gstValue}`, gstValue, "IGST", taxAmount);
            } else {
                // For intra-state, split between CGST and SGST
                const halfRate = gstValue / 2;
                const halfAmount = taxAmount / 2;
                addOrUpdate(`CGST@${halfRate}`, gstValue, "CGST", halfAmount);
                addOrUpdate(`SGST@${halfRate}`, gstValue, "SGST", halfAmount)
            }
        });
        taxValues.sort((a, b) => a.rate - b.rate)
        form.setFieldsValue({ taxValues: taxValues })


        // Set all updated values
        form.setFieldsValue({
            items,
            grossTotal: Math.ceil(grossTotal),
            taxAmount: Math.ceil(taxAmount),
            totalWithTax: Math.ceil(totalWithTax),
            grandTotal: Math.ceil(grandTotal)
        });
    };


    // State to store selected columns
    const [selectedColumns, setSelectedColumns] = useState([]);
    const [columnOptions, setColumnOptions] = useState([]);
    const [draftColumns, setDraftColumns] = useState([]);
    const [columnPickerOpen, setColumnPickerOpen] = useState(false);
    const INITIAL_OPTIONAL_COLUMNS = ["unit", "discountPercent", "gstPercent", "taxAmount"];
    const LOCKED_ITEM_COLUMNS = [
        { value: "index", label: "#" },
        { value: "item", label: "ITEM" },
        { value: "qty", label: "QTY" },
        { value: "rate", label: "PRICE/UNIT" },
        { value: "amount", label: "AMOUNT" },
    ];

    const renderColumnHeader = (columnKey, label, spanValue, tooltip) => {
        return selectedColumns.includes(columnKey) ? (
            <Col
                className="gutter-row"
                span={spanValue}
                style={{
                    borderRight: "1px solid #bfbfbb",
                    textAlign: "center",
                }}
                key={columnKey}
            >
                <Taglabel text={label} />
                {tooltip && (
                    <Tooltip title={tooltip}>
                        <span
                            style={{
                                cursor: "pointer",
                                color: "red   ",
                                fontSize: "1rem",
                            }}
                        >
                            {" "}
                            *
                        </span>
                    </Tooltip>
                )}
            </Col>
        ) : null;
    };
    // Render Discount Amount only if Discount% is selected

    // A function to dynamically render columns with input components
    const renderColumnValue = (
        columnKey,
        component,
        spanValue,
        name,
        restField
    ) => {
        return selectedColumns.includes(columnKey) ? (
            <Col
                className="gutter-row"
                span={spanValue}
                style={{
                    textAlign: "center",
                }}
                key={columnKey}
            >
                <Form.Item {...restField} name={[name, columnKey]}>
                    {component}
                </Form.Item>
            </Col>
        ) : null;
    };

    // Calculate the dynamic span for all columns to ensure total equals 24
    // Base spans for fixed columns
    const initialBaseSpans = {
        itemDetails: 11, // Initial span for ITEM DETAILS
        qty: 3,
        rate: 3,
        gst: 3,
        totalBeforeTax: 3,
        delete: 1,
    };
    const calculateDynamicSpans = () => {
        const totalColumns = 24;

        // Copy the initial base spans
        const dynamicSpans = { ...initialBaseSpans };

        // Adjust spans based on selected columns
        selectedColumns.forEach((column) => {
            switch (column) {
                case "code":
                    dynamicSpans.itemDetails -= 2;
                    break;
                case "image":
                    dynamicSpans.itemDetails -= 2;
                    break;
                case "hsnCode":
                    dynamicSpans.itemDetails -= 2;
                    break;
                case "getPercent":
                    dynamicSpans.itemDetails -= 2;
                    break;
                case "discountPercent":
                    dynamicSpans.itemDetails -= 1;
                    dynamicSpans.qty -= 1;
                    break;
                case "discountAmount":
                    dynamicSpans.rate -= 1;
                    dynamicSpans.gst -= 1;

                    break;
                case "taxAmount":
                    dynamicSpans.itemDetails -= 1;
                    dynamicSpans.totalBeforeTax -= 1;
                    break;
                default:
                    break;
            }
        });

        // Ensure the total span of all columns is 24
        const usedSpan = Object.values(dynamicSpans).reduce(
            (acc, span) => acc + span,
            0
        );
        const remainingSpan = totalColumns - usedSpan;

        return dynamicSpans;
    };

    let dynamicSpan = calculateDynamicSpans();

    const getColumnPre = async () => {
        let response = await appApiCall(
            "post",
            "getOrCreateColumnPreferences",
            {},
            { entity, tenantId }
        );
        if (response.success) {
            const optional = (response.result || []).filter((ele) => ele?.value);
            setColumnOptions(optional);
            let selected = optional.filter((ele) => ele.status === true);
            const values = selected.map((ele) => ele.value);
            const next = values.length ? values : INITIAL_OPTIONAL_COLUMNS;
            setSelectedColumns(next);
        }
    };
    // Options for optional columns
    // Function to handle column selection
    const handleSelect = async (value, option) => {
        // lets update the clicked column
        await updateColumnStatus(value, true);
        setSelectedColumns([...selectedColumns, value]);
    };

    const handleDeSelect = async (value, options) => {
        console.log(value, options);
        await updateColumnStatus(value, false);

        let filter = selectedColumns.filter((v) => v !== value);
        setSelectedColumns(filter);

        const items = form.getFieldValue("items") || [];

        if (value === "discountPercent") {
            // Set all discountAmount to 0 and update finalAmount
            const updatedItems = items.map((item) => {
                const discountAmount = 0;
                const finalAmount = (item.qty * item.rate);
                let discountPercent = 0
                let taxAmount = calculateTaxAmount(item.gstPercent, item.rate, item.qty)
                return {
                    ...item,
                    discountPercent,
                    discountAmount,
                    taxAmount,
                    finalAmount,
                };
            });
            form.setFieldsValue({ items: updatedItems });
        }

        if (value === "gstPercent") {
            // Set all gstPercent to 0 and recalculate taxAmount
            const updatedItems = items.map((item) => {
                const gstPercent = 0;
                const taxAmount = 0;
                return {
                    ...item,
                    gstPercent,
                    taxAmount,
                };
            });
            form.setFieldsValue({ items: updatedItems, taxAmount: 0, taxValues: [] });
        }
    };


    const updateColumnStatus = async (value, status) => {
        try {
            let response = await appApiCall(
                "post",
                "updateColumnPreferences",
                {
                    value,
                    status,
                },
                { entity, tenantId }
            );
            if (response.success) {
                return true;
            } else {
                return false;
            }
        } catch (error) {
            error.log(error);
            return false;
        }
    };

    const shippingState = Form.useWatch(["shippingAddress", "state"], form);

    useEffect(() => {
        const isIntraState = shippingState?.toLowerCase() === "maharashtra";
        const items = form.getFieldValue("items") || [];

        let cgstAndSgst12 = 0,
            cgstAndSgst18 = 0,
            cgstAndSgst28 = 0;
        let igst12 = 0,
            igst18 = 0,
            igst28 = 0;

        items.forEach((item) => {
            const taxAmount = item.taxAmount || 0;

            if (isIntraState) {
                if (item.gstPercent === 12) cgstAndSgst12 += taxAmount;
                else if (item.gstPercent === 18) cgstAndSgst18 += taxAmount;
                else if (item.gstPercent === 28) cgstAndSgst28 += taxAmount;
            } else {
                if (item.gstPercent === 12) igst12 += taxAmount;
                else if (item.gstPercent === 18) igst18 += taxAmount;
                else if (item.gstPercent === 28) igst28 += taxAmount;
            }
        });

        form.setFieldsValue({
            cgstAndSgst12: isIntraState ? Math.ceil(cgstAndSgst12) : 0,
            cgstAndSgst18: isIntraState ? Math.ceil(cgstAndSgst18) : 0,
            cgstAndSgst28: isIntraState ? Math.ceil(cgstAndSgst28) : 0,
            igst12: !isIntraState ? Math.ceil(igst12) : 0,
            igst18: !isIntraState ? Math.ceil(igst18) : 0,
            igst28: !isIntraState ? Math.ceil(igst28) : 0,
        });
    }, [shippingState]);

    useEffect(() => {
        getColumnPre();
    }, []);


    const showCol = (key) => selectedColumns.includes(key);

    const fixedColWidthsPx = useMemo(() => {
        const w = ITEM_TABLE_COLUMN_WIDTHS;
        const widths = [w.index];
        if (showCol("code")) widths.push(w.code);
        widths.push(w.item);
        if (showCol("image") || entity === "quotations") widths.push(w.image);
        if (showCol("hsnCode")) widths.push(w.hsn);
        widths.push(w.qty);
        if (showCol("unit")) widths.push(w.unit);
        widths.push(w.rate);
        if (showCol("discountPercent")) widths.push(w.discount);
        if (showCol("discountAmount")) widths.push(w.disAmt);
        if (showCol("gstPercent")) widths.push(w.tax);
        if (showCol("taxAmount")) widths.push(w.taxAmt);
        widths.push(w.amount);
        widths.push(w.gear);
        return widths;
    }, [selectedColumns, entity]);

    const columnLabels = {
        code: "CODE",
        image: "IMAGE",
        hsnCode: "HSN",
        gstPercent: "TAX",
        discountPercent: "DISCOUNT",
        discountAmount: "DIS AMT",
        taxAmount: "TAX AMT",
        unit: "UNIT",
    };

    const applyDraftColumns = async (nextColumns) => {
        const optionalKeys = (columnOptions || []).map((col) => col.value);
        for (const key of optionalKeys) {
            await updateColumnStatus(key, nextColumns.includes(key));
        }
        const removed = selectedColumns.filter((key) => !nextColumns.includes(key));
        const items = form.getFieldValue("items") || [];
        if (removed.includes("discountPercent")) {
            form.setFieldsValue({
                items: items.map((item) => ({
                    ...item,
                    discountPercent: 0,
                    discountAmount: 0,
                    taxAmount: calculateTaxAmount(item.gstPercent, item.rate, item.qty),
                    finalAmount: item.qty * item.rate,
                })),
            });
        }
        if (removed.includes("gstPercent")) {
            form.setFieldsValue({
                items: (form.getFieldValue("items") || []).map((item) => ({
                    ...item,
                    gstPercent: 0,
                    taxAmount: 0,
                })),
                taxAmount: 0,
                taxValues: [],
            });
        }
        setSelectedColumns(nextColumns);
        setDraftColumns(nextColumns);
        setColumnPickerOpen(false);
    };

    const columnPicker = (
        <Popover
            trigger="click"
            placement="bottomRight"
            zIndex={2100}
            getPopupContainer={() => document.body}
            open={columnPickerOpen}
            onOpenChange={(nextOpen) => {
                setColumnPickerOpen(nextOpen);
                if (nextOpen) {
                    setDraftColumns(selectedColumns);
                    getColumnPre();
                }
            }}
            content={
                <div className="vyapar-item-columns">
                    {LOCKED_ITEM_COLUMNS.map((col) => (
                        <label key={col.value}>
                            <Checkbox checked disabled />
                            <span>{col.label}</span>
                            <em>Required</em>
                        </label>
                    ))}
                    {(columnOptions || []).map((col) => (
                        <label key={col.value}>
                            <Checkbox
                                checked={draftColumns.includes(col.value)}
                                onChange={(event) =>
                                    setDraftColumns((prev) =>
                                        event.target.checked
                                            ? [...prev, col.value]
                                            : prev.filter((item) => item !== col.value)
                                    )
                                }
                            />
                            <span>{columnLabels[col.value] || col.label}</span>
                        </label>
                    ))}
                    <div className="vyapar-item-columns__actions">
                        <Button size="small" onClick={() => applyDraftColumns(INITIAL_OPTIONAL_COLUMNS)}>
                            Reset
                        </Button>
                        <Button
                            type="primary"
                            size="small"
                            onClick={() => applyDraftColumns(draftColumns)}
                        >
                            Apply
                        </Button>
                    </div>
                </div>
            }
        >
            <button type="button" className="vyapar-item-table__gear">
                <SettingOutlined />
            </button>
        </Popover>
    );

    return (
        <div className="vyapar-item-table-wrap">
        <div className="vyapar-item-table vyapar-item-table--fixed-width">
            <div className="vyapar-item-table__scroll">
                <table className="vyapar-item-table__grid">
                    <colgroup>
                        {fixedColWidthsPx.map((widthPx, index) => (
                            <col key={index} style={{ width: widthPx }} />
                        ))}
                    </colgroup>
                    <thead>
                        <tr>
                            <th className="vyapar-item-table__index">#</th>
                            {showCol("code") && (
                                <th className="vyapar-item-table__code">ITEM CODE</th>
                            )}
                            <th className="vyapar-item-table__item">ITEM</th>
                            {(showCol("image") || entity === "quotations") && (
                                <th className="vyapar-item-table__image">IMAGE</th>
                            )}
                            {showCol("hsnCode") && (
                                <th className="vyapar-item-table__hsn">HSN</th>
                            )}
                            <th className="vyapar-item-table__qty">QTY</th>
                            {showCol("unit") && (
                                <th className="vyapar-item-table__unit">UNIT</th>
                            )}
                            <th className="vyapar-item-table__rate">PRICE/UNIT</th>
                            {showCol("discountPercent") && (
                                <th className="vyapar-item-table__discount">DISCOUNT</th>
                            )}
                            {showCol("discountAmount") && (
                                <th className="vyapar-item-table__dis-amt">DIS AMT</th>
                            )}
                            {showCol("gstPercent") && (
                                <th className="vyapar-item-table__tax">TAX</th>
                            )}
                            {showCol("taxAmount") && (
                                <th className="vyapar-item-table__tax-amt">
                                    TAX AMT
                                    <Tooltip title="TAX AMOUNT CALCULATED BASED ON RATE AND GST%">
                                        <span className="vyapar-item-table__hint"> *</span>
                                    </Tooltip>
                                </th>
                            )}
                            <th className="vyapar-item-table__amount">
                                AMOUNT
                                <Tooltip title="TOTAL AMOUNT BEFORE TAX">
                                    <span className="vyapar-item-table__hint"> *</span>
                                </Tooltip>
                            </th>
                            <th className="vyapar-item-table__gear-cell">{columnPicker}</th>
                        </tr>
                    </thead>
                    <Form.List
                        name={"items"}
                        initialValue={[
                            {
                                finalAmount: 0,
                                qty: 1,
                                unit: "",
                                rate: 0,
                                gstPercent: 0,
                                description: "",
                                gstType: "EXMEPT",
                            },
                        ]}
                    >
                        {(subFields, subOpt) => (
                            <>
                                <tbody>
                                    {subFields.map(({ key, name, ...restField }) => (
                                        <tr key={key}>
                                            <td className="vyapar-item-table__index">{name + 1}</td>
                                            {showCol("code") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "code"]}>
                                                        <CustomModel
                                                            entity={"products"}
                                                            fieldName={"code"}
                                                            updateInForm={(value, options) => {
                                                                handleItemsUpdate(value, "code", name, options, key);
                                                            }}
                                                            onProductClear={() =>
                                                                clearProductImage(name)
                                                            }
                                                            preFillValue={form.getFieldValue("items")?.[name]?.code}
                                                            width="100%"
                                                            form={form}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            <td className="vyapar-item-table__item">
                                                <Form.Item
                                                    {...restField}
                                                    name={[name, "description"]}
                                                    rules={[
                                                        {
                                                            required: true,
                                                            message: "Please Select the description",
                                                        },
                                                    ]}
                                                >
                                                    <CustomModel
                                                        entity={"products"}
                                                        fieldName={"name"}
                                                        updateInForm={(value, options) => {
                                                            handleItemsUpdate(value, "description", name, options, key);
                                                        }}
                                                        onProductClear={() =>
                                                            clearProductImage(name)
                                                        }
                                                        preFillValue={form.getFieldValue("items")?.[name]?.description}
                                                        width="100%"
                                                        form={form}
                                                        row={name}
                                                    />
                                                </Form.Item>
                                            </td>
                                            {(showCol("image") || entity === "quotations") && (
                                                <td>
                                                    <Form.Item
                                                        {...restField}
                                                        name={[name, "image"]}
                                                    >
                                                        <ItemImageUpload />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            {showCol("hsnCode") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "hsnCode"]}>
                                                        <Input
                                                            onChange={(event) =>
                                                                handleItemsUpdate(event.target.value, "hsnCode", name)
                                                            }
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            <td>
                                                <Form.Item {...restField} name={[name, "qty"]}>
                                                    <InputNumber
                                                        style={{ width: "100%" }}
                                                        onChange={(value) => handleItemsUpdate(value, "qty", name)}
                                                        min={1}
                                                        controls={false}
                                                    />
                                                </Form.Item>
                                            </td>
                                            {showCol("unit") && (
                                                <td className="vyapar-item-table__unit">
                                                    <Form.Item {...restField} name={[name, "unit"]}>
                                                        <Select
                                                            allowClear
                                                            placeholder="Unit"
                                                            style={{ width: "100%" }}
                                                            options={unitOptions.map((unit) => ({
                                                                label: unit,
                                                                value: unit,
                                                            }))}
                                                            onChange={(value) => handleItemsUpdate(value, "unit", name)}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            <td>
                                                <Form.Item {...restField} name={[name, "rate"]}>
                                                    <InputNumber
                                                        style={{ width: "100%" }}
                                                        onChange={(value, options) =>
                                                            handleItemsUpdate(value, "rate", name, options)
                                                        }
                                                        controls={false}
                                                    />
                                                </Form.Item>
                                            </td>
                                            {showCol("discountPercent") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "discountPercent"]}>
                                                        <InputNumber
                                                            style={{ width: "100%" }}
                                                            onChange={(value) =>
                                                                handleItemsUpdate(value, "discountPercent", name)
                                                            }
                                                            controls={false}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            {showCol("discountAmount") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "discountAmount"]}>
                                                        <InputNumber
                                                            style={{ width: "100%" }}
                                                            disabled
                                                            controls={false}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            {showCol("gstPercent") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "gstPercent"]}>
                                                        <TaxPercent
                                                            updateInForm={(value, options) =>
                                                                handleItemsUpdate(value, "gstPercent", name, options)
                                                            }
                                                            preFillValue={`${form.getFieldValue("items")?.[name]?.gstType}@${form.getFieldValue("items")?.[name]?.gstPercent}`}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            {showCol("taxAmount") && (
                                                <td>
                                                    <Form.Item {...restField} name={[name, "taxAmount"]}>
                                                        <InputNumber
                                                            style={{ width: "100%" }}
                                                            disabled
                                                            controls={false}
                                                        />
                                                    </Form.Item>
                                                </td>
                                            )}
                                            <td>
                                                <Form.Item {...restField} name={[name, "finalAmount"]}>
                                                    <InputNumber
                                                        style={{ width: "100%" }}
                                                        disabled
                                                        className="moneyInput"
                                                        min={0}
                                                        controls={false}
                                                    />
                                                </Form.Item>
                                            </td>
                                            <td className="vyapar-item-table__gear-cell">
                                                <DeleteOutlined
                                                    style={{ color: "red", cursor: "pointer" }}
                                                    onClick={() => handleDelete(name)}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan={20}>
                                            <div className="vyapar-item-table__footer-row">
                                                <Button
                                                    type="link"
                                                    className="vyapar-item-table__add"
                                                    onClick={() => {
                                                        subOpt.add({
                                                            description: "",
                                                            qty: 1,
                                                            unit: "",
                                                            hsnCode: "",
                                                            rate: 0,
                                                            discountPercent: 0,
                                                            gstPercent: 0,
                                                            gstType: "EXMEPT",
                                                        });
                                                    }}
                                                >
                                                    ADD ROW
                                                </Button>
                                                <div className="vyapar-item-table__total">
                                                    <span>TOTAL</span>
                                                    <span>{form.getFieldValue("grossTotal") || 0}</span>
                                                    <span>{form.getFieldValue("taxAmount") || 0}</span>
                                                    <span>{form.getFieldValue("grandTotal") || 0}</span>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                </tfoot>
                            </>
                        )}
                    </Form.List>
                </table>
            </div>
        </div>
        </div>
    );
};

export default CustomFormTableList;
