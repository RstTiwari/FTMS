export const getVisibleColumnKeys = (columns = []) =>
    columns.filter((col) => col.visible || col.locked).map((col) => col.key);

export const getDefaultVisibleKeys = (columns = []) =>
    columns
        .filter((col) => col.locked || col.defaultVisible)
        .map((col) => col.key);
