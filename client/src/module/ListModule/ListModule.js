import CoustomerData from "Data/CoustomerData";
import quotationData from "Data/QuotationData";
import leadtData from "Data/LeadData";
import invoiceData from "Data/InvoiceData";
import challanData from "Data/Challan";
import purchaseData from "Data/PurchaseData";
import vendorData from "Data/VendorData";
import paymentReceivedData from "Data/PaymentReceivedData";
import paymentMadeData from "Data/PaymnetMadeData";

import productData from "Data/ProductData";
import expenseData from "Data/ExpensesData";
import workOrderData from "Data/WorkOrder";
import SubUserData from "Data/UserData";
import UserData from "Data/UserData";
import enquiryData from "Data/EnquiryData";
import CashInvoiceData from "Data/CashInvoiceData";

const ListModule = (entity) => {
    let data = null;
    switch (entity) {
        case "customers":
            data = CoustomerData;
            break;
        case "quotations":
            data = quotationData;
            break;
        case "leads":
            data = leadtData;
            break;
        case "invoices":
        case "salereturns":
            data = invoiceData;
            break;
        case "cashinvoices":
        case "proformainvoices":
            data = CashInvoiceData;
            break;

        case "challans":
            data = challanData;
            break;
        case "purchases":
        case "purchaseorders":
            data = purchaseData;
            break;
        case "vendors":
            data = vendorData;
            break;
        case "paymentsreceived":
            data = paymentReceivedData;
            break;
        case "paymentsmade":
            data = paymentMadeData;
            break;
        case "products":
            data = productData;
            break;
        case "expenses":
            data = expenseData;
            break;
        case "workorders":
            data = workOrderData;
            break;
        case "user":
            data = UserData;
            break;
        case "enquiryrraised":
            data = enquiryData;
            break;
        default:
            break;
    }
    if (data == null) {
        return {};
    }

    return data;
};

export default ListModule;
