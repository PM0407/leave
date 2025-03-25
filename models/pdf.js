import mongoose from "mongoose";

const PdfSchema = new mongoose.Schema({
  filename: String,
  employee: String,
  totalHours: String,
  totalOT: String,
  present: String,
  absent: String,
  
},{ timestamps: true });

// Prevent overwriting the model
const PdfModel = mongoose.models.Pdf || mongoose.model("Pdf", PdfSchema);

export default PdfModel;
