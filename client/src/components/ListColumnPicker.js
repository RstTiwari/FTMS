import React, { useMemo, useState } from "react";
import { Button, Checkbox, Divider, Input, Popover, Space } from "antd";
import { SettingOutlined } from "@ant-design/icons";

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

    const filtered = columns.filter((col) =>
        col.label.toLowerCase().includes(query.trim().toLowerCase())
    );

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
                {filtered.map((col) => (
                    <label key={col.key} className="list-column-picker__item">
                        <Checkbox
                            checked={draftKeys.includes(col.key) || col.locked}
                            disabled={col.locked}
                            onChange={() => toggleKey(col.key, col.locked)}
                        />
                        <span>{col.label}</span>
                        {col.locked ? (
                            <em>Required</em>
                        ) : null}
                    </label>
                ))}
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
