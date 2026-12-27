import React, { useEffect, useState } from "react";
import { Layout } from "antd";
import { useMediaQuery } from "@mui/material";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import { Outlet } from "react-router-dom";

const { Content } = Layout;

const CustomLayout = ({ profile }) => {
    const isMobile = useMediaQuery("(max-width: 900px)");
    const [isSideBarClosed, setIsSidebarClosed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const sidebarWidth = isMobile ? 0 : isSideBarClosed ? 72 : 240;

    useEffect(() => {
        if (!isMobile) setMobileOpen(false);
    }, [isMobile]);

    return (
        <Layout style={{ minHeight: "100vh", backgroundColor: "#ffffff" }}>
            <Sidebar
                isSideBarClosed={isSideBarClosed}
                setIsSidebarClosed={setIsSidebarClosed}
                tenantId={profile?.tenant?.tenantId}
                profile={profile}
                isMobile={isMobile}
                mobileOpen={mobileOpen}
                setMobileOpen={setMobileOpen}
            />

            <div
                className="vyapar-main"
                style={{
                    marginLeft: `${sidebarWidth}px`,
                    width: `calc(100% - ${sidebarWidth}px)`,
                }}
            >
                <Navbar
                    width={`calc(100% - ${sidebarWidth}px)`}
                    profile={profile}
                    isMobile={isMobile}
                    onMenuClick={() => setMobileOpen(true)}
                />
                <Content
                    style={{
                        marginTop: "50px",
                        overflow: "initial",
                        backgroundColor: "#ffffff",
                    }}
                >
                    <div className="site-layout-background" style={{ minHeight: 360 }}>
                        <Outlet context={{ profile }} />
                    </div>
                </Content>
            </div>
        </Layout>
    );
};

export default CustomLayout;
