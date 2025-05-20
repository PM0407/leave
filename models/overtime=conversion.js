import mongoose from "mongoose"

const overtimeConversionSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    employeeName: {
      type: String,
      required: true,
    },
    overtimeHours: {
      type: Number,
      required: true,
    },
    casualLeaveDays: {
      type: Number,
      required: true,
    },
    conversionDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
)

const OvertimeConversion = mongoose.model("OvertimeConversion", overtimeConversionSchema)

export default OvertimeConversion
