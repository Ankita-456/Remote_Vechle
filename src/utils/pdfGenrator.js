const fs = require("fs").promises;
const path = require("path");
const ejs = require("ejs");
// const htmlPdf = require("html-pdf");
const pdf = require("html-pdf-node");

exports.generatePdf = async (data) => {
  try {
    const templatePath = path.join(process.cwd(), "src/view/reportTemplate.ejs");
    console.log("======templatePath==============", templatePath);
    await fs.access(templatePath);
    const templateString = await fs.readFile(templatePath, "utf-8");

    const logoPath = path.join(process.cwd(), "src/public/logo.png");
    let logoBase64 = "";
    try {
      logoBase64 = await fs.readFile(logoPath, { encoding: "base64" });
    } catch (err) {
      console.log("Logo not found:", err);
    }

    const html = ejs.render(templateString, {
      decoded: data.decoded,
      assessment_details: data.assessment_details,
      user: data.user,
      damage_analysis: data.damage_analysis,
      logoBase64: logoBase64,

    });
    console.log("======html==============", html);

    const outputDir = path.join(process.cwd(), "src/uploads/pdfReport");
    console.log("======outputDir==============", outputDir);
    await fs.mkdir(outputDir, { recursive: true });

    const pdfPath = path.join(
      outputDir,
      `Assessment_${data.assessment_details._id || Date.now()}.pdf`
    );
    console.log("===================pdfPath=============", pdfPath);

    // Correct way for html-pdf-node
    const file = { content: html };
    const options = { format: "A4" };
    const pdfBuffer = await pdf.generatePdf(file, options);
    console.log("===================pdfBuffer=============", pdfBuffer);

    await fs.writeFile(pdfPath, pdfBuffer);
    return pdfPath;
  } catch (err) {
    console.error("PDF Generation Error:==================", err);
    throw err;
  }
};

exports.generateCustomerDetailsPdf = async (data) => {
  try {
    const templatePath = path.join(process.cwd(), "src/view/customerDetailsTemplate.ejs");
    await fs.access(templatePath);
    const templateString = await fs.readFile(templatePath, "utf-8");
    const logoPath = path.join(process.cwd(), "src/public/logo.png");
    let logoBase64 = "";
    try {
      logoBase64 = await fs.readFile(logoPath, { encoding: "base64" });
    } catch (err) {
      console.log("Logo not found:", err);
    }
    const html = ejs.render(templateString, {
      userDetails: data.userDetails,
      assessments_history: data.assessments_history,
      logoBase64: logoBase64,

    });

    const outputDir = path.join(process.cwd(), "src/uploads/customerPdfReport");
    await fs.mkdir(outputDir, { recursive: true });

    const pdfPath = path.join(
      outputDir,
      `Customer_Report_${data.userDetails.name || "User"}_${Date.now()}.pdf`
    );

    const file = { content: html };
    const options = { format: "A4" };
    const pdfBuffer = await pdf.generatePdf(file, options);
    await fs.writeFile(pdfPath, pdfBuffer);

    return pdfPath;
  } catch (err) {
    console.error("Customer PDF Generation Error:", err);
    throw err;
  }
};

