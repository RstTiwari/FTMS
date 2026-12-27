const endOfDay = (date) => {
    const next = new Date(date);
    next.setHours(23, 59, 59, 999);
    return next;
};

const startOfDay = (date) => {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
};

export const currentFinancialYearStart = (date = new Date()) => {
    const year = date.getFullYear();
    return date.getMonth() >= 3 ? year : year - 1;
};

export const resolvePeriodRange = (period, startOfPeriod, endOfPeriod) => {
    if (startOfPeriod && endOfPeriod) {
        return {
            start: new Date(startOfPeriod),
            end: new Date(endOfPeriod),
        };
    }

    const now = new Date();
    const key = String(period || "current_year");

    if (key === "last_six_month") {
        const start = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        return { start: startOfDay(start), end: endOfDay(now) };
    }

    if (key === "current_year" || key === "this_year") {
        return {
            start: startOfDay(new Date(now.getFullYear(), 0, 1)),
            end: endOfDay(new Date(now.getFullYear(), 11, 31)),
        };
    }

    const fyMatch = key.match(/^fy[_-]?(\d{4})$/i);
    if (fyMatch) {
        const startYear = Number(fyMatch[1]);
        return {
            start: startOfDay(new Date(startYear, 3, 1)),
            end: endOfDay(new Date(startYear + 1, 2, 31)),
        };
    }

    return {
        start: startOfDay(new Date(now.getFullYear(), 0, 1)),
        end: endOfDay(now),
    };
};

export const statementPeriodOptions = (fromYear = 2020) => {
    const now = new Date();
    const currentFy = currentFinancialYearStart(now);
    const options = [
        { label: "Current Year", value: "current_year" },
        { label: "Last 6 Months", value: "last_six_month" },
    ];

    for (let year = currentFy; year >= fromYear; year -= 1) {
        options.push({
            label: `${year}-${year + 1}`,
            value: `fy_${year}`,
        });
    }

    return options;
};
