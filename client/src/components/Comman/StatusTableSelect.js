import React, { useEffect, useState } from "react";
import { Button, Dropdown } from "antd";
import { DownOutlined } from "@ant-design/icons";
import { useAuth } from "state/AuthProvider";
import NotificationHandler from "EventHandler/NotificationHandler";
import {
    getStatusOptions,
    getStatusLabel,
    getStatusButtonColors,
    normalizeStatusValue,
} from "Helper/entityStatus";

const baseButtonStyle = {
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 5,
    border: "none",
    outline: "none",
    boxShadow: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    minWidth: 120,
    justifyContent: "space-between",
};

const StatusTableSelect = ({
    entity,
    recordId,
    value,
    onUpdated,
    disabled = false,
}) => {
    const { appApiCall } = useAuth();
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [current, setCurrent] = useState(() =>
        normalizeStatusValue(entity, value)
    );

    useEffect(() => {
        setCurrent(normalizeStatusValue(entity, value));
    }, [entity, value]);

    const menuOptions = getStatusOptions(entity);

    const saveStatus = async (newStatus) => {
        if (newStatus === current) {
            setOpen(false);
            return;
        }

        const previous = current;
        setCurrent(newStatus);
        setLoading(true);
        setOpen(false);
        try {
            const response = await appApiCall(
                "patch",
                "patch",
                {
                    action: "set",
                    keyName: "status",
                    values: newStatus,
                    id: recordId,
                },
                { entity }
            );

            if (response?.success) {
                NotificationHandler.success(
                    response.message || "Status updated"
                );
                onUpdated?.();
                return;
            }

            setCurrent(previous);
            NotificationHandler.error(
                response?.message || "Failed to update status"
            );
        } catch (err) {
            setCurrent(previous);
            NotificationHandler.error(err.message || "Failed to update status");
        } finally {
            setLoading(false);
        }
    };

    const menuItems = menuOptions.map((opt) => ({
        key: opt.value,
        label: opt.label,
        disabled: opt.value === current,
    }));

    const { background, color } = getStatusButtonColors(current);

    return (
        <span onClick={(e) => e.stopPropagation()}>
            <Dropdown
                open={open}
                onOpenChange={setOpen}
                trigger={["click"]}
                disabled={disabled || loading}
                menu={{
                    items: menuItems,
                    onClick: ({ key }) => saveStatus(key),
                }}
            >
                <Button
                    type="text"
                    size="small"
                    className="status-table-btn"
                    loading={loading}
                    style={{
                        ...baseButtonStyle,
                        background,
                        color,
                        ["--status-bg"]: background,
                        ["--status-color"]: color,
                    }}
                >
                    <span>{getStatusLabel(entity, current) || "Status"}</span>
                    <DownOutlined style={{ fontSize: 10, color }} />
                </Button>
            </Dropdown>
        </span>
    );
};

export default StatusTableSelect;