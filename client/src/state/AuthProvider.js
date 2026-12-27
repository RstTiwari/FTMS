import { createContext, useContext } from "react";
import { pdf } from "@react-pdf/renderer";
import { useCookies } from "react-cookie";
import NotificationHandler from "EventHandler/NotificationHandler";
import PdfSelector from "PdfTemplates/PdfSelector";
import axios from "axios";
import CustomDialog from "components/CustomDialog";
import { Document } from "@react-pdf/renderer";
import TestData from "../Test/Data.json"

let myfac8ryBaseUrl = process.env.REACT_APP_URL_PROD;

if (process.env.NODE_ENV === "development") {
  myfac8ryBaseUrl = process.env.REACT_APP_URL_LOCAL;
}

const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [cookies, setCookie, removeCookie] = useCookies(["token", "profile"]);  

  const storeLocalData = (key, value, maxAge = 3600) => {
    setCookie(key, value, { maxAge: maxAge });
  };

  const removeLocalData = async (key) => {
    removeCookie(key);
  };
  const fetchLocalData = (key) => {
    let data = cookies[key];
    return data
  };

  const authApiCall = async (path, data, params) => {
    let token = cookies["token"];

    let axiosConfig = {
      url: myfac8ryBaseUrl + `auth/${path}`,
      method: "post",
      headers: {
        "Content-Type": "application/json",
        token: token ? token : null,
      },
      data: data,
      params: params ? params : "",
    };
    try {
      let response = await axios(axiosConfig);
      return response?.data;
    } catch (error) {
      let response = {
        success: 0,
        result: null,
        message: error.response ? error.response.data.message : "NetWork Error",
        error: error.message,
      };
      return response;
    }
  };

  const adminApiCall = async (method, path, data, params) => {
    const token = cookies["token"];
    let axiosConfig = {
      url: myfac8ryBaseUrl + `admin/${path}`,
      method: method,
      headers: {
        "Content-Type": "application/json",
        token: token ? token : null,
      },
      data: data ? data : "",
      params: params ? params : "",
    };
    try {
      let response = await axios(axiosConfig);
      const data = response.data;
      return {
        success: data ? data.success : 0,
        result: data ? data.result : null,
        message: data ? data.message : "NewWork Error",
      };
    } catch (error) {
      let response = {
        success: 0,
        result: null,
        message: error.response ? error.response.data.message : "NetWork Error",
        error: error.message,
      };
      return response;
    }
  };

  const appApiCall = async (method, path, payload, params) => {
    let token = cookies["token"];
    let axiosConfig = {
      url: myfac8ryBaseUrl + `app/${path}`,
      method: method,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        token: token ? token : null,
      },
      data: payload ? payload : null,
      params: params ? params : null,
    };

    if (payload instanceof FormData) {
      axiosConfig.headers["Content-Type"] = "multipart/form-data";
      axiosConfig.data = payload;
    }

    try {
      let response = await axios(axiosConfig);
      return response.data;
    } catch (error) {
      let response = {
        success: 0,
        result: null,
        message: error.response ? error.response.data.message : "NetWork Error",
      };
      return response;
    }
  };

  const pdfGenerate = async (
      entity,
      id,
      no,
      action = "display",
      tenantId,
      callApi = false,
      localData
  ) => {
      const token = cookies["token"];
      console.log(entity,"entity--there are many thing that might help in ups and down")
      try {
          const headers = {
              "Content-Type": "Content-Type: application/pdf",
              Authorization: "Bearer YOUR_TOKEN",
              token: token ? token : "",
          };

          let response = await appApiCall(
              "get",
              "pdf",
              {},
              { entity, id, tenantId }
          );

          if (!response.success) {
              throw new Error("Network response was not ok");
          }
          if (callApi) {
              const entityData = { ...(localData || {}) };
              const customer = entityData.customer;
              if (
                  entity === "invoices" &&
                  !(
                      customer &&
                      typeof customer === "object" &&
                      (customer.name || customer.companyName)
                  )
              ) {
                  const customerId =
                      customer && typeof customer === "object"
                          ? customer._id ?? customer.value ?? customer.id
                          : customer;
                  if (!customerId) {
                      throw new Error("Select a customer before previewing.");
                  }
                  const customerResponse = await appApiCall(
                      "get",
                      "get",
                      {},
                      { entity: "customers", id: customerId }
                  );
                  if (!customerResponse?.success || !customerResponse.result) {
                      throw new Error(
                          customerResponse?.message || "Could not load customer."
                      );
                  }
                  entityData.customer = customerResponse.result;
              }
              response.data.entityData = entityData;
          }

          // Generate the blob from the document
          const blob = await pdf(
              <PdfSelector entity={entity} data={response.data} />
          ).toBlob();

          const pdfUrl = URL.createObjectURL(blob);

          if (action === "download") {
              const a = document.createElement("a");
              a.href = pdfUrl;
              a.download = `${entity.toUpperCase()}${no}.pdf`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
          } else if (action === "display") {
              return pdfUrl;
          }
      } catch (error) {
          NotificationHandler.error(
              `Failed to handle ${entity} PDF: ${error.message}`
          );
          throw error;
      }
  };

  const verifyToken = async () => {
    try {
      let token = cookies["token"];

      let axiosConfig = {
        url: myfac8ryBaseUrl + `auth/isValidAuthtoken`,
        method: "post",
        headers: {
          "Content-Type": "application/json",
          token: token ? token : null,
        },
        withCredetials: true,
        data: {},
      };
      let response = await axios(axiosConfig);
      if (response && !response.data.success) {
        removeCookie("token");
        window.location.replace("/login");
      }
    } catch (error) {
      let response = {
        success: 0,
        result: null,
        message: "axios call Failed",
        error: error.message,
      };
      return response;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        storeLocalData,
        removeLocalData,
        fetchLocalData,
        authApiCall,
        appApiCall,
        adminApiCall,
        pdfGenerate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
