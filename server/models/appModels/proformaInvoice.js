import mongoose from "mongoose";
import mongooseAutoPopulate from "mongoose-autopopulate";
import { commentSaveHandler } from "../../Helper/CommentHelper.js";

const proformaInvoiceSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.ObjectId,
            ref: "customer",
            autopopulate: true,
            required: true,
        },
        type: {
            type: String,
            default: "PROFORMA INVOICE",
        },
        shippingAddress: {
            name: String,
            street1: String,
            street2: String,
            city: String,
            state: String,
            pincode: Number,
        },
        billingAddress: {
            name: String,
            street1: String,
            street2: String,
            city: String,
            state: String,
            pincode: Number,
        },
        no: {
            type: Number,
            required: true,
        },
        prefix: {
            type: String,
            required: true,
            default: "PRO",
        },
        suffix: {
            type: String,
            default: "",
        },
        status: {
            type: String,
            enum: [
                "DRAFT",
                "SENT_TO_CLIENT",
                "SEND",
                "CANCELLED",
                "ON_HOLD",
                "PARTIALLY_RECEIVED",
                "FULL_RECEIVED",
            ],
            default: "DRAFT",
        },
        paymentReceived: {
            type: Number,
            default: 0,
        },
        invoiceDate: {
            type: Date,
            required: true,
        },
        dueDate: {
            type: Date,
            required: true,
        },
        vehicleNo: String,
        deriverContactNo: String,
        items: [
            {
                code: String,
                description: String,
                image: String,
                hsnCode: String,
                rate: Number,
                discountPercent: Number,
                discountAmount: Number,
                gstType: String,
                gstPercent: Number,
                qty: Number,
                unit: {
                    type: String,
                    default: "NONE",
                },
                taxAmount: Number,
                finalAmount: Number,
            },
        ],
        grossTotal: Number,
        taxAmount: Number,
        totalWithTax: Number,
        otherCharges: [],
        grandTotal: Number,
        taxValues: [],
        notes: [],
        terms: [],
        tenantId: {
            type: String,
            required: true,
        },
    },
    { timestamps: true }
);

proformaInvoiceSchema.index(
    { tenantId: 1, no: 1, prefix: 1, suffix: 1 },
    { unique: true }
);
proformaInvoiceSchema.plugin(mongooseAutoPopulate);

proformaInvoiceSchema.pre("save", function (next, options) {
    if (options?.req) this._req = options.req;
    next();
});

proformaInvoiceSchema.pre("updateOne", function (next) {
    if (this.options?.req) this._req = this.options.req;
    next();
});

proformaInvoiceSchema.post("save", async function (doc, next) {
    try {
        if (this._req) {
            await commentSaveHandler(doc, {
                req: this._req,
                text: "Proforma Invoice created",
                entity: "proformainvoice",
            });
        }
        next();
    } catch (error) {
        next(error);
    }
});

proformaInvoiceSchema.post("updateOne", async function (result, next) {
    try {
        if (this._req) {
            const doc = await this.model.findOne(this.getQuery());
            if (doc) {
                await commentSaveHandler(doc, {
                    req: this._req,
                    text: "Proforma Invoice updated",
                    entity: "proformainvoice",
                });
            }
        }
        next();
    } catch (error) {
        next(error);
    }
});

export default mongoose.model(
    "proformainvoice",
    proformaInvoiceSchema,
    "proformainvoices"
);
