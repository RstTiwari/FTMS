import React, { useEffect, useMemo, useState } from "react";
import { Alert, Select, Space } from "antd";
import { useAuth } from "state/AuthProvider";
import CustomerStatement from "./CustomerStatement";
import PageLoader from "pages/PageLoader";
import { PDFDownloadLink } from "@react-pdf/renderer";
import CustomerStatementPDF from "../../PdfTemplates/Customerstamentpdf";

const currentFinancialYearStart = () => {
    const now = new Date();
    return now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
};

const buildPeriodOptions = () => {
    const options = [
        { label: "Current Year", value: "current_year" },
        { label: "Last 6 Months", value: "last_six_month" },
    ];
    for (let year = currentFinancialYearStart(); year >= 2020; year -= 1) {
        options.push({
            label: `${year}-${year + 1}`,
            value: `fy_${year}`,
        });
    }
    return options;
};

const LeadgerDetails = ({ id, type }) => {
    const [selectedPeriod, setSelectedPeriod] = useState(null);
    const [data, setData] = useState(null);
    const [loadedRequestKey, setLoadedRequestKey] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const { appApiCall } = useAuth();
    const periodOptions = useMemo(() => buildPeriodOptions(), []);
    const requestKey = JSON.stringify([id, type, selectedPeriod]);

    useEffect(() => {
        if (!id || !selectedPeriod) {
            setData(null);
            setLoadedRequestKey(null);
            setLoading(false);
            setError("");
            return undefined;
        }

        let active = true;
        setLoading(true);
        setError("");

        const fetchLedgerData = async () => {
            try {
                const response = await appApiCall(
                    "get",
                    "getLedger",
                    {},
                    { id, type, period: selectedPeriod }
                );
                if (!active) return;
                if (!response?.success) {
                    setData(null);
                    setError(response?.message || "Could not load statement.");
                } else {
                    setData(response.result || null);
                }
                setLoadedRequestKey(requestKey);
            } catch (requestError) {
                if (!active) return;
                setData(null);
                setError(requestError.message || "Could not load statement.");
                setLoadedRequestKey(requestKey);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchLedgerData();
        return () => {
            active = false;
        };
    }, [appApiCall, id, requestKey, selectedPeriod, type]);

    const currentData =
        loadedRequestKey === requestKey ? data : null;
    const showLoading =
        Boolean(selectedPeriod) &&
        (loading || loadedRequestKey !== requestKey);

    return (
        <div className="party-statement">
            <Space direction="horizontal" align="start" size="middle">
                <Select
                    className="party-statement__period"
                    placeholder="Select Period"
                    options={periodOptions}
                    onChange={setSelectedPeriod}
                    value={selectedPeriod}
                />
            </Space>
            {showLoading ? (
                <PageLoader
                    isLoading
                    text="Loading statement"
                    height="30vh"
                />
            ) : error ? (
                <Alert
                    className="party-statement__error"
                    type="error"
                    showIcon
                    message="Statement could not be loaded"
                    description={error}
                />
            ) : currentData ? (
                <div className="party-statement__content">
                    <div className="party-statement__toolbar">
                        <PDFDownloadLink
                            className="party-statement__download"
                            document={<CustomerStatementPDF result={currentData} />}
                            fileName={`${currentData?.partyData?.name || "party"}_statement.pdf`}
                        >
                            {({ loading: pdfLoading }) =>
                                pdfLoading ? "Preparing PDF..." : "Download PDF"
                            }
                        </PDFDownloadLink>
                    </div>
                    <CustomerStatement result={currentData} />
                </div>
            ) : selectedPeriod ? (
                <div className="party-workspace__empty">
                    No statement data found for this period.
                </div>
            ) : (
                <div className="party-workspace__empty">
                    Select a period to view the statement.
                </div>
            )}
        </div>
    );
};

export default LeadgerDetails;
