import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, enum: ["admin", "employee"], required: true },
    isTeamLeader: { type: Boolean, default: false },
    teamMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    teamLeader: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // NEW FIELD
    sickleave: { type: Number, default: 0 },
    casualleave: { type: Number, default: 0 },
    medicalleave: { type: Number, default: 0 },
    Workfromhome: { type: Number, default: 0 },
totalleaves: { type: Number, default: 0 },
    salary: { type: Number, default: 0 },

});

export default mongoose.model("User", userSchema);
