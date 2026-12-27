import React from "react";
import { useParams } from "react-router-dom";
import NotFound from "../../pages/Notfound";
import CoustomerItem from "../../Forms/App/CoustomersForm";
import QuotesFormItems from "../../Forms/App/QuotationForm";
import InvoicesFormItems from "../../Forms/App/Invoice";
import ChallanFormItem from "../../Forms/App/DeliveryChallanForm";
import VendorFormItem from "../../Forms/App/VendorForm";
import PurchaseFormItem from "../../Forms/App/PurchaseOrderForm";
import ExpensesItem from "../../Forms/App/ExpenseForm";
import PaymentFormItem from "../../Forms/App/PaymentForm";
import LeadFormItem from "../../Forms/App/LeadForm";
import ProductForm from "../../Forms/App/ProductFrom";
import EntityNo from "../../Forms/App/Counters";
import OrganizationForm from "../../Forms/App/OrgnizationForm";
import WorkOrderForm from "Forms/App/WorkOder";
import PaymentMadeForm from "Forms/App/PaymentMadeForm";
import UserForm from "Forms/App/UserForm";
import CashInvoice from "Forms/App/CashInvoice";

const UpdateModule = ({ entity, form,tenantDefaults }) => {
    // const { entity: entityFromRouter } = useParams();
    let componentToRender = <NotFound />;
    // const entity = entityOfForm || entityFromRouter;

    switch (entity) {
        case "customers":
            componentToRender = <CoustomerItem form={form}  entity={entity}/>;
            break;
        case "quotations":
            componentToRender = <QuotesFormItems form={form}  entity={entity} tenantDefaults ={tenantDefaults}/>;
            break;
        case "invoices":
            componentToRender = (
                <InvoicesFormItems
                    form={form}
                    entity={entity}
                    tenantDefaults={tenantDefaults}
                />
            );
            break;
        case "cashinvoices":
        case "proformainvoices":
            componentToRender = (
                <CashInvoice
                    form={form}
                    entity={entity}
                    tenantDefaults={tenantDefaults}
                />
            );
            break;
        case "leads":
            componentToRender = <LeadFormItem form={form} entity={entity} />;
            break;
        case "challans":
            componentToRender = (
              <ChallanFormItem
                form={form}
                isUpdate={true}
                entity={entity}
                tenantDefaults={tenantDefaults}
              />
            );
            break;
        case "purchases":
            componentToRender = (
              <PurchaseFormItem
                form={form}
                isUpdate={true}
                entity={entity}
                tenantDefaults={tenantDefaults}
              />
            );
            break;
        case "vendors":
            componentToRender = <VendorFormItem form={form} entity={entity} />;
            break;
        case "expenses":
            componentToRender = <ExpensesItem form={form} entity={entity} />;
            break;
        case "products":
            componentToRender = <ProductForm form={form} entity={entity} />;
            break;
        case "paymentsreceived":
            componentToRender = (
              <PaymentFormItem form={form} isUpdate={true} entity={entity} />
            );
            break;
        case "paymentsmade":
            componentToRender = (
              <PaymentMadeForm form={form} isUpdate={true} entity={entity} />
            );
            break;
        case "counters":
            componentToRender = <EntityNo form={form} entity={entity} />;
            break;
        case "orgnizations":
            componentToRender = (
              <OrganizationForm form={form} entity={entity} />
            );
            break;
        case "workorders":
            componentToRender = (
                <WorkOrderForm
                    form={form}
                    entity={entity}
                    tenantDefaults={tenantDefaults}
                />
            );
            break;
        case "user":
            componentToRender = <UserForm form={form} entity={entity} />;
            break;
        default:
            break;
    }

    return componentToRender;
};

export default UpdateModule;
