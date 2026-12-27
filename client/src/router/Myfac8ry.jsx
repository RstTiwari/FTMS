import { useMemo } from "react";
import { useCookies } from "react-cookie";
import { useLocation } from "react-router-dom";
import Approuter from "./Approuter";
import AuthRouter from "./AuthRouter";
import { App } from "antd";

const Myfac8ry = () => {
    const [cookies] = useCookies(["token"]);
    const location = useLocation();
    const profile = useMemo(() => {
        const savedProfile = localStorage.getItem("profile");
        return savedProfile ? JSON.parse(savedProfile) : null;
    }, [location]);

    return (
        <App>
            {cookies.token && profile ? (
                <Approuter profile={profile} />
            ) : (
                <AuthRouter />
            )}
        </App>
    );
}

export default Myfac8ry;