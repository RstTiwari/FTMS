export const getVisibleColumnKeys = (columns = []) =>
    columns.filter((col) => col.visible || col.locked).map((col) => col.key);

export const getDefaultVisibleKeys = (columns = []) =>
    columns
        .filter((col) => col.locked || col.defaultVisible)
        .map((col) => col.key);

const GRAND_TOTAL_COLUMN = {
    key: "grandTotal",
    value: "grandTotal",
    label: "Grand Total",
    locked: false,
    defaultVisible: true,
    visible: true,
    status: true,
};

/** Ensures Grand Total exists after Gross Total when API prefs are stale. */
export const patchListColumnOptions = (entity, columns = []) => {
    if (!columns.length) return columns;
    if (entity !== "invoices" && entity !== "salereturns") return columns;
    if (columns.some((col) => col.key === "grandTotal")) return columns;

    const grossIndex = columns.findIndex((col) => col.key === "grossTotal");
    const insertAt = grossIndex >= 0 ? grossIndex + 1 : columns.length;
    const next = [...columns];
    next.splice(insertAt, 0, GRAND_TOTAL_COLUMN);
    return next;
};
