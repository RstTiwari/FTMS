const hederTitleMap = {
    customers: "Party Details",
    quotations: "Quotation",
    invoices: "Invoice",
    cashinvoices:"Cash Invoice",
    proformainvoices:"Proforma Invoice",
    paymentsreceived: "Payment-In",
    paymentsmade: "Payment-Out",
    expenses: "Expenses",
    vendors: "Vendor",
    purchases: "Purchase Bills",
    workorders: "Work Order",
    products: "Items",
    salereturns: "Sale Return",
    purchaseorders: "Purchase Order",
    challans: "Delivery Challan",
    user: "Dashboard User",

};


export const  fetchTitleName =(entity)=>{
    return hederTitleMap[entity]
}
