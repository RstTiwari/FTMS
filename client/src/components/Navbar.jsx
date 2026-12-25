import React, { useEffect } from "react";
import {
  UserOutlined,
  LogoutOutlined,
  PlusOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import {
  Layout,
  Typography,
  Button,
  Avatar,
  Dropdown,
  Menu,
  Image,
} from "antd";
import { useAuth } from "state/AuthProvider";
import { useCookies } from "react-cookie";
import { useNavigate } from "react-router-dom";
import { canWriteEntity, visibleTransactions } from "Helper/roleAccess";

const { Header } = Layout;

const NavBar = ({ width, profile, isMobile, onMenuClick }) => {
  const { removeLocalData } = useAuth();
  const [cookies, setCookie, removeCookie] = useCookies(["profile", "token"]);
  const isLaptop = window.innerWidth >= 900;
  const navigate = useNavigate();
  const currentProfile = profile || cookies.profile;
  const tenantId = currentProfile?.tenant?.tenantId;
  const saleItems = visibleTransactions(currentProfile).filter(
    (item) => item.group === "sale" && canWriteEntity(currentProfile, item.entity)
  );
  const purchaseItems = visibleTransactions(currentProfile).filter(
    (item) =>
      item.group === "purchase" && canWriteEntity(currentProfile, item.entity)
  );
  const moreItems = [...saleItems, ...purchaseItems];

  const openCreate = (entity) => {
    if (!tenantId || !entity) return;
    navigate(`/app/${tenantId}/${entity}/1/10?new=1`);
  };

  const handleLogout = () => {
    removeLocalData("token");
    removeLocalData("profile");
    removeCookie("profile");
  };

  const menu = (
    <Menu style={{ width: 150 }}>
      <Menu.Item key="user" icon={<UserOutlined />}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <Typography.Text>
            {cookies.profile?.user?.name?.toUpperCase()}
          </Typography.Text>
        </div>
      </Menu.Item>
      <Menu.Item
        key="logout"
        icon={<LogoutOutlined />}
        onClick={handleLogout}
        style={{ marginTop: "1rem", color: "red" }}
      >
        Logout
      </Menu.Item>
    </Menu>
  );

  useEffect(() => {
    if (cookies.profile) {
      console.log("Updated Profile from Cookies: ", cookies.profile);
    }
  }, [cookies.profile]);

  const saleTarget = saleItems.find((item) => item.entity === "invoices") || saleItems[0];
  const purchaseTarget =
    purchaseItems.find((item) => item.entity === "purchases") || purchaseItems[0];

  return (
      <Header
          className="navbar"
          style={{
              position: "fixed",
              zIndex: 1000,
              height: "48px",
              width: width,
              backgroundColor: "#ffffff",
              borderBottom: "1px solid #f0f0f0",
              padding: "0 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
          }}
      >
          <div
              className="center"
              style={{
                  display: "flex",
                  alignItems: "center",
                  flexGrow: 1,
              }}
          >
              {isMobile && (
                  <Button
                      type="text"
                      icon={<MenuOutlined />}
                      onClick={onMenuClick}
                  />
              )}
              {isLaptop && (
                  <>
                      {cookies?.profile?.user?.logo ? (
                          <Image
                              src={cookies.profile?.user?.logo}
                              alt="Company Logo"
                              size="small"
                              preview={false}
                              style={{
                                  marginRight: 8,
                                  width: 35,
                                  height: 35,
                                  borderRadius: "10px",
                              }}
                          />
                      ) : null}

                      <Typography.Text
                          style={{
                              textTransform: "uppercase",
                              color: "#000",
                              fontWeight: 500,
                              marginLeft: "0.5rem",
                          }}
                      >
                          {cookies.profile?.user?.companyName}
                      </Typography.Text>
                  </>
              )}
          </div>

          <div className="right vyapar-nav-actions">
              {saleTarget && (
                  <button
                      type="button"
                      className="vyapar-nav-add vyapar-nav-add--sale"
                      onClick={() => openCreate(saleTarget.entity)}
                  >
                      <PlusOutlined /> Add Sale
                  </button>
              )}
              {purchaseTarget && (
                  <button
                      type="button"
                      className="vyapar-nav-add vyapar-nav-add--purchase"
                      onClick={() => openCreate(purchaseTarget.entity)}
                  >
                      <PlusOutlined /> Add Purchase
                  </button>
              )}
              {moreItems.length > 0 && (
                  <Dropdown
                      menu={{
                          items: moreItems.map((item) => ({
                              key: item.entity,
                              label: item.addLabel,
                          })),
                          onClick: ({ key }) => openCreate(key),
                      }}
                      trigger={["click"]}
                  >
                      <button type="button" className="vyapar-nav-add vyapar-nav-add--more">
                          <PlusOutlined /> Add More
                      </button>
                  </Dropdown>
              )}

              <Dropdown overlay={menu} trigger={["click"]}>
                  <Avatar
                      icon={<UserOutlined />}
                      style={{ cursor: "pointer" }}
                  />
              </Dropdown>
          </div>
      </Header>
  );
};

export default NavBar;
