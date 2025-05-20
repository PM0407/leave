import express from "express";
import authMiddleware from "../middleware/auth.js"; 
import LeaveModel from "../models/Leave.js"; 
import PdfModel from "../models/pdf.js";
import { sendEmail } from "../middleware/emailService.js";
import OvertimeConversion from "../models/overtime=conversion.js"
import User from "../models/User.js";
import ExcelJS from "exceljs";
const router = express.Router();
const employeeAuth = (req, res, next) => {
    if (req.user.role !== "employee") {
        return res.status(403).json({ message: "Access denied. Employees only." });
    }
    next();
};
const adminAuth = (req, res, next) => {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied. Admins only." });
    }
    next();
};
router.post("/apply-leave", authMiddleware, async (req, res) => {
  try {
    const { startDate, endDate, reason, type } = req.body
    const userEmail = req.user.email

    // Find the employee applying for leave
    const user = await User.findOne({ email: userEmail })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    const start = new Date(startDate)
    const end = new Date(endDate)
    const leaveDays = (end - start) / (1000 * 60 * 60 * 24) + 1

    // Check leave balance
    if (type === "casualleave" && user.casualleave < leaveDays) {
      return res.status(400).json({ message: "Not enough Casual Leave balance" })
    } else if (type === "sickleave" && user.sickleave < leaveDays) {
      return res.status(400).json({ message: "Not enough Sick Leave balance" })
    } else if (type === "medicalleave" && user.medicalleave < leaveDays) {
      return res.status(400).json({ message: "Not enough Medical Leave balance" })
    } else if (type === "workfromhome" && user.Workfromhome < leaveDays) {
      return res.status(400).json({ message: "Not enough Work From Home balance" })
    }

    // Determine if team leader approval is needed and who the initial approver should be
    let assignedApprover = "Admin"
    let approvalStage = "final" // Default for most leave types
    let needsTeamLeaderApproval = false
    let teamLeaderId = null

    // Check if user has a team leader assigned
    if (user.teamLeader && type=="workfromhome") {
      const teamLeader = await User.findById(user.teamLeader)
      if (teamLeader) {
        // For all leave types, first send to team leader
        assignedApprover = teamLeader.email
        approvalStage = "teamLeader"
        needsTeamLeaderApproval = true
        teamLeaderId = user.teamLeader
      }
    }

    // Only deduct leave balance after final approval
    // We'll do this in the update-leave route when admin approves

    const leaveRequest = new LeaveModel({
      userId: req.user.name,
      email: userEmail,
      startDate,
      endDate,
      reason,
      type,
      status: "Pending",
      assignedApprover,
      approvalStage,
      needsTeamLeaderApproval,
      teamLeaderId,
    })

    await leaveRequest.save()

    // Send email to the appropriate approver (team leader first)
    await sendEmail(
      assignedApprover,
      "New Leave Request Submitted",
      `<!--
* This email was built using Tabular.
* For more information, visit https://tabular.email
-->
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en">
<head>
<title></title>
<meta charset="UTF-8" />
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<!--[if !mso]>-->
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<!--<![endif]-->
<meta name="x-apple-disable-message-reformatting" content="" />
<meta content="target-densitydpi=device-dpi" name="viewport" />
<meta content="true" name="HandheldFriendly" />
<meta content="width=device-width" name="viewport" />
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no" />
<style type="text/css">
table {
border-collapse: separate;
table-layout: fixed;
mso-table-lspace: 0pt;
mso-table-rspace: 0pt
}
table td {
border-collapse: collapse
}
.ExternalClass {
width: 100%
}
.ExternalClass,
.ExternalClass p,
.ExternalClass span,
.ExternalClass font,
.ExternalClass td,
.ExternalClass div {
line-height: 100%
}
body, a, li, p, h1, h2, h3 {
-ms-text-size-adjust: 100%;
-webkit-text-size-adjust: 100%;
}
html {
-webkit-text-size-adjust: none !important
}
body, #innerTable {
-webkit-font-smoothing: antialiased;
-moz-osx-font-smoothing: grayscale
}
#innerTable img+div {
display: none;
display: none !important
}
img {
Margin: 0;
padding: 0;
-ms-interpolation-mode: bicubic
}
h1, h2, h3, p, a {
line-height: inherit;
overflow-wrap: normal;
white-space: normal;
word-break: break-word
}
a {
text-decoration: none
}
h1, h2, h3, p {
min-width: 100%!important;
width: 100%!important;
max-width: 100%!important;
display: inline-block!important;
border: 0;
padding: 0;
margin: 0
}
a[x-apple-data-detectors] {
color: inherit !important;
text-decoration: none !important;
font-size: inherit !important;
font-family: inherit !important;
font-weight: inherit !important;
line-height: inherit !important
}
u + #body a {
color: inherit;
text-decoration: none;
font-size: inherit;
font-family: inherit;
font-weight: inherit;
line-height: inherit;
}
a[href^="mailto"],
a[href^="tel"],
a[href^="sms"] {
color: inherit;
text-decoration: none
}
</style>
<style type="text/css">
@media (min-width: 481px) {
.hd { display: none!important }
}
</style>
<style type="text/css">
@media (max-width: 480px) {
.hm { display: none!important }
}
</style>
<style type="text/css">
@media (max-width: 480px) {
.t5{mso-line-height-alt:0px!important;line-height:0!important;display:none!important}.t8{border-top-left-radius:0!important;border-top-right-radius:0!important}.t35{border-bottom-right-radius:0!important;border-bottom-left-radius:0!important}
}
</style>
<!--[if !mso]>-->
<link href="https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;700&amp;display=swap" rel="stylesheet" type="text/css" />
<!--<![endif]-->
<!--[if mso]>
<xml>
<o:OfficeDocumentSettings>
<o:AllowPNG/>
<o:PixelsPerInch>96</o:PixelsPerInch>
</o:OfficeDocumentSettings>
</xml>
<![endif]-->
</head>
<body id="body" class="t39" style="min-width:100%;Margin:0px;padding:0px;background-color:#FFFFFF;"><div class="t38" style="background-color:#FFFFFF;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td class="t37" style="font-size:0;line-height:0;mso-line-height-rule:exactly;background-color:#FFFFFF;" valign="top" align="center">
<!--[if mso]>
<v:background xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false">
<v:fill color="#FFFFFF"/>
</v:background>
<![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="center" id="innerTable"><tr><td><div class="t5" style="mso-line-height-rule:exactly;mso-line-height-alt:100px;line-height:100px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="center">
<table class="t9" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="600" class="t8" style="background-color:#CDD6B0;overflow:hidden;width:600px;border-radius:14px 14px 0 0;">
<![endif]-->
<!--[if !mso]>-->
<td class="t8" style="background-color:#CDD6B0;overflow:hidden;width:600px;border-radius:14px 14px 0 0;">
<!--<![endif]-->
<table class="t7" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t6" style="padding:40px 0 40px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100% !important;"><tr><td align="center">
<table class="t4" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="60" class="t3" style="width:60px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t3" style="width:60px;">
<!--<![endif]-->
<table class="t2" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t1"><div style="font-size:0px;"><img class="t0" style="display:block;border:0;height:auto;width:100%;Margin:0;max-width:100%;" width="60" height="60" alt="" src="https://05510f34-93a6-40f4-a245-9f48e3a51f15.b-cdn.net/e/ebe989b3-deb1-44ba-aa14-cd8861e9c071/64462015-c451-4d85-81fd-511dceebba72.png"/></div></td></tr></table>
</td></tr></table>
</td></tr></table></td></tr></table>
</td></tr><tr><td align="center">
<table class="t36" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="600" class="t35" style="background-color:#FFFFFF;overflow:hidden;width:600px;border-radius:0 0 14px 14px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t35" style="background-color:#FFFFFF;overflow:hidden;width:600px;border-radius:0 0 14px 14px;">
<!--<![endif]-->
<table class="t34" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t33" style="padding:40px 30px 40px 30px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100% !important;"><tr><td align="center">
<table class="t14" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="540" class="t13" style="width:600px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t13" style="width:600px;">
<!--<![endif]-->
<table class="t12" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t11"><p class="t10" style="margin:0;Margin:0;font-family:Albert Sans,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:24px;font-weight:400;font-style:normal;font-size:24px;text-decoration:none;text-transform:none;direction:ltr;color:#111111;text-align:left;mso-line-height-rule:exactly;">Hi Team Leader,</p></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t15" style="mso-line-height-rule:exactly;mso-line-height-alt:20px;line-height:20px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="center">
<table class="t20" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="540" class="t19" style="width:600px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t19" style="width:600px;">
<!--<![endif]-->
<table class="t18" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t17"><p class="t16" style="margin:0;Margin:0;font-family:Albert Sans,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:24px;font-weight:400;font-style:normal;font-size:14px;text-decoration:none;text-transform:none;direction:ltr;color:#111111;text-align:left;mso-line-height-rule:exactly;mso-text-raise:3px;">Employee ${req.user.email} has applied for ${type} from ${startDate} to ${endDate}.\n\nReason: ${reason}.\n\nPlease review this request as the team leader. After your approval, it will be sent to the admin for final approval.</p></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t22" style="mso-line-height-rule:exactly;mso-line-height-alt:30px;line-height:30px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="left">
<table class="t26" role="presentation" cellpadding="0" cellspacing="0" style="Margin-right:auto;"><tr>
<!--[if mso]>
<td width="130" class="t25" style="background-color:#CDD6B0;overflow:hidden;width:130px;border-radius:10px 10px 10px 10px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t25" style="background-color:#CDD6B0;overflow:hidden;width:130px;border-radius:10px 10px 10px 10px;">
<!--<![endif]-->
<table class="t24" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t23" style="text-align:center;line-height:24px;mso-line-height-rule:exactly;mso-text-raise:3px;padding:10px 10px 10px 10px;"><span class="t21" style="display:block;margin:0;Margin:0;font-family:Albert Sans,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:24px;font-weight:700;font-style:normal;font-size:14px;text-decoration:none;direction:ltr;color:#292929;text-align:center;mso-line-height-rule:exactly;mso-text-raise:3px;">Read more</span></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t27" style="mso-line-height-rule:exactly;mso-line-height-alt:30px;line-height:30px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="center">
<table class="t32" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="540" class="t31" style="width:600px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t31" style="width:600px;">
<!--<![endif]-->
<table class="t30" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t29"><p class="t28" style="margin:0;Margin:0;font-family:Albert Sans,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:24px;font-weight:400;font-style:normal;font-size:14px;text-decoration:none;text-transform:none;direction:ltr;color:#111111;text-align:left;mso-line-height-rule:exactly;mso-text-raise:3px;">Thank you!</p></td></tr></table>
</td></tr></table>
</td></tr></table></td></tr></table>
</td></tr></table>
</td></tr></table></td></tr></table></div><div class="gmail-fix" style="display: none; white-space: nowrap; font: 15px courier; line-height: 0;">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</div></body>
</html>`,
    )

    res.status(201).json({ message: "Leave request submitted" })
  } catch (error) {
    console.error("Error in apply-leave:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Add a new route for team leader to view their team's leave requests
router.get("/team-leader-leaves", authMiddleware, async (req, res) => {
  try {
    // Verify the user is a team leader
    const user = await User.findOne({ email: req.user.email })

    if (!user || !user.isTeamLeader) {
      return res.status(403).json({ message: "Not authorized as team leader" })
    }

    // Find all leave requests assigned to this team leader
    const leaveRequests = await LeaveModel.find({
      teamLeaderId: user._id,
      approvalStage: "teamLeader",
      status: "Pending",
    })

    res.json(leaveRequests)
  } catch (error) {
    console.error("Error fetching team leader leaves:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Modify the all-leaves route to only show team leader approved requests to admin
router.get("/all-leaves", authMiddleware, async (req, res) => {
  try {
    console.log("Fetching leave requests...")
    const currentUser = await User.findOne({ email: req.user.email })

    if (!currentUser) {
      return res.status(404).json({ error: "User not found" })
    }

    // If admin, only show leaves that have been approved by team leaders and are ready for admin approval
    if (currentUser.role === "admin") {
      const leaveRequests = await LeaveModel.find({
        $or: [
          // Show work from home requests only after team leader approval
          { approvalStage: "final", needsTeamLeaderApproval: true },
          // Show other leave types that don't need team leader approval
          { needsTeamLeaderApproval: false },
        ],
      })
      console.log("Admin Leave Requests Found:", leaveRequests)
      return res.json(leaveRequests)
    }

    // If team leader, show leaves assigned to them for approval
    if (currentUser.isTeamLeader) {
      const leaveRequests = await LeaveModel.find({
        teamLeaderId: currentUser._id,
        approvalStage: "teamLeader",
        status: "Pending",
      })
      console.log("Team Leader Leave Requests Found:", leaveRequests)
      return res.json(leaveRequests)
    }

    // For regular employees, show only their own leaves
    const leaveRequests = await LeaveModel.find({ email: currentUser.email })
    console.log("Employee Leave Requests Found:", leaveRequests)
    return res.json(leaveRequests)
  } catch (error) {
    console.error("Error fetching leaves:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Update the update-leave route to handle the sequential approval process
router.put("/update-leave/:id", authMiddleware, async (req, res) => {
  const { status, comment } = req.body
  console.log("Received Data:", req.body)

  if (!["Approved", "Rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" })
  }

  try {
    const leave = await LeaveModel.findById(req.params.id)
    if (!leave) return res.status(404).json({ error: "Leave request not found" })

    
    // Check if the current user is authorized to update this leave
    const currentUser = await User.findOne({ email: req.user.email })
    const isAdmin = currentUser.role === "admin"
    const isTeamLeader =
    currentUser.isTeamLeader && 
    leave.assignedApprover && 
    leave.assignedApprover === currentUser.email;
      console.log("currentUser.isTeamLeader:", currentUser.isTeamLeader);
    console.log("leave.teamLeaderId:", leave.assignedApprover);
    console.log("currentUser._id:", currentUser._id);
    console.log("currentUser.email:", currentUser.email);
    if (!isAdmin && !isTeamLeader) {
      return res.status(403).json({ error: "Not authorized to update this leave request" })
    }

    // Handle team leader approval
    if (leave.approvalStage === "teamLeader" && isTeamLeader) {
      if (status === "Approved") {
        // Update to send to admin for final approval
        leave.approvalStage = "final"
        leave.assignedApprover = "Admin"

        // Send email to admin for final approval
        await sendEmail(
          "lsmrithi1425@gmail.com", // Replace with admin email
          "Leave Request - Team Leader Approved",
          `A leave request from ${leave.userId} (${leave.email}) has been approved by their team leader and requires your final approval.
          
          Type: ${leave.type}
          Date: ${leave.startDate} to ${leave.endDate}
          Reason: ${leave.reason}
          
          Please log in to the admin dashboard to approve or reject this request.`,
        )

        // Notify employee that team leader approved
        await sendEmail(
          leave.email,
          "Leave Request - Team Leader Approved",
          `Your leave request from ${leave.startDate} to ${leave.endDate} has been approved by your team leader and has been forwarded to admin for final approval.
          
          ${comment ? `Message from team leader: "${comment}"` : ""}
          
          You will be notified once the admin reviews your request.`,
        )

        await leave.save()
        return res.json({ message: "Leave request approved by team leader and forwarded to admin" })
      } else {
        // If rejected by team leader, mark as rejected
        leave.status = "Rejected"

        // Notify employee of rejection
        await sendEmail(
          leave.email,
          "Leave Request - Rejected",
          `Your leave request from ${leave.startDate} to ${leave.endDate} has been rejected by your team leader.
          
          ${comment ? `Message from team leader: "${comment}"` : ""}
          
          Please contact your team leader for more information.`,
        )

        await leave.save()
        return res.json({ message: "Leave request rejected by team leader" })
      }
    }

    // Handle admin approval (final stage)
    if (leave.approvalStage === "final" && isAdmin) {
      leave.status = status

      // If approved by admin, now we need to deduct the leave balance
      if (status === "Approved") {
        const user = await User.findOne({ email: leave.email })
        if (user) {
          const leaveDays = (new Date(leave.endDate) - new Date(leave.startDate)) / (1000 * 60 * 60 * 24) + 1

          if (leave.type === "casualleave") {
            user.casualleave -= leaveDays
          } else if (leave.type === "sickleave") {
            user.sickleave -= leaveDays
          } else if (leave.type === "medicalleave") {
            user.medicalleave -= leaveDays
          } else if (leave.type === "workfromhome") {
            user.Workfromhome -= leaveDays
          }
          user.totalLeaves -= leaveDays
          await user.save()
        }
      }

      // Create email content with comment if provided
      let emailContent = `<!--
* This email was built using Tabular.
* For more information, visit https://tabular.email
-->
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en">
<head>
<title></title>
<meta charset="UTF-8" />
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<!--[if !mso]>-->
<meta http-equiv="X-UA-Compatible" content="IE=edge" />
<!--<![endif]-->
<meta name="x-apple-disable-message-reformatting" content="" />
<meta content="target-densitydpi=device-dpi" name="viewport" />
<meta content="true" name="HandheldFriendly" />
<meta content="width=device-width" name="viewport" />
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no" />
<style type="text/css">
table {
border-collapse: separate;
table-layout: fixed;
mso-table-lspace: 0pt;
mso-table-rspace: 0pt
}
table td {
border-collapse: collapse
}
.ExternalClass {
width: 100%
}
.ExternalClass,
.ExternalClass p,
.ExternalClass span,
.ExternalClass font,
.ExternalClass td,
.ExternalClass div {
line-height: 100%
}
body, a, li, p, h1, h2, h3 {
-ms-text-size-adjust: 100%;
-webkit-text-size-adjust: 100%;
}
html {
-webkit-text-size-adjust: none !important
}
body, #innerTable {
-webkit-font-smoothing: antialiased;
-moz-osx-font-smoothing: grayscale
}
#innerTable img+div {
display: none;
display: none !important
}
img {
Margin: 0;
padding: 0;
-ms-interpolation-mode: bicubic
}
h1, h2, h3, p, a {
line-height: inherit;
overflow-wrap: normal;
white-space: normal;
word-break: break-word
}
a {
text-decoration: none
}
h1, h2, h3, p {
min-width: 100%!important;
width: 100%!important;
max-width: 100%!important;
display: inline-block!important;
border: 0;
padding: 0;
margin: 0
}
a[x-apple-data-detectors] {
color: inherit !important;
text-decoration: none !important;
font-size: inherit !important;
font-family: inherit !important;
font-weight: inherit !important;
line-height: inherit !important
}
u + #body a {
color: inherit;
text-decoration: none;
font-size: inherit;
font-family: inherit;
font-weight: inherit;
line-height: inherit;
}
a[href^="mailto"],
a[href^="tel"],
a[href^="sms"] {
color: inherit;
text-decoration: none
}
</style>
<style type="text/css">
@media (min-width: 481px) {
.hd { display: none!important }
}
</style>
<style type="text/css">
@media (max-width: 480px) {
.hm { display: none!important }
}
</style>
<style type="text/css">
@media (max-width: 480px) {
.t17,.t22{mso-line-height-alt:0px!important;line-height:0!important;display:none!important}.t18{padding-top:43px!important}.t20{border:0!important;border-radius:0!important}
}
</style>
<!--[if !mso]>-->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600&amp;display=swap" rel="stylesheet" type="text/css" />
<!--<![endif]-->
<!--[if mso]>
<xml>
<o:OfficeDocumentSettings>
<o:AllowPNG/>
<o:PixelsPerInch>96</o:PixelsPerInch>
</o:OfficeDocumentSettings>
</xml>
<![endif]-->
</head>
<body id="body" class="t25" style="min-width:100%;Margin:0px;padding:0px;background-color:#F9F9F9;"><div class="t24" style="background-color:#F9F9F9;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td class="t23" style="font-size:0;line-height:0;mso-line-height-rule:exactly;background-color:#F9F9F9;background-image:none;background-repeat:repeat;background-size:auto;background-position:center top;" valign="top" align="center">
<!--[if mso]>
<v:background xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false">
<v:fill color="#F9F9F9"/>
</v:background>
<![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" align="center" id="innerTable"><tr><td><div class="t17" style="mso-line-height-rule:exactly;mso-line-height-alt:70px;line-height:70px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="center">
<table class="t21" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="400" class="t20" style="background-color:#FFFFFF;border:1px solid #CECECE;overflow:hidden;width:400px;border-radius:20px 20px 20px 20px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t20" style="background-color:#FFFFFF;border:1px solid #CECECE;overflow:hidden;width:400px;border-radius:20px 20px 20px 20px;">
<!--<![endif]-->
<table class="t19" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t18" style="padding:50px 40px 40px 40px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100% !important;"><tr><td align="center">
<table class="t4" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="60" class="t3" style="width:60px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t3" style="width:60px;">
<!--<![endif]-->
<table class="t2" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t1"><a href="#" style="font-size:0px;" target="_blank"><img class="t0" style="display:block;border:0;height:auto;width:100%;Margin:0;max-width:100%;" width="60" height="60" alt="" src="https://05510f34-93a6-40f4-a245-9f48e3a51f15.b-cdn.net/e/ebe989b3-deb1-44ba-aa14-cd8861e9c071/9af2b0d9-7329-4987-8c7e-295a195fcfbd.png"/></a></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t5" style="mso-line-height-rule:exactly;mso-line-height-alt:40px;line-height:40px;font-size:1px;display:block;">&nbsp;&nbsp;\`\`\`xml
height-rule:exactly;mso-line-height-alt:40px;line-height:40px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="left">
<table class="t10" role="presentation" cellpadding="0" cellspacing="0" style="Margin-right:auto;"><tr>
<!--[if mso]>
<td width="318" class="t9" style="width:339px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t9" style="width:339px;">
<!--<![endif]-->
<table class="t8" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t7"><h1 class="t6" style="margin:0;Margin:0;font-family:Inter,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:28px;font-weight:600;font-style:normal;font-size:24px;text-decoration:none;text-transform:none;letter-spacing:-1.2px;direction:ltr;color:#111111;text-align:left;mso-line-height-rule:exactly;mso-text-raise:1px;">Hurray !! Your leave has been Accepted 😀</h1></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t12" style="mso-line-height-rule:exactly;mso-line-height-alt:17px;line-height:17px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr><tr><td align="center">
<table class="t16" role="presentation" cellpadding="0" cellspacing="0" style="Margin-left:auto;Margin-right:auto;"><tr>
<!--[if mso]>
<td width="308" class="t15" style="width:308px;">
<![endif]-->
<!--[if !mso]>-->
<td class="t15" style="width:308px;">
<!--<![endif]-->
<table class="t14" role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width:100%;"><tr><td class="t13"><p class="t11" style="margin:0;Margin:0;font-family:Inter,BlinkMacSystemFont,Segoe UI,Helvetica Neue,Arial,sans-serif;line-height:22px;font-weight:500;font-style:normal;font-size:15px;text-decoration:none;text-transform:none;letter-spacing:-0.6px;direction:ltr;color:#424040;text-align:center;mso-line-height-rule:exactly;mso-text-raise:2px;">Dear ${leave.userId},\n\nYour leave request from ${leave.startDate} to ${leave.endDate} has been ${status.toLowerCase()}.`

      // Add comment if provided
      if (comment && status === "Approved") {
        emailContent += `\n\nMessage from admin: "${comment}"`
      }

      emailContent += `\n\nThank you.</p></td></tr></table>
</td></tr></table>
</td></tr></table></td></tr></table>
</td></tr></table>
</td></tr><tr><td><div class="t22" style="mso-line-height-rule:exactly;mso-line-height-alt:70px;line-height:70px;font-size:1px;display:block;">&nbsp;&nbsp;</div></td></tr></table></td></tr></table></div><div class="gmail-fix" style="display: none; white-space: nowrap; font: 15px courier; line-height: 0;">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</div></body>
</html>`

      await sendEmail(leave.email, `Your Leave Request Has Been ${status}`, emailContent)

      await leave.save()
      return res.json({ message: `Leave request ${status.toLowerCase()} successfully.` })
    }

    return res.status(403).json({ error: "Not authorized to update this leave request at its current stage" })
  } catch (error) {
    console.error("Update Leave Error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

router.get("/leave-history", authMiddleware, async (req, res) => {
    try {
        console.log("Fetching leave history for:", req.user.name);
        const leaveRequests = await LeaveModel.find({ userId: req.user.name });

        console.log("Fetched leave history:", leaveRequests); 
        res.json(leaveRequests);
    } catch (error) {
        console.error("Error fetching leave history:", error);
        res.status(500).json({ error: error.message || "Server error" });
    }
});


router.get("/employee-leaves/:employeeName", authMiddleware, adminAuth, async (req, res) => {
    try {
        const { employeeName } = req.params;  
        const decodedName = decodeURIComponent(employeeName); 
        
        console.log("Fetching leave history for:", decodedName);

        if (!decodedName) {
            return res.status(400).json({ message: "Employee name is required" });
        }
        const leaves = await LeaveModel.find({ userId: decodedName });

        const calculateDays = (startDate, endDate) => {
            const start = new Date(startDate);
            const end = new Date(endDate);
            const diffTime = Math.abs(end - start);
            return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; 
        };
        const leaveHistory = leaves.map(leave => ({
            startDate: leave.startDate,
            endDate: leave.endDate,
            status: leave.status,
            daysTaken: calculateDays(leave.startDate, leave.endDate)
        }));
        console.log("Leave History:", leaveHistory);
 
        res.json(leaves);
    } catch (error) {
        console.error("Error fetching employee leave history:", error);
        res.status(500).json({ message: "Server error" });
    }

});
router.delete("/delete-leave/:id", authMiddleware, async (req, res) => {
    try {
        const leave = await LeaveModel.findById(req.params.id);

        if (!leave) {
            return res.status(404).json({ error: "Leave request not found" });
        }
        if (leave.userId !== req.user.name) {
            return res.status(403).json({ error: "You can only delete your own leave requests." });
        }
        if (leave.status !== "Pending") {
            return res.status(400).json({ error: "You can only delete pending leave requests." });
        }

        await LeaveModel.findByIdAndDelete(req.params.id);
        res.json({ message: "Leave request deleted successfully." });

    } catch (error) {
        console.error("Error deleting leave request:", error);
        res.status(500).json({ error: "Server error" });
    }
});
router.get("/users", authMiddleware,adminAuth,async (req, res) => {
    try {
        const users = await User.find();
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: "Error fetching users" });
    }
});
router.get("/user-info", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json({
            totalLeaves: user.totalLeaves,
            sickleave: user.sickleave,
            casualleave: user.casualleave,
            medicalleave: user.medicalleave,
            Workfromhome: user.Workfromhome,
            isTeamLeader: user.isTeamLeader
        });
    } catch (error) {
        console.error("Error fetching user info:", error);
        res.status(500).json({ message: "Internal server error" });
    }
});
router.get("/overall-stats", authMiddleware, adminAuth, async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    console.log(`Fetching overall stats for year: ${currentYear}`);

    // Get leaves by type
    const leavesByType = await LeaveModel.aggregate([
      {
        $match: {
          status: "Approved",
          startDate: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: "$type", // Ensure the field name matches the database
          count: { $sum: 1 },
        },
      },
    ]);

    // Get leaves by month
    const leavesByMonth = await LeaveModel.aggregate([
      {
        $match: {
          status: "Approved",
          startDate: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: { $month: "$startDate" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get leaves by employee
    const leavesByEmployee = await LeaveModel.aggregate([
      {
        $match: {
          status: "Approved",
          startDate: {
            $gte: new Date(`${currentYear}-01-01`),
            $lte: new Date(`${currentYear}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: {
            userId: "$userId",
            type: "$type",
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
e
    const formattedLeavesByType = leavesByType.map((item) => ({
      type:
        item._id === "sickleave" ? "Sick Leave" :
        item._id === "casualleave" ? "Casual Leave" :
        item._id === "medicalleave" ? "Medical Leave" :
        item._id === "workfromhome" ? "Work From Home" :
        item._id,
      count: item.count,
    }));

    const formattedLeavesByMonth = months.map((month, index) => {
      const monthData = leavesByMonth.find((item) => item._id === index + 1);
      return {
        month,
        count: monthData ? monthData.count : 0, 
      };
    });
    


    const employeeMap = {};

    leavesByEmployee.forEach((item) => {
      const userId = item._id.userId;
      const type = item._id.type;
      const count = item.count;

      if (!employeeMap[userId]) {
        employeeMap[userId] = {
          name: userId, 
          sickLeave: 0,
          casualLeave: 0,
          medicalLeave: 0,
          workFromHome: 0,
        };
      }

      if (type === "sickleave") {
        employeeMap[userId].sickLeave = count;
      } else if (type === "casualleave") {
        employeeMap[userId].casualLeave = count;
      } else if (type === "medicalleave") {
        employeeMap[userId].medicalLeave = count;
      } else if (type === "Workfromhome") {
        employeeMap[userId].workFromHome = count;
      }
    });

    const formattedLeavesByEmployee = Object.values(employeeMap);

    res.json({
      leavesByType: formattedLeavesByType,
      leavesByMonth: formattedLeavesByMonth,
      leavesByEmployee: formattedLeavesByEmployee,
    });
    console.log(leavesByMonth);
  } catch (error) {
    console.error("Error fetching overall statistics:", error);
    res.status(500).json({ message: "Error fetching overall statistics", error: error.message });
  }
});

router.get("/leave-stats", authMiddleware, adminAuth, async (req, res) => {
  try {
      const currentYear = new Date().getFullYear();
      console.log(`Fetching leave stats for year: ${currentYear}`);

      const leavesByMonth = await LeaveModel.aggregate([
          {
              $match: {
                  status: "Approved",
                  startDate: {
                      $gte: new Date(`${currentYear}-01-01`),
                      $lte: new Date(`${currentYear}-12-31`),
                  },
              },
          },
          {
              $project: {
                  month: { $month: "$startDate" },
                  type: 1,
                  daysTaken: {
                      $add: [
                          { $dateDiff: { startDate: "$startDate", endDate: "$endDate", unit: "day" } },
                          1, 
                      ],
                  },
              },
          },
          {
              $group: {
                  _id: { month: "$month", type: "$type" },
                  count: { $sum: "$daysTaken" },
              },
          },
          { $sort: { "_id.month": 1 } },
      ]);

      console.log("Leaves by Month Breakdown:", JSON.stringify(leavesByMonth, null, 2));

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      const result = {
          sickLeave: months.map((month) => ({ month, count: 0 })),
          casualLeave: months.map((month) => ({ month, count: 0 })),
          medicalLeave: months.map((month) => ({ month, count: 0 })),
          workFromHome: months.map((month) => ({ month, count: 0 })),
          totalLeaves: months.map((month) => ({ month, count: 0 })),
      };
      console.log("Leaves by month:", leavesByMonth);

      leavesByMonth.forEach((item) => {
          const monthIndex = item._id.month - 1;
          const leaveType = item._id.type ? item._id.type.toLowerCase() : ""; 
          if (leaveType === "sickleave") {
            result.sickLeave[monthIndex].count += item.count;
        } else if (leaveType === "casualleave") {
            result.casualLeave[monthIndex].count += item.count;
        } else if (leaveType === "medicalleave") {
            result.medicalLeave[monthIndex].count += item.count;
        } else if (leaveType === "workfromhome") {
            result.workFromHome[monthIndex].count += item.count;
        } else {
            console.warn(`Unknown leave type found: "${item._id.type}"`); 
        }
        
      
          result.totalLeaves[monthIndex].count += item.count;
      });

      console.log("Final Leave Statistics:", JSON.stringify(result, null, 2));

      res.json(result);
  } catch (error) {
      console.error("Error fetching leave statistics:", error);
      res.status(500).json({ message: "Error fetching leave statistics", error: error.message });
  }
});
router.get("/export-leave-data/:employeeName", authMiddleware, async (req, res) => {
  try {
      const { employeeName } = req.params
console.log(employeeName);

      const leaveRecords = await LeaveModel.find({ userId:employeeName })
console.log(leaveRecords);
      if (!leaveRecords.length) {
          return res.status(404).json({ message: "No leave records found for this employee" })
      }

      const workbook = new ExcelJS.Workbook()
      const worksheet = workbook.addWorksheet("Leave History")

      worksheet.columns = [
          { header: "Employee Name", key: "employeeName", width: 20 },
          { header: "Leave Type", key: "leaveType", width: 15 },
          { header: "Start Date", key: "startDate", width: 15 },
          { header: "End Date", key: "endDate", width: 15 },
          { header: "Status", key: "status", width: 15 },
      ]

      leaveRecords.forEach((record) => {
          worksheet.addRow({
              employeeName: record.userId,
              leaveType: record.type,
              startDate: record.startDate.toISOString().split("T")[0], 
              endDate: record.endDate.toISOString().split("T")[0],
              status: record.status,
          })
      })

      res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      )
      res.setHeader(
          "Content-Disposition",
          `attachment; filename=${encodeURIComponent(employeeName)}_leave_history.xlsx`
      )

      await workbook.xlsx.write(res)
      res.end()
  } catch (error) {
      console.error("Error exporting leave data:", error)
      res.status(500).json({ message: "Failed to export leave data" })
  }
})
  
router.get("/members", authMiddleware, async (req, res) => {
  try {
    const teamLeader = await User.findById(req.user.id);

    if (!teamLeader.isTeamLeader) {
      return res.status(403).json({ message: "Access denied. Not a Team Leader." });
    }

    const teamMembers = await User.find({ teamLeader: req.user.id }).select("name email");
    res.json(teamMembers);
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
});

router.get("/leave-requests", authMiddleware, async (req, res) => {
  try {
    console.log("Fetching leave requests for:", req.user.email);

    const leaveRequests = await LeaveModel.find({ assignedApprover: req.user.email });
    console.log("Raw leave requests:", leaveRequests);

    const populatedLeaveRequests = await LeaveModel.find({ assignedApprover: req.user.email})
     

    res.json(populatedLeaveRequests);
  } catch (error) {
    console.error("Error fetching leave requests:", error);
    res.status(500).json({ message: "Server error", error });
  }
});

router.put("/update-leave/:leaveId", authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const leave = await LeaveModel.findById(req.params.leaveId);

    if (!leave) return res.status(404).json({ message: "Leave request not found" });

    if (leave.teamLeader.toString() !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized action" });
    }

    leave.status = status;
    await leave.save();

    res.json({ message: `Leave ${status} successfully`, leave });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
});

router.post("/employees/update-salary", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.body;

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update salary" });
    }

    const employee = await User.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const attendanceData = await PdfModel.findOne({ employee: employee.name });

    if (!attendanceData) {
      return res.status(404).json({ message: "Attendance data not found" });
    }

   
    const { totalHours, totalOT, absent } = attendanceData;

    
    const dailyWage = employee.salary / 30; 
    const deduction = dailyWage * parseInt(absent);
    const overtimeBonus = parseFloat(totalOT) * (dailyWage / 8); 

    const netSalary = employee.salary - deduction + overtimeBonus;

    employee.deductedsalary = netSalary;
    await employee.save();

    res.json({ message: "Salary updated successfully", employee, netSalary });
  } catch (error) {
    console.error("Error updating salary:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/employees/:id/leave-history", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params

    const employee = await User.findById(id).select("-password")

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" })
    }

    const leaveHistory = await LeaveModel.find({ userId: employee.name }).sort({ createdAt: -1 })

    res.json(leaveHistory)
  } catch (error) {
    console.error("Error fetching leave history:", error)
    res.status(500).json({ message: "Server error" })
  }
})

router.get("/employees/:id/attendance", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

   
    const employee = await User.findById(id).select("-password");

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }


    const attendanceData = await PdfModel
      .findOne({ employee: employee.name })
      .sort({ updatedAt: -1 });
console.log(attendanceData)
    if (!attendanceData) {
 
      return res.json({
        totalDays: 30,
        presentDays: 30,
        absentDays: 0,
        totalHours: "0",
        totalOT: "0",
        weeklyoff: "0",
        totaldays:"0",
        employee: employee.name,
      });
    }


    const formattedData = {
      totalDays: attendanceData.totalDays,
      presentDays: Number.parseInt(attendanceData.present) || 0,
      absentDays: Number.parseInt(attendanceData.absent) || 0,
      totalHours: attendanceData.totalHours || "0",
      totalOT: attendanceData.totalOT || "0",
      weeklyoff:attendanceData.weeklyoff || "0",
      totaldays:attendanceData.totaldays||"0",
      employee: attendanceData.employee,
    };

    res.json(formattedData);
  } catch (error) {
    console.error("Error fetching attendance data:", error);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/employees/:id/leave-balance", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;


    const employee = await User.findById(id).select("sickleave casualleave medicalleave");

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.json({
      sickleave: employee.sickleave,
      casualleave: employee.casualleave,
      medicalleave: employee.medicalleave,
    });
  } catch (error) {
    console.error("Error fetching leave balance:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Route to convert overtime hours to casual leave
router.post("/convert-overtime", authMiddleware, async (req, res) => {
  try {
    const { employeeId, casualLeaveDays, remainingOTHours } = req.body

    if (!employeeId || casualLeaveDays === undefined) {
      return res.status(400).json({ message: "Missing required fields" })
    }

    // Find the employee
    const employee = await User.findById(employeeId)
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" })
    }

    // Update casual leave balance
    employee.casualleave += casualLeaveDays

    // Find the PDF record to update remaining OT hours
    const pdfRecord = await PdfModel.findOne({ employee: employee.name })
    if (pdfRecord) {
      pdfRecord.totalOT = remainingOTHours.toString()
      await pdfRecord.save()
    }

    // Save the employee with updated leave balance
    await employee.save()

    // Create a record of this conversion
    const conversionRecord = new OvertimeConversion({
      employeeId: employee._id,
      employeeName: employee.name,
      overtimeHours: casualLeaveDays * 60,
      casualLeaveDays,
      conversionDate: new Date(),
    })

    await conversionRecord.save()

    res.json({
      message: `Successfully converted ${casualLeaveDays} day(s) of casual leave from overtime`,
      employee,
    })
  } catch (error) {
    console.error("Error converting overtime to casual leave:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Route to update employee details
router.put("/update-employee/:id", authMiddleware, adminAuth, async (req, res) => {
  try {
    const { id } = req.params
    const { name, email, salary, totalLeaves, sickleave, casualleave, medicalleave, Workfromhome } = req.body

    // Find the employee
    const employee = await User.findById(id)
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" })
    }

    // Update employee details
    if (name) employee.name = name
    if (email) employee.email = email
    if (salary !== undefined) employee.salary = salary
    if (totalLeaves !== undefined) employee.totalLeaves = totalLeaves
    if (sickleave !== undefined) employee.sickleave = sickleave
    if (casualleave !== undefined) employee.casualleave = casualleave
    if (medicalleave !== undefined) employee.medicalleave = medicalleave
    if (Workfromhome !== undefined) employee.Workfromhome = Workfromhome

    await employee.save()

    res.json({
      message: "Employee updated successfully",
      employee,
    })
  } catch (error) {
    console.error("Error updating employee:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get overtime conversion history
router.get("/overtime-conversions", authMiddleware, async (req, res) => {
  try {
    const conversions = await OvertimeConversion.find().sort({ conversionDate: -1 })
    res.json(conversions)
  } catch (error) {
    console.error("Error fetching overtime conversions:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Get overtime conversion history for a specific employee
router.get("/overtime-conversions/:employeeId", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.params
    const conversions = await OvertimeConversion.find({ employeeId }).sort({ conversionDate: -1 })
    res.json(conversions)
  } catch (error) {
    console.error("Error fetching employee overtime conversions:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Calculate working days excluding weekends for a given month and year
router.get("/working-days/:month/:year", authMiddleware, async (req, res) => {
  try {
    const { month, year } = req.params

    const daysInMonth = new Date(Number.parseInt(year), Number.parseInt(month), 0).getDate()
    let weekendDays = 0

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(Number.parseInt(year), Number.parseInt(month) - 1, day)
      const dayOfWeek = date.getDay()

      // 0 is Sunday, 6 is Saturday
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendDays++
      }
    }

    const workingDays = daysInMonth - weekendDays

    res.json({
      month: Number.parseInt(month),
      year: Number.parseInt(year),
      daysInMonth,
      weekendDays,
      workingDays,
    })
  } catch (error) {
    console.error("Error calculating working days:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Update the employees/update-salary route to handle working days and overtime conversion
router.post("/employees/update-salary", authMiddleware, async (req, res) => {
  try {
    const { employeeId } = req.body

    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update salary" })
    }

    const employee = await User.findById(employeeId)
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" })
    }

    const attendanceData = await PdfModel.findOne({ employee: employee.name })

    if (!attendanceData) {
      return res.status(404).json({ message: "Attendance data not found" })
    }

    // Get current month and year
    const currentDate = new Date()
    const currentMonth = currentDate.getMonth() + 1 // JavaScript months are 0-indexed
    const currentYear = currentDate.getFullYear()

    // Calculate working days excluding weekends
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()
    let weekendDays = 0

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth - 1, day)
      const dayOfWeek = date.getDay()

      // 0 is Sunday, 6 is Saturday
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendDays++
      }
    }

    const workingDays = daysInMonth - weekendDays

    // Calculate present days (excluding weekends)
    const presentDays = Number.parseInt(attendanceData.present) || 0
    const absentDays = workingDays - presentDays

    // Calculate salary components
    const dailyWage = employee.salary / workingDays
    const deduction = dailyWage * absentDays

    // Calculate overtime
    const totalOTHours = Number.parseFloat(attendanceData.totalOT) || 0
    const overtimeRate = (dailyWage / 8) * 1.5 // Assuming 8-hour workday and 1.5x overtime rate
    const overtimeBonus = totalOTHours * overtimeRate

    // Calculate net salary
    const netSalary = employee.salary - deduction + overtimeBonus

    // Update employee's deducted salary
    employee.deductedsalary = netSalary
    await employee.save()

    res.json({
      message: "Salary updated successfully",
      employee,
      netSalary,
      deductions: {
        originalSalary: employee.salary,
        workingDays,
        absentDays,
        deduction,
        overtimeHours: totalOTHours,
        overtimeBonus,
      },
    })
  } catch (error) {
    console.error("Error updating salary:", error)
    res.status(500).json({ message: "Server error" })
  }
})
export default router;
