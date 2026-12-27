import mongoose from "mongoose";

const tenantSchema = new mongoose.Schema(
    {
        removed: {
            type: Boolean,
            default: false,
        },
        enabled: {
            type: Boolean,
            default: false,
        },
        companyName: {
            type: String,
        },
        logo: {
            type: String,
        },
        panNo: {
            type: String,
            unique: true,
            index: true,
            sparse: true,
            validate: {
                validator: isValidPanNo,
                message: "Invalid panNo",
            },
        },
        gstNo: {
            type: String,
            unique: true,
            sparse: true,
            validate: {
                validator: isValidGstNo,
                message: "Invalid gstNo",
            },
        },
        industry: {
            type: String,
        },
        billingAddress: {
            street1: {
                type: String,
            },
            street2: {
                type: String,
            },
            city: {
                type: String,
            },
            state: {
                type: String,
            },
            pincode: {
                type: String,
            },
        },
        deliveryAddress: {
            street1: {
                type: String,
            },
            street2: {
                type: String,
            },
            city: {
                type: String,
            },
            state: {
                type: String,
            },
            pincode: {
                type: String,
            },
        },
        bankDetails: [
            {
                displayName: {
                    type: String,
                },
                bankName: {
                    type: String,
                },
                accountHolderName: {
                    type: String,
                },
                isPrimary: {
                    type: Boolean,
                },
                branchName: {
                    type: String,
                },
                accountNo: {
                    type: String,
                },
                ifscCode: {
                    type: String,
                },
                upiId: {
                    type: String,
                },
                openingBalance: {
                    type: Number,
                    default: 0,
                },
                asOfDate: {
                    type: Date,
                },
                printUpiQr: {
                    type: Boolean,
                    default: false,
                },
                printBankDetails: {
                    type: Boolean,
                    default: false,
                },
            },
        ],
        email: {
            type: String,
            unique: true,
        },
        website: {
            type: String,
        },
        phone: {
            type: Number,
            unique: true,
            sparse: true,
        },
        alternatePhone: {
            type: Number,
            unique: true,
            sparse: true,
        },
        tagLine: {
            type: String,
        },
        terms: [],
        notes: [],
        specification: [],
        formSettings: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true }
);

// Custom validator functions for panNo and gstNo
function isValidPanNo(value) {
    // Implement your validation logic for panNo
    return true; // Return true if valid, false if not
}

function isValidGstNo(value) {
    // Implement your validation logic for gstNo
    return true; // Return true if valid, false if not
}
export default mongoose.model("tenant", tenantSchema, "tenant");
