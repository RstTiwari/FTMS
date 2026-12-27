import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import dayjs from "dayjs";
import {
    buildReportTable,
    formatReportMoney,
    getReportTitle,
    reportTotalAmount,
} from "Helper/listReport";

const styles = StyleSheet.create({
    page: {
        padding: 24,
        fontSize: 8,
        fontFamily: "Helvetica",
    },
    company: {
        textAlign: "center",
        fontSize: 12,
        marginBottom: 2,
    },
    phone: {
        textAlign: "center",
        marginBottom: 8,
    },
    title: {
        textAlign: "center",
        fontSize: 14,
        textDecoration: "underline",
        marginBottom: 8,
        fontFamily: "Helvetica-Bold",
    },
    duration: {
        marginBottom: 8,
        fontFamily: "Helvetica-Bold",
    },
    tableHeader: {
        flexDirection: "row",
        backgroundColor: "#d1d5db",
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: "#9ca3af",
        paddingVertical: 4,
    },
    row: {
        flexDirection: "row",
        paddingVertical: 4,
        borderBottomWidth: 0.5,
        borderColor: "#e5e7eb",
    },
    cell: {
        paddingHorizontal: 2,
    },
    totalSale: {
        marginTop: 16,
        textAlign: "right",
        fontSize: 11,
        fontFamily: "Helvetica-Bold",
    },
    generated: {
        marginTop: 18,
        fontSize: 8,
    },
});

const ListReportPdf = ({
    entity,
    rows,
    columns = [],
    fromDate,
    toDate,
    companyName,
    phone,
}) => {
    const tableRows = buildReportTable(entity, rows, columns);
    const width = `${Math.max(100 / Math.max(columns.length, 1), 8)}%`;

    return (
        <Document>
            <Page size="A4" orientation="landscape" style={styles.page}>
                <Text style={styles.company}>{companyName || ""}</Text>
                {phone ? <Text style={styles.phone}>Phone no: {phone}</Text> : null}
                <Text style={styles.title}>{getReportTitle(entity)}</Text>
                <Text style={styles.duration}>
                    Duration: From {fromDate} to {toDate}
                </Text>

                <View style={styles.tableHeader}>
                    {columns.map((col) => (
                        <Text key={col.key} style={[styles.cell, { width }]}>
                            {col.label}
                        </Text>
                    ))}
                </View>

                {tableRows.map((cells, index) => (
                    <View key={`row-${index}`} style={styles.row} wrap={false}>
                        {cells.map((cell, cellIndex) => (
                            <Text
                                key={`${index}-${cellIndex}`}
                                style={[styles.cell, { width }]}
                            >
                                {String(cell ?? "")}
                            </Text>
                        ))}
                    </View>
                ))}

                <Text style={styles.totalSale}>
                    Total: ₹ {formatReportMoney(reportTotalAmount(rows))}
                </Text>
                <Text style={styles.generated}>
                    Generated on {dayjs().format("DD MMM, YYYY [at] h:mm a")}
                </Text>
            </Page>
        </Document>
    );
};

export default ListReportPdf;
