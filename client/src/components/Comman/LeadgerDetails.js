import React, { useMemo, useState } from "react";
import { Select, Space, Col, Row } from "antd";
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
    const [loading, setLoading] = useState(false);
    const { appApiCall } = useAuth();
    const periodOptions = useMemo(() => buildPeriodOptions(), []);

    const fetchLedgerData = async (period) => {
        setLoading(true);
        const response = await appApiCall(
            "get",
            "getLedger",
            {},
            {
                id,
                type,
                period,
            }
        );
        setData(response?.result || null);
        setLoading(false);
    };

    const handleSelectChange = (value) => {
        setSelectedPeriod(value);
        fetchLedgerData(value);
    };

    return (
        <>
            <Space direction="horizontal" align="start" size="middle">
                <Select
                    style={{ width: 220 }}
                    placeholder="Select Period"
                    options={periodOptions}
                    onChange={handleSelectChange}
                    value={selectedPeriod}
                />
            </Space>
            {loading ? (
                <PageLoader text="Loading statement" height="20px" />
            ) : data ? (
                <Col>
                    <Row justify={"end"}>
                        <PDFDownloadLink
                            document={<CustomerStatementPDF result={data} />}
                            fileName={`${data?.partyData?.name}_statement.pdf`}
                        >
                            {({ loading: pdfLoading }) =>
                                pdfLoading ? "Loading..." : "Download PDF"
                            }
                        </PDFDownloadLink>
                    </Row>
                    <CustomerStatement result={data} />
                </Col>
            ) : (
                <div className="party-workspace__empty">Select a period to view the statement.</div>
            )}
        </>
    );
};

export default LeadgerDetails;
