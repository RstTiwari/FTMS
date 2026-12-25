import mongoose from "mongoose";
import mongooseAutoPopulate from "mongoose-autopopulate";

// Define schema for navigation items
const tenantData = new mongoose.Schema(
    {
        // Array of child items
        tenantId: {
            type: String,
            ref: "tenant",
            autopopulate: true,
            required: true,
            unique: true,
        },
        no:{
            preFix:String,
            nextNumber:Number,         
        },
        
        sidebar: [
            {
                key: { type: String, required: true },
                label: { type: String, required: true },
                icon: { type: String, required: true },
                status: { type: Boolean, default: true },
                children: [
                    {
                        key: { type: String },
                        label: { type: String },
                        status: { type: Boolean, default: true },
                    },
                ],
            },
        ],
    },
    { timestamps: true }
);
tenantData.plugin(mongooseAutoPopulate);
export default mongoose.model("tenantData", tenantData, "tenantData");
