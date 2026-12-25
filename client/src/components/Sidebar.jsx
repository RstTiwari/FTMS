import React, { useEffect, useMemo, useState } from "react";
import * as Icons from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { APP_SIDEBAR, attachSidebarRoutes } from "Helper/appSidebar";
import { canAccessEntity, canWriteEntity } from "Helper/roleAccess";
import { useCookies } from "react-cookie";
import { useAuth } from "state/AuthProvider";

const CREATEABLE_KEYS = new Set([
    "products",
    "customers",
    "invoices",
    "quotations",
    "cashinvoices",
    "bankaccounts",
    "paymentsreceived",
    "workorders",
    "challans",
    "salereturns",
    "purchases",
    "paymentsmade",
    "expenses",
    "purchaseorders",
]);

const Sidebar = ({
    isSideBarClosed,
    setIsSidebarClosed,
    tenantId,
    isMobile,
    mobileOpen,
    setMobileOpen,
}) => {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [cookies] = useCookies(["profile"]);
    const { appApiCall } = useAuth();
    const profile = cookies.profile;
    const [openKey, setOpenKey] = useState("");
    const [remoteSidebar, setRemoteSidebar] = useState(null);

    useEffect(() => {
        let active = true;
        appApiCall("get", "sidebar", null, {}).then((response) => {
            if (active && response?.success && Array.isArray(response.result)) {
                setRemoteSidebar(response.result);
            }
        });
        return () => {
            active = false;
        };
    }, [appApiCall, tenantId]);

    const visibleSidebar = useMemo(() => {
        const source = attachSidebarRoutes(
            remoteSidebar || profile?.tenant?.sidebar || APP_SIDEBAR
        );
        return source
            .map((item) => {
                if (!item.children) {
                    return canAccessEntity(profile, item.key) ? item : null;
                }
                const children = item.children.filter((child) =>
                    canAccessEntity(profile, child.key)
                );
                return children.length ? { ...item, children } : null;
            })
            .filter(Boolean);
    }, [profile, remoteSidebar]);

    useEffect(() => {
        const matches = visibleSidebar.filter((item) =>
            item.children?.some(
                (child) =>
                    pathname.includes(`/${child.path}`) ||
                    pathname.includes(`/${child.key}`)
            )
        );
        if (!matches.length) return;
        setOpenKey((current) =>
            matches.some((item) => item.key === current)
                ? current
                : matches[matches.length - 1].key
        );
    }, [pathname, visibleSidebar]);

    const closeMobile = () => {
        if (isMobile) setMobileOpen(false);
    };

    const go = (item) => {
        if (!tenantId || !item) return;
        if (item.settings) {
            navigate(`/app/${tenantId}/${item.path}`);
        } else if (item.hub || item.path?.startsWith("hub/")) {
            navigate(`/app/${tenantId}/${item.path}`);
        } else if (item.path === "dashboard" || item.key === "dashboard") {
            navigate(`/app/${tenantId}/dashboard`);
        } else {
            navigate(`/app/${tenantId}/${item.path || item.key}/1/10`);
        }
        closeMobile();
    };

    const createEntity = (item, event) => {
        event.stopPropagation();
        if (!tenantId || !item) return;
        if (item.key === "bankaccounts") {
            navigate(`/app/${tenantId}/hub/bankaccounts?new=1`);
            closeMobile();
            return;
        }
        const entity = item.path || item.key;
        navigate(`/app/${tenantId}/${entity}/1/10?new=1`);
        closeMobile();
    };

    const canCreate = (item) => {
        if (!item || item.settings) return false;
        if (item.key === "bankaccounts") {
            return canAccessEntity(profile, "bankaccounts");
        }
        if (item.hub || item.path?.startsWith("hub/") || item.path?.startsWith("settings/")) {
            return false;
        }
        const entity = item.path || item.key;
        return CREATEABLE_KEYS.has(entity) && canWriteEntity(profile, entity);
    };

    const showLabels = !isSideBarClosed || isMobile;

    const renderAdd = (item) =>
        showLabels && canCreate(item) ? (
            <span
                className="vyapar-sidebar-add"
                role="button"
                tabIndex={0}
                onClick={(event) => createEntity(item, event)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                        createEntity(item, event);
                    }
                }}
            >
                <Icons.PlusOutlined />
            </span>
        ) : null;

    const renderChildren = (children) =>
        children.map((child) => {
            const active =
                pathname.includes(`/${child.path}`) ||
                pathname.includes(`/${child.key}`);
            return (
                <button
                    key={child.key}
                    type="button"
                    className={`vyapar-sidebar-child ${active ? "active" : ""}`}
                    onClick={() => go(child)}
                >
                    <span className="vyapar-sidebar-label">{child.label}</span>
                    {renderAdd(child)}
                </button>
            );
        });

    return (
        <>
            {isMobile && mobileOpen && (
                <div
                    className="vyapar-sidebar-mask"
                    onClick={() => setMobileOpen(false)}
                />
            )}
            <aside
                className={`vyapar-sidebar ${isMobile ? "is-mobile" : ""} ${
                    isMobile && !mobileOpen ? "is-hidden" : ""
                } ${isSideBarClosed && !isMobile ? "is-collapsed" : ""}`}
            >
                <nav className="vyapar-sidebar-nav">
                    {visibleSidebar.map((item) => {
                        const Icon = Icons[item.icon] || Icons.AppstoreOutlined;
                        const groupOpen = openKey === item.key;
                        const active =
                            pathname.includes(`/${item.path || item.key}`) ||
                            item.children?.some(
                                (child) =>
                                    pathname.includes(`/${child.path}`) ||
                                    pathname.includes(`/${child.key}`)
                            );
                        return (
                            <div
                                key={item.key}
                                className={`vyapar-sidebar-group ${
                                    groupOpen ? "open" : ""
                                }`}
                            >
                                <button
                                    type="button"
                                    className={`vyapar-sidebar-item ${
                                        active ? "active" : ""
                                    } ${groupOpen ? "open" : ""}`}
                                    onClick={() => {
                                        if (item.children) {
                                            if (isSideBarClosed && !isMobile) {
                                                setIsSidebarClosed(false);
                                            }
                                            setOpenKey(groupOpen ? "" : item.key);
                                        } else {
                                            go(item);
                                        }
                                    }}
                                >
                                    <Icon />
                                    {showLabels && (
                                        <>
                                            <span className="vyapar-sidebar-label">{item.label}</span>
                                            {renderAdd(item)}
                                            {item.children ? (
                                                <Icons.DownOutlined
                                                    className="vyapar-sidebar-caret"
                                                    rotate={groupOpen ? 180 : 0}
                                                />
                                            ) : null}
                                        </>
                                    )}
                                </button>
                                {showLabels && item.children && groupOpen && (
                                    <div className="vyapar-sidebar-children">
                                        {renderChildren(item.children)}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {!isSideBarClosed && !isMobile && (
                    <button
                        type="button"
                        className="vyapar-sidebar-collapse"
                        onClick={() => setIsSidebarClosed(true)}
                    >
                        ‹
                    </button>
                )}
                {isSideBarClosed && !isMobile && (
                    <button
                        type="button"
                        className="vyapar-sidebar-collapse"
                        onClick={() => setIsSidebarClosed(false)}
                    >
                        ›
                    </button>
                )}
            </aside>
        </>
    );
};

export default Sidebar;
