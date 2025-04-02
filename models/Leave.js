import mongoose from "mongoose";

const LeaveSchema = new mongoose.Schema({

    userId: { type: String, required: true },
    email: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: { type: String, required: true },
    type: { 
        type: String, 
        enum: ["casualleave", "sickleave", "medicalleave", "workfromhome"], 
        required: true 
    }, // Added 'type' field
    status: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    assignedApprover: { type: String, required: true }, // Tracks who will approve the leave   
    needsTeamLeaderApproval:{type: String,required:true},
    approvalStage:{type:String},
}, { timestamps: true });

const LeaveModel = mongoose.model("Leave", LeaveSchema);
export default LeaveModel;
