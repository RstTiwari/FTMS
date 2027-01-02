import React, { useMemo, useState } from "react";
import { Button, Checkbox, Divider, Input, Popover, Space } from "antd";
import { SettingOutlined } from "@ant-design/icons";

/** Amount columns always appear in the main list (not only under Object tracking). */
const MAIN_LIST_AMOUNT_KEYS = new Set([
    "grandTotal",
    "grossTotal",
    "taxAmount",
    "balance",
    "amount",
    "paymentReceived",
    "advanceAmount",
]);

const ListColumnPicker = ({
    columns = [],
    onSave,
    onReset,
    loading = false,
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [draftKeys, setDraftKeys] = useState([]);

    const visibleKeys = useMemo(
        () => columns.filter((col) => col.visible || col.locked).map((col) => col.key),
        [columns]
    );

    const trimmedQuery = query.trim().toLowerCase();
    const matchesQuery = (col) => {
        const label = String(col.label || col.key || col.value || "").toLowerCase();
        return !trimmedQuery || label.includes(trimmedQuery);
    };

    const { mainColumns, trackingColumns } = useMemo(() => {
        const main = [];
        const tracking = [];
        columns.forEach((col) => {
            if (!matchesQuery(col)) return;
            const isTrackingOnly =
                col.group === "tracking" && !MAIN_LIST_AMOUNT_KEYS.has(col.key);
            if (isTrackingOnly) tracking.push(col);
            else main.push(col);
        });
        return { mainColumns: main, trackingColumns: tracking };
    }, [columns, trimmedQuery]);

    const openPicker = (nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
            setDraftKeys(visibleKeys);
            setQuery("");
        }
    };

    const toggleKey = (key, locked) => {
        if (locked) return;
        setDraftKeys((prev) =>
            prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
        );
    };

    const renderColumnRow = (col) => (
        <label key={col.key} className="list-column-picker__item">
            <Checkbox
                checked={draftKeys.includes(col.key) || col.locked}
                disabled={col.locked}
                onChange={() => toggleKey(col.key, col.locked)}
            />
            <span>{col.label || col.key}</span>
            {col.locked ? <em>Required</em> : null}
        </label>
    );

    const content = (
        <div className="list-column-picker">
            <div className="list-column-picker__title">Table columns</div>
            <Input
                allowClear
                placeholder="Find a column"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                size="small"
            />
            <div className="list-column-picker__list">
                {mainColumns.map(renderColumnRow)}
                {trackingColumns.length > 0 ? (
                    <>
                        <div className="list-column-picker__section">
                            Object tracking
                        </div>
                        <p className="list-column-picker__hint">
                            Show when the record was created or last changed,
                            status, and amounts.
                        </p>
                        {trackingColumns.map(renderColumnRow)}
                    </>
                ) : null}
                {!mainColumns.length && !trackingColumns.length ? (
                    <div className="list-column-picker__empty">No columns</div>
                ) : null}
            </div>
            <Divider style={{ margin: "8px 0" }} />
            <Space style={{ width: "100%", justifyContent: "space-between" }}>
                <Button
                    size="small"
                    onClick={async () => {
                        await onReset?.();
                        setOpen(false);
                    }}
                >
                    Reset
                </Button>
                <Button
                    type="primary"
                    size="small"
                    loading={loading}
                    style={{ background: "#0f766e" }}
                    onClick={async () => {
                        const saved = await onSave?.(draftKeys);
                        if (saved !== false) setOpen(false);
                    }}
                >
                    Apply
                </Button>
            </Space>
        </div>
    );

    return (
        <Popover
            trigger="click"
            placement="bottomRight"
            open={open}
            onOpenChange={openPicker}
            content={content}
        >
            <Button icon={<SettingOutlined />} className="list-toolbar-btn">
                Columns
            </Button>
        </Popover>
    );
};

export default ListColumnPicker;