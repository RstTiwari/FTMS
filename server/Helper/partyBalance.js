const money = (value) => Number(value || 0);

export const partyId = (value) => {
    if (!value) return "";
    if (typeof value === "object") return String(value._id || value.id || "");
    return String(value);
};

export const openingSigned = (party = {}) => {
    const amount = money(party.advanceAmount);
    const type =
        party.openingBalanceType ||
        (party.type === "VENDOR" ? "pay" : "receive");
    return type === "pay" ? -amount : amount;
};

export const emptyPartyTotals = () => ({
    totalSale: 0,
    totalReceived: 0,
    saleReturns: 0,
    totalPurchase: 0,
    totalPaid: 0,
    receivable: 0,
    payable: 0,
    balance: 0,
});

export const applySale = (totals, amount, isReturn = false) => {
    if (isReturn) totals.saleReturns += amount;
    else totals.totalSale += amount;
};

export const finalizePartyTotals = (totals, party) => {
    const opening = openingSigned(party);
    totals.receivable = totals.totalSale - totals.saleReturns - totals.totalReceived;
    totals.payable = totals.totalPurchase - totals.totalPaid;
    totals.balance = totals.receivable - totals.payable + opening;
    totals.toReceive = totals.balance > 0 ? totals.balance : 0;
    totals.toPay = totals.balance < 0 ? Math.abs(totals.balance) : 0;
    return totals;
};
