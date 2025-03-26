    import express from "express";
    import bcrypt from "bcryptjs";
    import jwt from "jsonwebtoken";
    import User from "../models/User.js";

    const router = express.Router();
    router.post("/register", async (req, res) => {
        const { name, email, password, role } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({ name, email, password: hashedPassword, role });
        await user.save();
        res.json({ message: "User registered successfully!" });
    });

    router.post("/login", async (req, res) => {
        const { email, password } = req.body;
    
        try {
            const user = await User.findOne({ email });
    
            if (!user || !(await bcrypt.compare(password, user.password))) {
                return res.status(401).json({ message: "Invalid credentials" });
            }
            const token = jwt.sign(
                { id: user._id, role: user.role, name: user.name, email: user.email }, 
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );
    
            res.json({ token: `Bearer ${token}`, role: user.role });
        } catch (error) {
            res.status(500).json({ message: "Server error" });
        }
    });
    router.post("/add-employee", async (req, res) => {
        try {
            const { name, email, password, role, isTeamLeader, teamMembers, totalLeaves, sickleave, casualleave, medicalleave, Workfromhome,salary } = req.body;
    
            if (!name || !email || !password || !role) {
                return res.status(400).json({ message: "All fields are required." });
            }
    
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: "Email already exists." });
            }
    
            const hashedPassword = await bcrypt.hash(password, 10);
    const tx=sickleave+casualleave+medicalleave+Workfromhome;
            // Create the new user (either TL or Employee)
            const newUser = new User({
                name,
                email,
                password: hashedPassword,
                role,
                isTeamLeader: isTeamLeader || false,
                teamMembers: isTeamLeader ? teamMembers || [] : [],
                totalLeaves:tx,
                sickleave: sickleave || 0,
                casualleave: casualleave || 0,
                medicalleave: medicalleave || 0,
                Workfromhome: Workfromhome || 0,
                salary: salary || 0,
            });
    
            await newUser.save();
    
            // If the user is a TL, update selected employees with this TL's ID
            if (isTeamLeader && teamMembers && teamMembers.length > 0) {
                await User.updateMany(
                    { _id: { $in: teamMembers } },
                    { $set: { teamLeader: newUser._id } } // Assign TL ID to employees
                );
            }
    
            res.status(201).json({ message: "Employee added successfully!", user: newUser });
        } catch (error) {
            console.error("Error adding employee:", error);
            res.status(500).json({ message: "Internal Server Error" });
        }
    });
    
    
    router.get("/users", async (req, res) => {
        try {
            const users = await User.find();
            res.json(users);
        } catch (error) {
            res.status(500).json({ message: "Error fetching users" });
        }
    });
    router.get("/employees", async (req, res) => {
  try {
    const employees = await User.find({ role: "employee" }); // Fetch only employees
    res.json(employees);
  } catch (error) {
    console.error("Error fetching employees:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});
    export default router;
