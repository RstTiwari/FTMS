import React, { useEffect, useState } from "react";
import { Table } from "antd";
import { useParams } from "react-router-dom";

const CustomTable = ({
    columns,
    dataSource,
    isLoading,
    onTableChange,
    rowClassName,
    totalCount,
    pagination = true,
    rowSelection,
    onRow,
}) => {
    const { pageSize, pageNo } = useParams();
    const [tableParams, setTableParams] = useState({
        pagination: {
            current: Number(pageNo) || 1,
            pageSize: Number(pageSize) || 10,
            total: totalCount || 0,
            showSizeChanger: true,
            pageSizeOptions: [10, 20, 50, 100],
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total}`,
        },
    });

    const handleTableChange = (nextPagination, filters, sorter) => {
        setTableParams({
            pagination: {
                ...tableParams.pagination,
                current: nextPagination.current,
                pageSize: nextPagination.pageSize,
            },
        });
        onTableChange(nextPagination, filters, sorter);
    };

    useEffect(() => {
        setTableParams((prev) => ({
            ...prev,
            pagination: {
                ...prev.pagination,
                current: Number(pageNo) || 1,
                pageSize: Number(pageSize) || 10,
                total: totalCount || 0,
                showSizeChanger: true,
                showTotal: (total, range) => `${range[0]}-${range[1]} of ${total}`,
            },
        }));
    }, [totalCount, pageNo, pageSize]);

    return (
        <div className="erp-list-table">
            <Table
                rowKey="_id"
                columns={columns}
                dataSource={dataSource || []}
                rowSelection={
                    rowSelection
                        ? { ...rowSelection, fixed: false }
                        : undefined
                }
                size="middle"
                loading={isLoading}
                rowClassName={rowClassName}
                onRow={onRow}
                pagination={pagination ? tableParams.pagination : false}
                onChange={handleTableChange}
                scroll={{ x: "max-content" }}
                tableLayout="auto"
                locale={{ emptyText: "No records found" }}
            />
        </div>
    );
};

export default CustomTable;
