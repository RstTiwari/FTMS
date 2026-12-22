import mongoose from "mongoose";
import mongooseAutoPopulate from "mongoose-autopopulate";
import { commentSaveHandler } from "../../Helper/CommentHelper.js";

const paymentsSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.ObjectId,
            ref: "customer",
            required: true,
            autopopulate: true,
        },
        removed: {
            type: Boolean,
            default: false,
        },
        paymentDate: {
            type: Date,
            required: true,
        },
        amount: {
            type: Number,
            required: true,
        },
        paymentMode: {
            type: String,
            required: true,
        },
        ref: {
            type: String,
        },
        note: {
            type: String,
        },
        tenantId: {
            type: String,
            required: true,
        },
        prefix: {
            type: String,
            required: true,
            default: "PRNO",
        },
        no: {
            type: Number,
            required: true,
        },
        suffix: {
            type: Number,
            default: "",
        },
          bank:{
            type:String,
            required:true
        },
        quoteNo: {
            type: Number,
            min: 1,
        },
        paymentType: {
            type: String,
            required: true,
            enum: ["ADVANCE", "AFTER_DISPATCH", "OTHER"],
        },
    },
    { timestamps: true }
);

paymentsSchema.plugin(mongooseAutoPopulate);

paymentsSchema.index({ tenantId: 1, no: 1 }, { unique: true });

//Attaching the req body to save this
paymentsSchema.pre("save", function (next, options) {
    if (options && options.req) {
        this._req = options.req; // Attach req to the document
    }
    next();
});

paymentsSchema.pre("updateOne", function (next, options) {
    if (this.options && this.options.req) {
        this._req = this.options.req; // Attach req to the document
    }
    next();
});
// Apply the common post-save middleware
paymentsSchema.post("save", async function (doc, next) {
    try {
        if (this._req) {
            await commentSaveHandler(doc, {
                req: this._req,
                text: "payment created",
                entity: "paymentsreceived",
            });
        }
        next(); // proceeding to the next middleware
    } catch (error) {
        next(error); // Calling the Error middleware
    }
});

paymentsSchema.post("updateOne", async function (doc, next) {
    try {
        if (this._req) {
            const doc = await this.model.findOne(this.getQuery());
            if (doc) {
                await commentSaveHandler(doc, {
                    req: this._req,
                    text: "payment updated",
                    entity: "paymentsreceived",
                });
            }
        }
        next(); // proceeding to the next middleware
    } catch (error) {
        next(error); // Calling the Error middleware
    }
});

paymentsSchema.pre("validate", function(next) {
    const requiresQuote = ["ADVANCE", "AFTER_DISPATCH"].includes(this.paymentType);

    if (requiresQuote && (!this.quoteNo || Number(this.quoteNo) <= 0)) {
        return next(new Error("Quote No is required"));
    }
    if (this.quoteNo !== undefined && this.quoteNo !== null && Number(this.quoteNo) <= 0) {
        return next(new Error("Enter a valid quote number"));
    }
    if (this.paymentType === "ADVANCE" && (!this.amount || Number(this.amount) <= 0)) {
        return next(new Error("Advance amount must be greater than zero"));
    }
    if (this.paymentType === "OTHER" && (!this.amount || Number(this.amount) <= 0)) {
        return next(new Error("Other payment amount cannot be zero"));
    }
    if (this.amount !== undefined && Number(this.amount) < 0) {
        return next(new Error("Amount cannot be negative"));
    }
    next();
});

export default mongoose.model(
    "paymentsreceived",
    paymentsSchema,
    "paymentsreceived"
);
