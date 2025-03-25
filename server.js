import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js"; // Explicitly import

import authRoutes from "./routes/authRoutes.js"; 
import dashboardRoutes from "./routes/dashboard.js"; 
import PdfModel from "./models/pdf.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.error("MongoDB connection error:", err));
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);

    const storage = multer.memoryStorage();
    const upload = multer({ storage: storage });
    console.log(pdfParse);

    // Function to Extract Data from PDF
    const extractDetails = (text) => {
        const employeeRegex = /Employee:\s*\d+\s*:\s*([^\n]+)/gi;
        const totalHoursRegex = /Total\s*Work\s*Duration:\s*([\d:]+\s*Hrs\.)/gi;
        const totalOTRegex = /Total\s*OT:\s*([\d:]+\s*Hrs\.)/gi;
        const presentRegex = /Present:\s*(\d+)/gi;
        const absentRegex = /Absent:\s*(\d+)/gi;

        const employees = [];
        let empMatch, hoursMatch, otMatch, presentMatch, absentMatch;

        while (
            (empMatch = employeeRegex.exec(text)) &&
            (hoursMatch = totalHoursRegex.exec(text)) &&
            (otMatch = totalOTRegex.exec(text)) &&
            (presentMatch = presentRegex.exec(text)) &&
            (absentMatch = absentRegex.exec(text))
        ) {
            employees.push({
                employee: empMatch[1].trim(),
                totalHours: hoursMatch[1].trim(),
                totalOT: otMatch[1].trim(),
                present: presentMatch[1].trim(),
                absent: absentMatch[1].trim(),
            });
        }

        return employees;
    };

    // Upload & Extract Data Route
    app.post('/upload', upload.single('pdf'), async (req, res) => {
        try {
            if (!req.file) {
                console.log('No file uploaded');
                return res.status(400).json({ message: 'No file uploaded' });
            }

            const pdfBuffer = req.file.buffer;
            const pdfData = await pdfParse(pdfBuffer);

            // Extract Data
            const extractedData = extractDetails(pdfData.text);
            console.log('Extracted Data:', extractedData);

            // Store in Database
            await PdfModel.insertMany(
                extractedData.map(emp => ({
                    filename: req.file.originalname,
                    employee: emp.employee,
                    totalHours: emp.totalHours,
                    totalOT: emp.totalOT,
                    present: emp.present,
                    absent: emp.absent,
                }))
            );

            res.json({ message: 'PDF uploaded & extracted!', data: extractedData });

        } catch (error) {
            console.error('Error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    });

    // Route: Get Extracted Data
    app.get('/pdfs', async (req, res) => {
        try {
            const pdfs = await PdfModel.find();
            res.json(pdfs);
        } catch (error) {
            res.status(500).json({ message: 'Server error' });
        }
    });
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
